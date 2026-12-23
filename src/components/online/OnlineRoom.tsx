"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bot, Check, ChevronLeft, Copy, Crown, LogOut, Minus, Plus, Share2, WifiOff, X } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { canShareSheet, publicUrl, share } from "@/lib/native";
import { RoomHost } from "@/lib/online/host";
import {
  CODE_LENGTH, MAX_PEOPLE, cleanCode, cleanName, clearGame, clearReady, collectReady, connect, createRoom, isReady, joinRoom, leaveRoom,
  readyUids, removePlayer, roomGame, sendMove, sendReady, updateMeta, watchRoom, withTimeout, type Conn, type JoinError, type Meta, type Player, type Published,
} from "@/lib/online/rooms";
import type { Ctx, OnlineGame, Seat } from "@/lib/online/types";
import { games } from "@/data/games";
import { button, input, panel } from "@/lib/ui";
import { useOnline } from "@/lib/useOnline";

/** Everything a game's online screen gets. */
export interface Room<V, P, M, S = unknown> {
  view: V;
  /** This player's private view (their cards, their word), if the game has one. */
  secret: P | null;
  seats: Seat[];
  /** This player's seat, or -1 when watching. */
  me: number;
  /** Seats whose person is offline or left. */
  away: number[];
  over: boolean;
  version: number;
  isHost: boolean;
  send: (m: M) => void;
  /** Host only: change the state directly (e.g. "Deal now"). */
  hostRun: ((fn: (s: S, ctx: Ctx) => S | null) => void) | null;
  /** Converts a server time from the view into this phone's clock. */
  local: (serverMs: number) => number;
  backToLobby: (() => void) | null;
  leave: () => void;
}

/** The game this phone is hosting, by room code. Lives outside React so handlers can reach it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const hosts = new Map<string, RoomHost<any, any, any, any, any>>();
const stopHost = (code: string | null) => { if (!code) return; hosts.get(code)?.stop(); hosts.delete(code); };

const JOIN_ERRORS: Record<JoinError, string> = {
  missing: "No room with that code. Check it and try again.",
  "other-game": "That code is for a different game.",
  started: "That game has already started.",
  full: "That room is full.",
};

/**
 * The online flow shared by every game: name and code, then the lobby, then the game itself
 * (rendered by `children`). The phone that creates the room hosts the game.
 */
