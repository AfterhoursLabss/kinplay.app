/**
 * Runs any OnlineGame on the host's phone: applies people's moves, fires timers (computer turns,
 * timeouts, countdowns), and publishes the public view plus each person's private view.
 * The full state is saved to the host-only `secret` node so a reload picks the game up again.
 */
import { clearIntent, readLiveKey, readSecret, setLive, updateMeta, watchIntents, writePrivate, writePublic, writeSecret, type Conn } from "./rooms";
import type { Ctx, OnlineGame, Seat } from "./types";

interface Saved<S> { s: S; seats: Seat[]; version: number }

export class RoomHost<S, M, O extends object, V = unknown, P = unknown> {
  private st: Saved<S> | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private unsub: (() => void) | null = null;
  private away = new Set<number>();
  private awayUids: string[] = [];
  private sentStage: { key: string; by: string | null } | null = null;
  private stopped = false;
  private sentPrivate = new Map<string, string>();
  private lastNonce = new Map<string, number>();

  constructor(private c: Conn, private code: string, private game: OnlineGame<S, M, O, V, P>, private rng: () => number = Math.random) {}

  private ctx = (): Ctx => ({ now: Date.now() + this.c.offset(), rng: this.rng, away: this.away });

  /** Picks a saved game up after a reload. Returns false if there is none. */
  async resume(): Promise<boolean> {
    const saved = await readSecret<Saved<S>>(this.c, this.code);
    if (!saved) return false;
    if (this.game.stage) {
      const key = await readLiveKey(this.c, this.code);
      if (key) this.sentStage = { key, by: null }; // keep what is already drawn
    }
    if (this.stopped) return false;
    this.st = saved;
    this.away = this.awaySeats(saved.seats);
    this.listen();
    await this.push();
    if (!this.stopped) this.schedule();
    return true;
  }

  /** Seats the people (plus `bots` computer players) and starts the game. */
  async start(people: { uid: string; name: string }[], bots: number, botNames: string[], opts: O) {
    const taken = new Set(people.map((p) => p.name.toLowerCase()));
    const names = shuffle(botNames.filter((n) => !taken.has(n.toLowerCase())), this.rng);
    let seats: Seat[] = [
      ...people.map((p) => ({ uid: p.uid, name: p.name })),
      ...names.slice(0, bots).map((name) => ({ uid: null, name })),
    ];
    if (this.game.shuffleSeats !== false) seats = shuffle(seats, this.rng);
    this.away = this.awaySeats(seats);
    this.st = { s: this.game.start(seats, opts, this.ctx()), seats, version: 1 };
    this.sentPrivate.clear();
    await this.publish();
    await updateMeta(this.c, this.code, { status: "playing" });
    this.listen();
    this.schedule();
  }

  /** People whose phones dropped off (or who left) by uid. */
  setAway(uids: string[]) {
    this.awayUids = uids;
    if (!this.st) return;
    const next = this.awaySeats(this.st.seats);
    const changed = next.size !== this.away.size || [...next].some((i) => !this.away.has(i));
    this.away = next;
    if (changed) this.schedule();
  }

  private awaySeats = (seats: Seat[]) => new Set(seats.flatMap((x, i) => (x.uid && this.awayUids.includes(x.uid) ? [i] : [])));

  /** Gives a seat to the same person on another phone. */
  reseat(seat: number, uid: string) {
    if (!this.st?.seats[seat] || this.st.seats.some((x) => x.uid === uid)) return;
    this.st = { ...this.st, seats: this.st.seats.map((x, i) => (i === seat ? { ...x, uid } : x)), version: this.st.version + 1 };
    this.away = this.awaySeats(this.st.seats);
    void this.push();
    this.schedule();
  }

  /** Lets the host's own buttons change the state (e.g. "Deal now"). */
  run(fn: (s: S, ctx: Ctx) => S | null) {
    if (!this.st) return;
    this.commit(fn(this.st.s, this.ctx()));
  }

  stop() {
    this.stopped = true;
    this.clear();
    this.unsub?.();
    this.unsub = null;
  }

  /** Over for good: no more moves or timers. */
  private finished = (s: S) => this.game.over(s) && !this.game.rematch;

  private clear() { this.timers.forEach(clearTimeout); this.timers = []; }

  private listen() {
    this.unsub?.();
    this.unsub = watchIntents(this.c, this.code, (uid, intent) => {
      void clearIntent(this.c, this.code, uid);
      if (!this.st || !intent || this.lastNonce.get(uid) === intent.n) return;
      this.lastNonce.set(uid, intent.n);
      const seat = this.st.seats.findIndex((x) => x.uid === uid);
      if (seat < 0 || this.finished(this.st.s)) return;
      let next: S | null = null;
      try { next = this.game.move(this.st.s, seat, intent.m as M, this.ctx()); } catch { next = null; }
      this.commit(next);
    });
  }

  private commit(next: S | null) {
    if (!next || !this.st || next === this.st.s) return;
    this.st = { ...this.st, s: next, version: this.st.version + 1 };
    void this.push();
    this.schedule();
  }

  private schedule() {
    this.clear();
    const st = this.st;
    if (!st || this.finished(st.s)) return;
    const version = st.version;
    let timers: ReturnType<typeof this.game.timers> = [];
    try { timers = this.game.timers(st.s, this.ctx()); } catch (e) { console.error("online timers", e); }
    for (const t of timers) {
      this.timers.push(setTimeout(() => {
        if (this.st?.version !== version) return;
        let next: S | null = null;
        try { next = t.fire(this.st.s, this.ctx()); } catch (e) { console.error("online timer", e); }
        this.commit(next);
      }, Math.max(0, t.at - this.ctx().now)));
    }
  }

  /** Publishing fails when this phone lost its connection and another one took over as host. That is fine: theirs counts. */
  private push = () => this.publish().catch((e) => { console.warn("online publish", e); });

  private async publish() {
    const st = this.st!;
    const writes: Promise<unknown>[] = [writeSecret(this.c, this.code, st)];
    // Private views go out before the public one that refers to them, and only when they change.
    if (this.game.secret) {
      st.seats.forEach((seat, i) => {
        if (!seat.uid) return;
        const v = JSON.stringify(this.game.secret!(st.s, i) ?? null);
        if (this.sentPrivate.get(seat.uid) === v) return;
        this.sentPrivate.set(seat.uid, v);
        writes.push(writePrivate(this.c, this.code, seat.uid, JSON.parse(v)));
      });
    }
    if (this.game.stage) {
      const { key, seat } = this.game.stage(st.s);
      const by = seat === null ? null : st.seats[seat].uid;
      if (this.sentStage?.key !== key || this.sentStage.by !== by) {
        writes.push(setLive(this.c, this.code, key, by, this.sentStage?.key !== key));
        this.sentStage = { key, by };
      }
    }
    await Promise.all(writes);
    await writePublic(this.c, this.code, { seats: st.seats, view: this.game.view(st.s), over: this.game.over(st.s), version: st.version });
  }
}

export function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
