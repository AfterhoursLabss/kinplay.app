/**
 * Runs an online game on the host's device: deals, applies players' moves after checking them,
 * plays the computer seats, enforces the turn timer and publishes a redacted table for everyone.
 * Its full state is saved to the host-only `secret` node so a reload can pick the game up again.
 */
import { decide, jitterStyle, STYLES, type Style } from "./bot";
import { act, alive, newTable, redact, startHand, viewFor, type Action, type Table } from "./engine";
import {
  clearIntent, readSecret, updateMeta, watchIntents, writeHole, writePublic, writeSecret,
  type Conn, type PublicState,
} from "./rooms";
import { actionText, dealMessage, styleLabel } from "./text";

/** Time a person has to act, and the shorter time when their phone has dropped off. */
export const TURN_MS = 30_000;
export const OFFLINE_TURN_MS = 8_000;
/** Pause after a hand so everyone can see the result. */
export const NEXT_HAND_MS = 7_000;

interface HostState extends Omit<PublicState, "table" | "styles"> {
  table: Table;
  /** Computer seats' styles (null for people). */
  bots: (Style | null)[];
  moods: number[];
}

export interface Seated { uid: string; name: string }

export class PokerHost {
  private s: HostState | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private unsub: (() => void) | null = null;
  private offline = new Set<string>();

  constructor(private c: Conn, private code: string, private rng: () => number = Math.random) {}

  private now = () => Date.now() + this.c.offset();

  /** Picks the game up from the saved state after a reload. Returns false if there is none. */
  async resume(): Promise<boolean> {
    const saved = await readSecret<HostState>(this.c, this.code);
    if (!saved) return false;
    this.s = saved;
    this.listen();
    this.schedule();
    return true;
  }

  /** Seats the players (and any computer players) in a random order and deals the first hand. */
  async start(people: Seated[], bots: number, stack: number) {
    const taken = new Set(people.map((p) => p.name.toLowerCase()));
    const pool = shuffled(STYLES.filter((s) => !taken.has(s.name.toLowerCase())), this.rng);
    const seats: { uid: string | null; name: string; bot: Style | null }[] = [
      ...people.map((p) => ({ uid: p.uid, name: p.name, bot: null })),
      ...pool.slice(0, bots).map((st) => ({ uid: null, name: st.name, bot: jitterStyle(st, this.rng) })),
    ];
    const order = shuffled(seats, this.rng);
    const table = newTable(order.map((x) => x.name), stack, Math.floor(this.rng() * 2 ** 31));
    this.s = {
      table, uids: order.map((x) => x.uid), bots: order.map((x) => x.bot), moods: order.map(() => 0),
      turn: 1, deadline: null, nextAt: null, message: dealMessage(table, table.seats.map((x) => x.name)), sound: "deal", over: false,
    };
    this.withDeadline();
    await this.publish(true);
    await updateMeta(this.c, this.code, { status: "playing" });
    this.listen();
    this.schedule();
  }

  /** People whose phones have dropped off get a shorter turn. */
  setOffline(uids: string[]) { this.offline = new Set(uids); }

  stop() {
    this.clear();
    this.unsub?.();
    this.unsub = null;
  }

  /** Deals the next hand straight away (the host can skip the pause). */
  nextHand() {
    const s = this.s;
    if (!s || s.over || s.table.phase !== "over") return;
    const names = s.table.seats.map((x) => x.name);
    const table = startHand(s.table);
    this.s = { ...s, table, turn: s.turn + 1, nextAt: null, message: dealMessage(table, names, s.table.bb), sound: "deal", moods: s.moods.map((m) => m * 0.75) };
    this.withDeadline();
    void this.publish(true);
    this.schedule();
  }

  private clear() { this.timers.forEach(clearTimeout); this.timers = []; }
  private later(ms: number, fn: () => void) { this.timers.push(setTimeout(fn, Math.max(0, ms))); }

