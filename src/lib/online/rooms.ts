/**
 * Online rooms on Firebase Realtime Database with anonymous sign-in. Used by every online game.
 *
 * Layout under /rooms/<CODE> (rules in database.rules.json, details in docs/online-play.md):
 *   meta            { host, game, status: "lobby" | "playing", bots, opts, createdAt }   everyone reads, host writes
 *   players/<uid>   { name, joinedAt, online }                     everyone reads, each player writes their own
 *   public          { v: JSON of Published }                       everyone reads, host writes
 *   private/<uid>   { v: JSON }                                    only that player reads, host writes
 *   secret          { v: JSON of the host's full state }           host only (lets the host reload)
 *   intents/<uid>   { n, m }                                       player writes their next move, host reads
 * State is stored as JSON strings because the database drops empty arrays and nulls.
 * Firebase SDK modules load on demand, so games that are never played online don't pay for them.
 */
import type { Database } from "firebase/database";
import { firebaseConfig } from "@/lib/firebase";
import type { Seat } from "./types";

export const CODE_LENGTH = 4;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0 or 1
export const MAX_PEOPLE = 12;
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);
export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 16);

export interface Meta {
  host: string;
  game: string;
  status: "lobby" | "playing";
  bots: number;
  /** Lobby settings for the game. */
  opts: Record<string, string | number | boolean>;
  createdAt: number;
}
export interface Player { name: string; joinedAt: number; online?: boolean }

/** What the host publishes for everyone. */
export interface Published<V = unknown> {
  seats: Seat[];
  view: V;
  over: boolean;
  /** Goes up with every change, so phones can tell new states apart. */
  version: number;
}
export interface Intent<M = unknown> { n: number; m: M }

const DATABASE_URL = (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? `https://${firebaseConfig.projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`).replace(/\/$/, "");
const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";

export interface Conn {
  db: Database;
  uid: string;
  /** Add to Date.now() to get server time. */
  offset: () => number;
  sdk: typeof import("firebase/database");
}

let conn: Promise<Conn> | undefined;

/** Signs in anonymously and opens the database. Call from an event handler or effect. */
export function connect(): Promise<Conn> {
  conn ??= (async () => {
    const [{ getApps, initializeApp }, auth, sdk] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/database")]);
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    // Not getAuth(): it also loads Google's sign-in popup helper, which never finishes inside the iOS app.
    let a: ReturnType<typeof auth.getAuth>;
    try { a = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] }); }
    catch { a = auth.getAuth(app); } // already set up by an earlier attempt
    const db = sdk.getDatabase(app, EMULATOR ? `http://127.0.0.1:9000?ns=${firebaseConfig.projectId}-default-rtdb` : DATABASE_URL);
    if (EMULATOR && !(a as unknown as { emulatorConfig?: unknown }).emulatorConfig) {
      auth.connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
      sdk.connectDatabaseEmulator(db, "127.0.0.1", 9000);
    }
    const user = a.currentUser ?? (await auth.signInAnonymously(a)).user;
    let off = 0;
    sdk.onValue(sdk.ref(db, ".info/serverTimeOffset"), (s) => { off = s.val() ?? 0; });
    return { db, uid: user.uid, offset: () => off, sdk };
  })().catch((e) => { conn = undefined; throw e; });
  return conn;
}

/** Gives up on a server call after `ms`. Without it, a phone with Wi-Fi but no internet would wait forever. */
export function withTimeout<T>(work: Promise<T>, ms = 15000): Promise<T> {
  let id: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => { id = setTimeout(() => reject(new Error("Timed out")), ms); });
  return Promise.race([work, late]).finally(() => clearTimeout(id));
}

const path = (code: string, ...rest: string[]) => ["rooms", code, ...rest].join("/");
const pack = (v: unknown) => ({ v: JSON.stringify(v) });
const unpack = <T,>(snap: { val(): unknown }): T | null => {
  const v = snap.val() as { v?: string } | null;
  return v?.v ? (JSON.parse(v.v) as T) : null;
};

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

/** Creates a room for `game` with a fresh code and joins it as host. */
export async function createRoom(c: Conn, game: string, name: string, opts: Meta["opts"]): Promise<string> {
  const { sdk, db, uid } = c;
  for (let tries = 0; tries < 8; tries++) {
    const code = newCode();
    const meta: Meta = { host: uid, game, status: "lobby", bots: 0, opts, createdAt: Date.now() + c.offset() };
    const res = await sdk.runTransaction(sdk.ref(db, path(code, "meta")), (cur) => (cur ? undefined : meta), { applyLocally: false });
    if (res.committed) {
      await joinRoom(c, code, game, name, 99);
      return code;
    }
  }
  throw new Error("Could not find a free room code.");
}

export type JoinError = "missing" | "other-game" | "started" | "full";

