/**
 * Online rooms for Poker, on Firebase Realtime Database with anonymous sign-in.
 *
 * Layout under /poker/<CODE>:
 *   meta            { host, status: "lobby" | "playing", stack, bots, createdAt }   everyone reads, host writes
 *   players/<uid>   { name, joinedAt, online }                                     everyone reads, each player writes their own
 *   public          { v: JSON of PublicState }                                     everyone reads, host writes
 *   private/<uid>   { v: JSON of { handNo, hole } }                                only that player reads, host writes
 *   secret          { v: JSON of the host's full state }                           host only (lets the host reload)
 *   intents/<uid>   { turn, action }                                               player writes, host reads
 * Security rules live in database.rules.json. Firebase SDK modules are loaded on demand.
 */
import type { Database } from "firebase/database";
import { firebaseConfig } from "@/lib/firebase";
import type { Card } from "./cards";
import type { Action, Table } from "./engine";

export const MAX_SEATS = 8;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
export const CODE_LENGTH = 4;
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);
export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 16);

export interface Meta { host: string; status: "lobby" | "playing"; stack: number; bots: number; createdAt: number }
export interface Player { name: string; joinedAt: number; online?: boolean }

/** Seat i is played by a person (`uid`) or by the computer (`uid: null`). */
export interface PublicState {
  table: Table;
  uids: (string | null)[];
  /** Goes up by one with every action and every new hand; intents must quote it. */
  turn: number;
  /** Server time (ms) when the player to act runs out of time. */
  deadline: number | null;
  /** Server time (ms) when the next hand will be dealt. */
  nextAt: number | null;
  message: string;
  /** What to play when this state arrives. */
  sound: "deal" | "tap" | "select" | "flip" | "end" | null;
  /** Set when the game is over. Computer players' styles are revealed then. */
  over: boolean;
  styles: (string | null)[] | null;
}
export interface Hole { handNo: number; hole: Card[] }
export interface Intent { turn: number; action: Action }

const DATABASE_URL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? `https://${firebaseConfig.projectId}-default-rtdb.firebaseio.com`;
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
    const a = auth.getAuth(app);
    const db = sdk.getDatabase(app, EMULATOR ? `http://127.0.0.1:9000?ns=${firebaseConfig.projectId}-default-rtdb` : DATABASE_URL);
    if (EMULATOR && !(a as unknown as { emulatorConfig?: unknown }).emulatorConfig) {
      auth.connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
      sdk.connectDatabaseEmulator(db, "127.0.0.1", 9000);
    }
    const cred = a.currentUser ?? (await auth.signInAnonymously(a)).user;
    let off = 0;
    sdk.onValue(sdk.ref(db, ".info/serverTimeOffset"), (s) => { off = s.val() ?? 0; });
    return { db, uid: cred.uid, offset: () => off, sdk };
  })().catch((e) => { conn = undefined; throw e; });
  return conn;
}

const path = (code: string, ...rest: string[]) => ["poker", code, ...rest].join("/");
const pack = (v: unknown) => ({ v: JSON.stringify(v) });
const unpack = <T,>(snap: { val(): unknown }): T | null => {
  const v = snap.val() as { v?: string } | null;
  return v?.v ? (JSON.parse(v.v) as T) : null;
};

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

/** Creates a room with a fresh code and joins it as host. */
export async function createRoom(c: Conn, name: string, stack: number): Promise<string> {
  const { sdk, db, uid } = c;
  for (let tries = 0; tries < 8; tries++) {
    const code = newCode();
    const meta: Meta = { host: uid, status: "lobby", stack, bots: 0, createdAt: Date.now() + c.offset() };
    const res = await sdk.runTransaction(sdk.ref(db, path(code, "meta")), (cur) => (cur ? undefined : meta), { applyLocally: false });
    if (res.committed) {
      await joinRoom(c, code, name);
      return code;
    }
  }
  throw new Error("Could not find a free room code. Try again.");
}

export type JoinError = "missing" | "started" | "full";

