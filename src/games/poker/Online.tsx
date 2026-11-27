"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, ChevronLeft, Coins, Copy, Crown, LogOut, Minus, Plus, Share2, Trophy, WifiOff, X } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { button, input, panel } from "@/lib/ui";
import { PokerHost } from "./host";
import {
  CODE_LENGTH, MAX_SEATS, cleanCode, cleanName, clearGame, connect, createRoom, joinRoom, leaveRoom, removePlayer,
  sendIntent, updateMeta, watchRoom, type Conn, type Hole, type JoinError, type Meta, type Player, type PublicState,
} from "./rooms";
import Standings from "./Standings";
import TableView from "./TableView";
import { STACKS, fmt } from "./text";
import type { Action, Table } from "./engine";

const JOIN_ERRORS: Record<JoinError, string> = {
  missing: "No room with that code. Check it and try again.",
  started: "That game has already started.",
  full: "That room is full.",
};

/** Play with friends, each on their own phone. One phone hosts; the others join with a code. */
export default function Online({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  const [conn, setConn] = useState<Conn | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [pub, setPub] = useState<PublicState | null>(null);
  const [hole, setHole] = useState<Hole | null>(null);
  const host = useRef<PokerHost | null>(null);
  useGamePhase(false);

  const uid = conn?.uid ?? "";
  const isHost = !!meta && meta.host === uid;
  const playing = meta?.status === "playing" && !!pub;

  // Listen to the room.
  useEffect(() => {
    if (!conn || !code) return;
    return watchRoom(conn, code, { meta: setMeta, players: setPlayers, state: setPub, hole: setHole });
  }, [conn, code]);

  // The host's phone runs the game. After a reload it picks the saved game up again.
  useEffect(() => {
    if (!conn || !code || !isHost || meta?.status !== "playing" || host.current) return;
    const h = new PokerHost(conn, code);
    host.current = h;
    void h.resume();
  }, [conn, code, isHost, meta?.status]);
  useEffect(() => () => { host.current?.stop(); host.current = null; }, []);

  // People whose phone dropped off, or who left the room mid-game, get a short turn timer.
  const offlineUids = useMemo(() => (pub?.uids ?? Object.keys(players)).filter((u): u is string => !!u && (!players[u] || players[u].online === false)), [players, pub?.uids]);
  useEffect(() => { host.current?.setOffline(offlineUids); }, [offlineUids]);

  // Sounds for what just happened at the table.
  const lastTurn = useRef(0);
  useEffect(() => {
    if (!pub || pub.turn === lastTurn.current) return;
    lastTurn.current = pub.turn;
    const me = pub.uids.indexOf(uid);
    const r = pub.table.result;
    if (pub.sound === "end" && r) {
      if (me >= 0 && r.won[me] > 0) sfx.win();
      else if (me >= 0 && r.showdown && r.shown.includes(me)) sfx.wrong();
      else sfx.tap();
    } else if (pub.sound === "deal" || pub.sound === "flip") sfx.flip();
    else if (pub.sound === "select") sfx.select();
    else if (pub.sound === "tap") sfx.tap();
    if (pub.table.phase === "betting" && pub.table.toAct === me && me >= 0) sfx.go();
  }, [pub, uid]);

  async function enter(kind: "create" | "join") {
    const n = cleanName(name);
    if (!n) { setError("Type your name first."); return; }
    const c = cleanCode(joinCode);
    if (kind === "join" && c.length !== CODE_LENGTH) { setError(`Room codes have ${CODE_LENGTH} letters.`); return; }
    setBusy(true); setError("");
    try {
      const cn = await connect();
      if (kind === "create") {
        const newCode = await createRoom(cn, n, 1000);
        setCode(newCode);
      } else {
        const err = await joinRoom(cn, c, n);
        if (err) { setError(JOIN_ERRORS[err]); setBusy(false); return; }
        setCode(c);
      }
      setConn(cn);
      sfx.select();
    } catch {
      setError("Couldn't reach the game server. Check your connection and try again.");
    }
    setBusy(false);
  }

  async function leave() {
    sfx.tap();
    host.current?.stop(); host.current = null;
    if (conn && code) await leaveRoom(conn, code).catch(() => {});
    setCode(null); setMeta(null); setPub(null); setHole(null); setPlayers({});
    onExit();
  }

  async function startGame() {
    if (!conn || !code || !meta) return;
    const people = Object.entries(players).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([u, p]) => ({ uid: u, name: p.name }));
    const bots = Math.min(meta.bots, MAX_SEATS - people.length);
    if (people.length + bots < 2) return;
    sfx.select();
    track("game_start", { game_id: "poker", mode: "friends", players: people.length, bots, chips: meta.stack });
    host.current?.stop();
    const h = new PokerHost(conn, code);
    host.current = h;
    h.setOffline(offlineUids);
    await h.start(people, bots, meta.stack);
  }

  // Tell analytics once when the host's game finishes.
  const ended = useRef(false);
  useEffect(() => {
    if (!pub?.over || !isHost || ended.current) return;
    ended.current = true;
    track("game_end", { game_id: "poker", mode: "friends", players: pub.uids.filter(Boolean).length, bots: pub.uids.filter((u) => !u).length, hands: pub.table.handNo });
  }, [pub, isHost]);

  async function backToLobby() {
    if (!conn || !code) return;
    sfx.tap();
    host.current?.stop(); host.current = null;
    ended.current = false;
    await clearGame(conn, code);
  }

  /* ---------- Join or create ---------- */
  if (!code || !conn) {
    return (
      <Enter key="entry" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Play with friends</p>
          <p className="mt-1 text-muted">Everyone plays on their own phone. One of you makes a room, the rest join with its code.</p>
        </div>
        <div className={`${panel} grid gap-5`}>
          <label className="grid gap-2">
            <span className="font-display text-lg font-bold">Your name</span>
            <input className={input} value={name} maxLength={16} autoComplete="nickname" placeholder="e.g. Asha" onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="grid gap-2">
            <span className="font-display text-lg font-bold">Join a room</span>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input
                className={`${input} text-center font-display text-xl font-extrabold uppercase tracking-[0.3em]`} value={joinCode} maxLength={CODE_LENGTH}
                autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="CODE" aria-label="Room code"
                onChange={(e) => setJoinCode(cleanCode(e.target.value))}
                onKeyDown={(e) => { if (e.key === "Enter") void enter("join"); }}
              />
              <button type="button" className={button(initialCode ? "primary" : "ghost", "md")} disabled={busy} onClick={() => enter("join")}>Join</button>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold text-muted" aria-hidden="true"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
          <button type="button" className={button(initialCode ? "ghost" : "primary", "lg", "w-full")} disabled={busy} onClick={() => enter("create")}>Create a room</button>
          {error && <p role="alert" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">{error}</p>}
        </div>
        <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); onExit(); }}>
          <ChevronLeft size={18} aria-hidden="true" /> Back
        </button>
      </Enter>
    );
  }

  if (!meta) {
    return <p className="text-center font-semibold text-muted" role="status">Connecting…</p>;
  }

  /* ---------- Game ---------- */
  if (playing) {
    const me = pub.uids.indexOf(uid);
    const t: Table = pub.table;
    const names = t.seats.map((s, i) => (i === me ? "You" : s.name));
    const offline = pub.uids.map((u, i) => (u && offlineUids.includes(u) ? i : -1)).filter((i) => i >= 0);
    const hostAway = !isHost && (!players[meta.host] || players[meta.host].online === false);

    if (pub.over) {
      const winner = t.seats.findIndex((s) => !s.out);
      const order = t.seats.map((s, i) => ({ s, i })).sort((a, b) => b.s.stack - a.s.stack);
      return (
        <ResultCard
          icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
          title={winner === me ? "You took every chip!" : `${names[winner]} wins!`}
          subtitle={`${t.handNo} hands played.`}
          actions={[
            ...(isHost ? [{ label: "Back to lobby", onClick: backToLobby }] : []),
            { label: "Leave room", onClick: leave, icon: <LogOut size={18} aria-hidden="true" /> },
          ]}
        >
          <Standings rows={order.map(({ s, i }) => ({ seat: i, name: names[i], stack: s.stack, note: pub.styles?.[i] ? `Computer. ${pub.styles[i]}` : undefined }))} />
          {!isHost && <p className="text-sm text-muted">The host can take everyone back to the lobby for another game.</p>}
        </ResultCard>
      );
    }

    // Our own two cards arrive separately; only we can read them.
    const withMine: Table = me >= 0 && hole?.handNo === t.handNo
      ? { ...t, seats: t.seats.map((s, i) => (i === me ? { ...s, hole: hole.hole } : s)) }
      : t;
    const local = (serverMs: number | null) => (serverMs ? serverMs - conn.offset() : null);

    return (
      <Enter key="online-game" className="grid gap-3">
        <div className="flex items-center justify-between gap-2 text-sm font-bold text-muted">
          <span>Room {code}</span>
          <button type="button" className={button("ghost", "sm")} onClick={leave}><LogOut size={16} aria-hidden="true" /> Leave</button>
        </div>
        {hostAway && (
          <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-4 py-2 text-center text-sm font-bold">
            <WifiOff size={16} aria-hidden="true" /> The host&apos;s phone dropped off or left. The game continues when it&apos;s back.
          </p>
        )}
        {me < 0 ? (
          <p className="text-center text-muted">This game started without you. You can watch the next one from the lobby.</p>
        ) : (
          <TableView
            table={withMine} me={me} names={names} message={pub.message} offline={offline}
            deadline={local(pub.deadline)}
            onAction={(a: Action) => { void sendIntent(conn, code, { turn: pub.turn, action: a }); sfx.tap(); }}
            next={isHost
              ? { label: "Deal now", onClick: () => host.current?.nextHand(), at: local(pub.nextAt) }
              : { at: local(pub.nextAt) }}
          />
        )}
      </Enter>
    );
  }

  /* ---------- Lobby ---------- */
  const people = Object.entries(players).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
  const maxBots = Math.max(0, MAX_SEATS - people.length);
  const bots = Math.min(meta.bots, maxBots);
  const seats = people.length + bots;
  const hostGone = !players[meta.host];
  const removed = people.length > 0 && !players[uid];

  return (
    <Enter key="lobby" className="grid gap-4">
      <RoomCode code={code} />
      <div className={`${panel} grid gap-5`}>
        <div>
          <div className="flex items-baseline justify-between">
            <p className="font-display text-lg font-bold">Players</p>
            <p className="text-sm font-bold text-muted">{seats} of {MAX_SEATS} seats</p>
          </div>
          <ul className="mt-2 grid gap-2">
            {people.map(([u, p], i) => (
              <li key={u} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line bg-card px-3 py-1.5">
                <PlayerAvatar index={i} size={32} />
                <span className="min-w-0 flex-1 truncate font-bold">{p.name}{u === uid ? " (you)" : ""}</span>
                {u === meta.host && <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold"><Crown size={12} aria-hidden="true" />Host</span>}
                {p.online === false && <WifiOff size={16} className="text-muted" aria-label="Offline" />}
                {isHost && u !== uid && (
                  <button type="button" aria-label={`Remove ${p.name}`} className={button("ghost", "sm", "!px-0 w-10")} onClick={() => { sfx.tap(); void removePlayer(conn, code, u); }}>
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
            {Array.from({ length: bots }, (_, k) => (
              <li key={`bot-${k}`} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-dashed border-line px-3 py-1.5 text-muted">
                <span className="grid size-8 place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span>
                <span className="flex-1 font-bold">Computer player</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display text-lg font-bold">Computer players</p>
          {isHost ? (
            <div className="mt-2 flex items-center gap-3">
              <button type="button" aria-label="Fewer computer players" className={button("ghost", "md", "!px-0 w-12")} disabled={bots <= 0} onClick={() => void updateMeta(conn, code, { bots: bots - 1 })}><Minus size={20} aria-hidden="true" /></button>
              <p className="min-w-10 text-center font-display text-3xl font-extrabold tabular-nums" aria-live="polite">{bots}</p>
              <button type="button" aria-label="More computer players" className={button("ghost", "md", "!px-0 w-12")} disabled={bots >= maxBots} onClick={() => void updateMeta(conn, code, { bots: bots + 1 })}><Plus size={20} aria-hidden="true" /></button>
              <p className="flex-1 text-sm text-muted">{bots ? "They fill the empty seats and play like real players." : "Off. Add some to fill empty seats."}</p>
            </div>
          ) : (
            <p className="mt-1 text-muted">{bots ? `${bots} will join the table.` : "None. The host can add some."}</p>
          )}
        </div>

        {isHost ? (
          <Segmented label="Starting chips" options={STACKS} value={(STACKS as readonly number[]).includes(meta.stack) ? (meta.stack as (typeof STACKS)[number]) : 1000} onChange={(v) => void updateMeta(conn, code, { stack: v })} format={fmt} />
        ) : (
          <p className="flex items-center gap-2 font-bold"><Coins size={18} className="text-lav-text" aria-hidden="true" />{fmt(meta.stack)} chips each</p>
        )}
      </div>

      {removed ? (
        <p role="status" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">You were removed from this room.</p>
      ) : hostGone ? (
        <p role="status" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">The host left this room. Make a new one to keep playing.</p>
      ) : isHost ? (
        <button type="button" className={button("primary", "xl", "w-full")} disabled={seats < 2} onClick={startGame}>
          {seats < 2 ? "Waiting for players" : `Start with ${seats}`}
        </button>
      ) : (
        <p className="text-center font-semibold text-muted" role="status">Waiting for {players[meta.host]?.name ?? "the host"} to start…</p>
      )}
      <button type="button" className={button("ghost", "md", "w-full")} onClick={leave}><LogOut size={18} aria-hidden="true" /> Leave room</button>
    </Enter>
  );
}

function RoomCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}?room=${code}`;
  async function share() {
    sfx.tap();
    const data = { title: "Kinplay Poker", text: `Join my poker table. Room code ${code}`, url: link };
    try {
      if (navigator.share) { await navigator.share(data); return; }
    } catch { return; }
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  }
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  return (
    <div className="grid gap-2 rounded-[2rem] border-2 border-lav-strong bg-lav-soft p-4 text-center">
      <p className="text-sm font-bold text-muted">Room code</p>
      <p className="font-display text-5xl font-extrabold tracking-[0.25em] text-lav-text" aria-label={`Room code ${code.split("").join(" ")}`}>{code}</p>
      <button type="button" className={button("primary", "md", "mx-auto")} onClick={share}>
        {copied ? <Check size={18} aria-hidden="true" /> : canShare ? <Share2 size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {copied ? "Link copied" : canShare ? "Share invite" : "Copy invite link"}
      </button>
    </div>
  );
}