/** Adds this player to a room's lobby, or rejoins a room they are already in. `maxSeats` can depend on the lobby settings. */
export async function joinRoom(c: Conn, code: string, game: string, name: string, maxSeats: number | ((opts: Meta["opts"]) => number)): Promise<JoinError | null> {
  const { sdk, db, uid } = c;
  const [metaSnap, playersSnap] = await Promise.all([sdk.get(sdk.ref(db, path(code, "meta"))), sdk.get(sdk.ref(db, path(code, "players")))]);
  const meta = metaSnap.val() as Meta | null;
  if (!meta) return "missing";
  if (meta.game !== game) return "other-game";
  const players = (playersSnap.val() ?? {}) as Record<string, Player>;
  const already = !!players[uid];
  if (!already && meta.status !== "lobby") return "started";
  const cap = typeof maxSeats === "function" ? maxSeats(meta.opts ?? {}) : maxSeats;
  if (!already && Object.keys(players).length + (meta.bots ?? 0) >= Math.min(cap, MAX_PEOPLE)) return "full";
  const me = sdk.ref(db, path(code, "players", uid));
  await sdk.update(me, { name, joinedAt: players[uid]?.joinedAt ?? Date.now() + c.offset(), online: true });
  await sdk.onDisconnect(sdk.child(me, "online")).set(false);
  return null;
}

/** The game a room code belongs to, so a code typed into the wrong game can point to the right one. */
export async function roomGame(c: Conn, code: string): Promise<string | null> {
  const s = await c.sdk.get(c.sdk.ref(c.db, path(code, "meta", "game")));
  return (s.val() as string | null) ?? null;
}

export async function leaveRoom(c: Conn, code: string) {
  const { sdk, db, uid } = c;
  await sdk.onDisconnect(sdk.ref(db, path(code, "players", uid, "online"))).cancel();
  await sdk.remove(sdk.ref(db, path(code, "players", uid)));
}

export const updateMeta = (c: Conn, code: string, patch: Partial<Meta> | Record<string, unknown>) => c.sdk.update(c.sdk.ref(c.db, path(code, "meta")), patch);
export const removePlayer = (c: Conn, code: string, uid: string) => c.sdk.remove(c.sdk.ref(c.db, path(code, "players", uid)));

/** Listens to everything a player needs. Returns an unsubscribe function. */
export function watchRoom<V, P>(c: Conn, code: string, on: {
  meta: (m: Meta | null) => void; players: (p: Record<string, Player>) => void; pub: (s: Published<V> | null) => void; secret: (s: P | null) => void;
}) {
  const { sdk, db, uid } = c;
  const offs = [
    sdk.onValue(sdk.ref(db, path(code, "meta")), (s) => on.meta(s.val() as Meta | null)),
    sdk.onValue(sdk.ref(db, path(code, "players")), (s) => on.players((s.val() ?? {}) as Record<string, Player>)),
    sdk.onValue(sdk.ref(db, path(code, "public")), (s) => on.pub(unpack<Published<V>>(s))),
    sdk.onValue(sdk.ref(db, path(code, "private", uid)), (s) => on.secret(unpack<P>(s))),
  ];
  return () => offs.forEach((off) => off());
}

let nonce = 0;
export const sendMove = (c: Conn, code: string, m: unknown) => c.sdk.set(c.sdk.ref(c.db, path(code, "intents", c.uid)), { n: ++nonce + Math.random(), m });

/* Host-only writes and reads. */
export const writePublic = (c: Conn, code: string, s: Published) => c.sdk.set(c.sdk.ref(c.db, path(code, "public")), pack(s));
export const writePrivate = (c: Conn, code: string, uid: string, v: unknown) => c.sdk.set(c.sdk.ref(c.db, path(code, "private", uid)), pack(v));
export const writeSecret = (c: Conn, code: string, s: unknown) => c.sdk.set(c.sdk.ref(c.db, path(code, "secret")), pack(s));
export const readSecret = async <T,>(c: Conn, code: string) => unpack<T>(await c.sdk.get(c.sdk.ref(c.db, path(code, "secret"))));
export const clearIntent = (c: Conn, code: string, uid: string) => c.sdk.remove(c.sdk.ref(c.db, path(code, "intents", uid)));
export function watchIntents(c: Conn, code: string, on: (uid: string, i: Intent) => void) {
  return c.sdk.onValue(c.sdk.ref(c.db, path(code, "intents")), (s) => {
    s.forEach((child) => { on(child.key!, child.val() as Intent); });
  });
}
/* Ready in the lobby. Players can't write to the room themselves, so they tell the host, whose phone notes it in the room's opts. */
const readyKey = (uid: string) => `ready:${uid}`;
export const isReady = (meta: Meta | null, uid: string) => meta?.opts?.[readyKey(uid)] === true;
export const sendReady = (c: Conn, code: string, on: boolean) => sendMove(c, code, { t: "lobby-ready", on });
/** Host only: listens for Ready taps while the room is in the lobby. */
export function collectReady(c: Conn, code: string) {
  return watchIntents(c, code, (uid, { m }) => {
    void clearIntent(c, code, uid);
    const msg = m as { t?: string; on?: boolean } | null;
    if (msg?.t === "lobby-ready") void updateMeta(c, code, { [`opts/${readyKey(uid)}`]: msg.on === true });
  });
}
/** Host only: forgets Ready for these players (they left, or the game is starting). */
export const clearReady = (c: Conn, code: string, uids: string[]) =>
  updateMeta(c, code, Object.fromEntries(uids.map((u) => [`opts/${readyKey(u)}`, null])));
export const readyUids = (meta: Meta | null) => Object.keys(meta?.opts ?? {}).filter((k) => k.startsWith("ready:")).map((k) => k.slice(6));
/** Ends the game and returns everyone to the lobby. */
export const clearGame = (c: Conn, code: string) =>
  c.sdk.update(c.sdk.ref(c.db, path(code)), { public: null, private: null, secret: null, intents: null, "meta/status": "lobby" });