/** Adds this player to a room's lobby (or rejoins one they are already in). */
export async function joinRoom(c: Conn, code: string, name: string): Promise<JoinError | null> {
  const { sdk, db, uid } = c;
  const [metaSnap, playersSnap] = await Promise.all([sdk.get(sdk.ref(db, path(code, "meta"))), sdk.get(sdk.ref(db, path(code, "players")))]);
  const meta = metaSnap.val() as Meta | null;
  if (!meta) return "missing";
  const players = (playersSnap.val() ?? {}) as Record<string, Player>;
  const already = !!players[uid];
  if (!already && meta.status !== "lobby") return "started";
  if (!already && Object.keys(players).length + meta.bots >= MAX_SEATS) return "full";
  const me = sdk.ref(db, path(code, "players", uid));
  await sdk.update(me, { name, joinedAt: players[uid]?.joinedAt ?? Date.now() + c.offset(), online: true });
  await sdk.onDisconnect(sdk.child(me, "online")).set(false);
  return null;
}

export async function leaveRoom(c: Conn, code: string) {
  const { sdk, db, uid } = c;
  await sdk.onDisconnect(sdk.ref(db, path(code, "players", uid, "online"))).cancel();
  await sdk.remove(sdk.ref(db, path(code, "players", uid)));
}

export const updateMeta = (c: Conn, code: string, patch: Partial<Meta>) => c.sdk.update(c.sdk.ref(c.db, path(code, "meta")), patch);
export const removePlayer = (c: Conn, code: string, uid: string) => c.sdk.remove(c.sdk.ref(c.db, path(code, "players", uid)));

/** Listens to everything a player needs. Returns an unsubscribe function. */
export function watchRoom(c: Conn, code: string, on: {
  meta: (m: Meta | null) => void; players: (p: Record<string, Player>) => void; state: (s: PublicState | null) => void; hole: (h: Hole | null) => void;
}) {
  const { sdk, db, uid } = c;
  const offs = [
    sdk.onValue(sdk.ref(db, path(code, "meta")), (s) => on.meta(s.val() as Meta | null)),
    sdk.onValue(sdk.ref(db, path(code, "players")), (s) => on.players((s.val() ?? {}) as Record<string, Player>)),
    sdk.onValue(sdk.ref(db, path(code, "public")), (s) => on.state(unpack<PublicState>(s))),
    sdk.onValue(sdk.ref(db, path(code, "private", uid)), (s) => on.hole(unpack<Hole>(s))),
  ];
  return () => offs.forEach((off) => off());
}

export const sendIntent = (c: Conn, code: string, intent: Intent) => c.sdk.set(c.sdk.ref(c.db, path(code, "intents", c.uid)), intent);

/* Host-only writes and reads. */
export const writePublic = (c: Conn, code: string, s: PublicState) => c.sdk.set(c.sdk.ref(c.db, path(code, "public")), pack(s));
export const writeHole = (c: Conn, code: string, uid: string, h: Hole) => c.sdk.set(c.sdk.ref(c.db, path(code, "private", uid)), pack(h));
export const writeSecret = (c: Conn, code: string, s: unknown) => c.sdk.set(c.sdk.ref(c.db, path(code, "secret")), pack(s));
export const readSecret = async <T,>(c: Conn, code: string) => unpack<T>(await c.sdk.get(c.sdk.ref(c.db, path(code, "secret"))));
export const clearIntent = (c: Conn, code: string, uid: string) => c.sdk.remove(c.sdk.ref(c.db, path(code, "intents", uid)));
export function watchIntents(c: Conn, code: string, on: (uid: string, i: Intent) => void) {
  return c.sdk.onValue(c.sdk.ref(c.db, path(code, "intents")), (s) => {
    s.forEach((child) => { on(child.key!, child.val() as Intent); });
  });
}
export const clearGame = (c: Conn, code: string) =>
  c.sdk.update(c.sdk.ref(c.db, path(code)), { public: null, private: null, secret: null, intents: null, "meta/status": "lobby" });