  private listen() {
    this.unsub?.();
    this.unsub = watchIntents(this.c, this.code, (uid, intent) => {
      void clearIntent(this.c, this.code, uid);
      const s = this.s;
      if (!s || s.over || intent?.turn !== s.turn) return;
      const seat = s.uids.indexOf(uid);
      if (seat < 0 || s.table.toAct !== seat) return;
      this.apply(intent.action);
    });
  }

  private apply(a: Action) {
    const s = this.s!;
    let table: Table;
    try { table = act(s.table, a); } catch { return; } // an illegal move is ignored; the timer still runs
    const message = actionText(s.table, a, s.table.seats.map((x) => x.name));
    const next: HostState = {
      ...s, table, turn: s.turn + 1, message, deadline: null, nextAt: null,
      sound: table.phase === "over" ? "end" : a.type === "raise" ? "select" : a.type === "fold" ? "flip" : table.board.length > s.table.board.length ? "deal" : "tap",
    };
    if (table.phase === "over") {
      const r = table.result!;
      // A painful loss at a showdown puts a computer player on tilt for a few hands.
      next.moods = s.moods.map((m, i) => {
        const lost = table.seats[i].total - r.won[i];
        const hurt = r.showdown && r.shown.includes(i) && lost > (table.seats[i].stack + lost) * 0.3;
        return Math.min(1, m + (hurt ? 0.5 : 0));
      });
      if (alive(table) < 2) next.over = true;
      else next.nextAt = this.now() + NEXT_HAND_MS;
    }
    this.s = next;
    this.withDeadline();
    void this.publish(false);
    this.schedule();
  }

  /** Starts the turn clock when a person is to act. */
  private withDeadline() {
    const s = this.s!;
    const i = s.table.toAct;
    const uid = s.table.phase === "betting" && i !== null ? s.uids[i] : null;
    s.deadline = uid ? this.now() + (this.offline.has(uid) ? OFFLINE_TURN_MS : TURN_MS) : null;
  }

  private schedule() {
    this.clear();
    const s = this.s;
    if (!s || s.over) return;
    const turn = s.turn;
    const still = () => this.s?.turn === turn;
    if (s.table.phase === "over") {
      this.later((s.nextAt ?? 0) - this.now(), () => { if (still()) this.nextHand(); });
      return;
    }
    const i = s.table.toAct!;
    const bot = s.bots[i];
    if (bot) {
      // The computer decides only from its own view of the table, then "thinks" for a moment.
      this.later(350, () => {
        if (!still()) return;
        const d = decide(viewFor(s.table, i), bot, s.moods[i] ?? 0, this.rng);
        this.later(d.thinkMs - 350, () => { if (still()) this.apply(d.action); });
      });
    } else if (s.deadline) {
      this.later(s.deadline - this.now(), () => {
        if (!still()) return;
        const t = this.s!.table;
        this.apply(t.currentBet === t.seats[i].bet ? { type: "check" } : { type: "fold" });
      });
    }
  }

  private async publish(newHand: boolean) {
    const s = this.s!;
    const pub: PublicState = {
      table: redact(s.table), uids: s.uids, turn: s.turn, deadline: s.deadline, nextAt: s.nextAt,
      message: s.message, sound: s.sound, over: s.over,
      styles: s.over ? s.bots.map((b) => (b ? styleLabel(b) : null)) : null,
    };
    const writes: Promise<unknown>[] = [writeSecret(this.c, this.code, s)];
    // Each person's two cards go to a spot only they can read, before the table that mentions them.
    if (newHand) s.uids.forEach((uid, i) => { if (uid) writes.push(writeHole(this.c, this.code, uid, { handNo: s.table.handNo, hole: s.table.seats[i].hole })); });
    await Promise.all(writes);
    await writePublic(this.c, this.code, pub);
  }
}

function shuffled<T>(arr: readonly T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