export default function OnlineRoom<S, M, O extends object, V, P>({
  game, title, blurb, initialCode, onExit, botNames = [], settings, seatTarget, readyUp = false, children,
}: {
  game: OnlineGame<S, M, O, V, P>;
  title: string;
  blurb: string;
  initialCode: string;
  onExit: () => void;
  botNames?: string[];
  /** Lobby settings. `set` is null for players who aren't the host. */
  settings?: (opts: O, set: ((patch: Partial<O>) => void) | null) => ReactNode;
  /** A fixed room size chosen in the lobby settings. The room then fills to it and starts by itself. */
  seatTarget?: (opts: O) => number;
  /** Everyone but the host taps Ready in the lobby, and only then can the host start (instead of starting by itself). */
  readyUp?: boolean;
  children: (room: Room<V, P, M, S>) => ReactNode;
}) {
  const [conn, setConn] = useState<Conn | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReactNode>("");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [pub, setPub] = useState<Published<V> | null>(null);
  const [secret, setSecret] = useState<P | null>(null);
  const online = useOnline();
  useGamePhase(false);

  const uid = conn?.uid ?? "";
  const isHost = !!meta && meta.host === uid;
  const playing = meta?.status === "playing" && !!pub;
  const opts = { ...game.defaults, ...(meta?.opts ?? {}) } as O;

  useEffect(() => {
    if (!conn || !code) return;
    return watchRoom<V, P>(conn, code, { meta: setMeta, players: setPlayers, pub: setPub, secret: setSecret });
  }, [conn, code]);

  // The host's phone runs the game. After a reload it picks the saved game up again.
  useEffect(() => {
    if (!conn || !code || !isHost || meta?.status !== "playing" || hosts.has(code)) return;
    const h = new RoomHost(conn, code, game);
    hosts.set(code, h);
    void h.resume();
  }, [conn, code, isHost, meta?.status, game]);
  useEffect(() => () => stopHost(code), [code]);

  // People whose phone dropped off, or who left mid-game.
  const awayUids = useMemo(() => (pub?.seats.map((s) => s.uid) ?? Object.keys(players)).filter((u): u is string => !!u && (!players[u] || players[u].online === false)), [players, pub?.seats]);
  useEffect(() => { if (code) hosts.get(code)?.setAway(awayUids); }, [awayUids, pub?.version, code]);

  // Tell analytics once when a hosted game finishes.
  const ended = useRef(false);
  useEffect(() => {
    if (!pub || !isHost) return;
    if (!pub.over) {
      // The same room started another game by itself (games with `rematch`).
      if (ended.current) track("game_start", { game_id: game.id, replay: true, mode: "online", players: pub.seats.filter((s) => s.uid).length, bots: pub.seats.filter((s) => !s.uid).length });
      ended.current = false;
      return;
    }
    if (ended.current) return;
    ended.current = true;
    track("game_end", { game_id: game.id, mode: "online", players: pub.seats.filter((s) => s.uid).length, bots: pub.seats.filter((s) => !s.uid).length });
  }, [pub, isHost, game.id]);

  async function enter(kind: "create" | "join") {
    const n = cleanName(name);
    if (!n) { setError("Type your name first."); return; }
    const c = cleanCode(joinCode);
    if (kind === "join" && c.length !== CODE_LENGTH) { setError(`Room codes have ${CODE_LENGTH} characters.`); return; }
    setBusy(true); setError("");
    try {
      const cn = await withTimeout(connect());
      if (kind === "create") {
        setCode(await withTimeout(createRoom(cn, game.id, n, game.defaults as Meta["opts"])));
      } else {
        const err = await withTimeout(joinRoom(cn, c, game.id, n, seatTarget ? (o) => seatTarget({ ...game.defaults, ...o } as O) : game.maxSeats));
        if (err === "other-game") {
          const otherId = await withTimeout(roomGame(cn, c));
          const other = games.find((g) => g.id === otherId);
          setError(other ? <>That code is for <Link className="underline" href={`${other.href}?room=${c}`}>{other.title}</Link>. Tap to go there.</> : JOIN_ERRORS[err]);
          setBusy(false);
          return;
        }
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
    stopHost(code);
    if (conn && code) await leaveRoom(conn, code).catch(() => {});
    setCode(null); setMeta(null); setPub(null); setSecret(null); setPlayers({});
    onExit();
  }

  const people = Object.entries(players).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
  const maxBots = Math.max(0, Math.min(game.maxBots, game.maxSeats - people.length));
  const bots = Math.min(meta?.bots ?? 0, maxBots);
  const seatCount = people.length + bots;
  const target = seatTarget ? Math.max(game.minSeats, Math.min(game.maxSeats, seatTarget(opts))) : null;
  const allOnline = people.every(([, p]) => p.online !== false);

  // A room with a fixed size starts as soon as it is full and everyone is connected.
  const autoStart = !!target && !readyUp && isHost && meta?.status === "lobby" && seatCount === target && allOnline;

  // Ready taps go through the host's phone. Someone who leaves has to tap it again.
  const collecting = readyUp && isHost && meta?.status === "lobby";
  useEffect(() => (conn && code && collecting ? collectReady(conn, code) : undefined), [conn, code, collecting]);
  const gone = collecting ? readyUids(meta).filter((u) => !players[u]).join() : "";
  useEffect(() => { if (conn && code && gone) void clearReady(conn, code, gone.split(",")); }, [conn, code, gone]);
  const waitingReady = readyUp ? people.filter(([u]) => u !== meta?.host && !isReady(meta, u)).length : 0;

  async function startGame() {
    if (!conn || !code || !meta) return;
    if (readyUp && (seatCount !== target || waitingReady > 0 || !allOnline)) return;
    if (seatCount < game.minSeats || seatCount > game.maxSeats) return;
    sfx.select();
    track("game_start", { game_id: game.id, mode: "online", players: people.length, bots });
    stopHost(code);
    const h = new RoomHost(conn, code, game);
    hosts.set(code, h);
    ended.current = false;
    await h.start(people.map(([u, p]) => ({ uid: u, name: p.name })), bots, botNames, opts);
    h.setAway(awayUids);
    if (readyUp) await clearReady(conn, code, readyUids(meta));
  }

  const starting = useRef(false);
  useEffect(() => {
    if (!autoStart) { starting.current = false; return; }
    if (starting.current) return;
    const id = window.setTimeout(() => { starting.current = true; void startGame(); }, 600);
    return () => window.clearTimeout(id);
  }); // runs after every render, so startGame sees the latest lobby

  async function backToLobby() {
    if (!conn || !code) return;
    sfx.tap();
    stopHost(code);
    await clearGame(conn, code);
  }

  /* ---------- Name and code ---------- */
  if (!code || !conn) {
    return (
      <Enter key="entry" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">{title}</p>
          <p className="mt-1 text-muted">{blurb}</p>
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
              <button type="button" className={button(initialCode ? "primary" : "ghost", "md")} disabled={busy || !online} onClick={() => enter("join")}>Join</button>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold text-muted" aria-hidden="true"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
          <button type="button" className={button(initialCode ? "ghost" : "primary", "lg", "w-full")} disabled={busy || !online} onClick={() => enter("create")}>Create a room</button>
          {!online && <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 text-center font-semibold"><WifiOff size={18} className="shrink-0" aria-hidden="true" /> You&apos;re offline. Connect to the internet to play with friends.</p>}
          {error && <p role="alert" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">{error}</p>}
        </div>
        <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); onExit(); }}>
          <ChevronLeft size={18} aria-hidden="true" /> Back
        </button>
      </Enter>
    );
  }

  if (!meta) return <p className="text-center font-semibold text-muted" role="status">Connecting…</p>;

  /* ---------- Playing ---------- */
  if (playing) {
    const me = pub.seats.findIndex((s) => s.uid === uid);
    const away = pub.seats.map((s, i) => (s.uid && awayUids.includes(s.uid) ? i : -1)).filter((i) => i >= 0);
    const hostAway = !isHost && (!players[meta.host] || players[meta.host].online === false);
    const room: Room<V, P, M, S> = {
      view: pub.view, secret, seats: pub.seats, me, away, over: pub.over, version: pub.version, isHost,
      send: (m) => { void sendMove(conn, code, m); },
      hostRun: isHost ? (fn) => hosts.get(code)?.run(fn) : null,
      local: (ms) => ms - conn.offset(),
      backToLobby: isHost ? backToLobby : null,
      leave,
    };
    return (
      <Enter key="online-play" className="grid gap-3">
        <div className="flex items-center justify-between gap-2 text-sm font-bold text-muted">
          <span>Room {code}</span>
          <button type="button" className={button("ghost", "sm")} onClick={leave}><LogOut size={16} aria-hidden="true" /> Leave</button>
        </div>
        {!online && (
          <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-4 py-2 text-center text-sm font-bold">
            <WifiOff size={16} aria-hidden="true" /> You&apos;re offline. The game continues when you&apos;re back.
          </p>
        )}
        {online && hostAway && !pub.over && (
          <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-4 py-2 text-center text-sm font-bold">
            <WifiOff size={16} aria-hidden="true" /> The host&apos;s phone dropped off or left. The game continues when it&apos;s back.
          </p>
        )}
        {me < 0 && <p className="text-center text-sm text-muted">This game started without you. You&apos;re watching.</p>}
        {children(room)}
      </Enter>
    );
  }

  /* ---------- Lobby ---------- */
  const hostGone = !players[meta.host];
  const removed = people.length > 0 && !players[uid];
  const tooMany = seatCount > (target ?? game.maxSeats);
  const setOpts = isHost ? (patch: Partial<O>) => { void updateMeta(conn, code, Object.fromEntries(Object.entries(patch).map(([k, v]) => [`opts/${k}`, v]))); } : null;

  return (
    <Enter key="lobby" className="grid gap-4">
      <RoomCode code={code} title={title} />
      <div className={`${panel} grid gap-5`}>
        <div>
          <div className="flex items-baseline justify-between">
            <p className="font-display text-lg font-bold">Players</p>
            <p className="text-sm font-bold text-muted">{target ? `${seatCount} of ${target} joined` : game.minSeats === game.maxSeats ? `${seatCount} of ${game.maxSeats}` : `${seatCount} of up to ${Math.min(game.maxSeats, MAX_PEOPLE + game.maxBots)}`}</p>
          </div>
          <ul className="mt-2 grid gap-2">
            {people.map(([u, p], i) => (
              <li key={u} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line bg-card px-3 py-1.5">
                <PlayerAvatar index={i} size={32} />
                <span className="min-w-0 flex-1 truncate font-bold">{p.name}{u === uid ? " (you)" : ""}</span>
                {u === meta.host && <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold"><Crown size={12} aria-hidden="true" />Host</span>}
                {readyUp && u !== meta.host && (isReady(meta, u)
                  ? <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-xs font-bold"><Check size={12} aria-hidden="true" />Ready</span>
                  : <span className="text-sm text-muted">Not ready</span>)}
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

        {game.maxBots > 0 && (
          <div>
            <p className="font-display text-lg font-bold">Computer players</p>
            {isHost ? (
              <div className="mt-2 flex items-center gap-3">
                <button type="button" aria-label="Fewer computer players" className={button("ghost", "md", "!px-0 w-12")} disabled={bots <= 0} onClick={() => void updateMeta(conn, code, { bots: bots - 1 })}><Minus size={20} aria-hidden="true" /></button>
                <p className="min-w-10 text-center font-display text-3xl font-extrabold tabular-nums" aria-live="polite">{bots}</p>
                <button type="button" aria-label="More computer players" className={button("ghost", "md", "!px-0 w-12")} disabled={bots >= maxBots} onClick={() => void updateMeta(conn, code, { bots: bots + 1 })}><Plus size={20} aria-hidden="true" /></button>
                <p className="flex-1 text-sm text-muted">{bots ? "They fill the empty seats." : "Off. Add some to fill empty seats."}</p>
              </div>
            ) : (
              <p className="mt-1 text-muted">{bots ? `${bots} will join.` : "None. The host can add some."}</p>
            )}
          </div>
        )}

        {settings?.(opts, setOpts)}
      </div>

      {removed ? (
        <p role="status" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">You were removed from this room.</p>
      ) : hostGone ? (
        <p role="status" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">The host left this room. Make a new one to keep playing.</p>
      ) : target && readyUp ? (
        <div className="grid gap-3">
          {isHost ? (
            <button type="button" className={button("primary", "xl", "w-full")} disabled={seatCount !== target || waitingReady > 0 || !allOnline} onClick={startGame}>Start</button>
          ) : (
            <button type="button" aria-pressed={isReady(meta, uid)} className={button(isReady(meta, uid) ? "ghost" : "primary", "xl", "w-full")} onClick={() => { sfx.select(); void sendReady(conn, code, !isReady(meta, uid)); }}>
              {isReady(meta, uid) ? "Not ready" : "Ready"}
            </button>
          )}
          <p className="text-center font-semibold text-muted" role="status">
            {tooMany ? `Room is for ${target}. ${isHost ? "Remove someone, or pick a bigger room." : "Waiting for the host."}`
              : seatCount < target ? `Waiting for ${target - seatCount} more to join${isHost && seatCount >= game.minSeats ? ", or pick a smaller room" : ""}…`
              : !allOnline ? "Waiting for someone to reconnect…"
              : waitingReady > 0 ? (isHost || isReady(meta, uid) ? `Waiting for ${waitingReady} to tap Ready…` : "Tap Ready when you're set.")
              : isHost ? "Everyone's ready. Tap Start." : `Waiting for ${players[meta.host]?.name ?? "the host"} to start…`}
          </p>
        </div>
      ) : target ? (
        <p className="text-center font-semibold text-muted" role="status">
          {tooMany ? `Room is for ${target}. ${isHost ? "Remove someone, or pick a bigger room." : "Waiting for the host."}` : seatCount < target ? `Waiting for ${target - seatCount} more to join…` : "Everyone's here. Starting…"}
        </p>
      ) : isHost ? (
        <button type="button" className={button("primary", "xl", "w-full")} disabled={seatCount < game.minSeats || tooMany} onClick={startGame}>
          {tooMany ? `Up to ${game.maxSeats} players` : seatCount < game.minSeats ? `Waiting for players (${game.minSeats} needed)` : `Start with ${seatCount}`}
        </button>
      ) : (
        <p className="text-center font-semibold text-muted" role="status">Waiting for {players[meta.host]?.name ?? "the host"} to start…</p>
      )}
      <button type="button" className={button("ghost", "md", "w-full")} onClick={leave}><LogOut size={18} aria-hidden="true" /> Leave room</button>
    </Enter>
  );
}

function RoomCode({ code, title }: { code: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const sheet = canShareSheet();
  async function invite() {
    sfx.tap();
    const url = publicUrl(`${window.location.pathname}?room=${code}`);
    const how = await share({ title: `Kinplay: ${title}`, text: `Join my game on Kinplay. Open the app and type room code ${code}.`, url });
    if (how === "copy") { setCopied(true); setTimeout(() => setCopied(false), 1500); }
  }
  return (
    <div className="grid gap-2 rounded-[2rem] border-2 border-lav-strong bg-lav-soft p-4 text-center">
      <p className="text-sm font-bold text-muted">Room code</p>
      <p className="font-display text-5xl font-extrabold tracking-[0.25em] text-lav-text" aria-label={`Room code ${code.split("").join(" ")}`}>{code}</p>
      <button type="button" className={button("primary", "md", "mx-auto")} onClick={invite}>
        {copied ? <Check size={18} aria-hidden="true" /> : sheet ? <Share2 size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {copied ? "Link copied" : sheet ? "Share invite" : "Copy invite link"}
      </button>
    </div>
  );
}
