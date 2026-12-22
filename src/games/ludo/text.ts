/** Move history and status lines, shared by every mode. Pure: names come in as arguments. */
import { YARD, type MoveEvent, type RollKind } from "./engine";

export type LogEntry =
  | { kind: "roll"; seat: number; face: number; result: RollKind; again: boolean; auto?: boolean }
  | { kind: "move"; seat: number; face: number; out: boolean; victims: number[]; home: boolean; place: number | null; again: boolean; auto?: boolean }
  | { kind: "left"; seat: number };

export const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

export function moveEntry(ev: MoveEvent, place: number | null, auto?: boolean): LogEntry {
  return { kind: "move", seat: ev.player, face: ev.face, out: ev.from === YARD, victims: ev.captured.map((c) => c.player), home: ev.home, place, again: ev.again, auto };
}

const join = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** One line of the move history, e.g. "Asha captured Zed's token". */
export function logText(e: LogEntry, names: string[]): string {
  const who = names[e.seat];
  if (e.kind === "left") return `${who} was away too long and left the game.`;
  const late = e.auto ? " (time up)" : "";
  if (e.kind === "roll") {
    if (e.result === "three-sixes") return `${who} rolled a third 6 in a row. Turn over.${late}`;
    if (e.result === "no-move") return e.again ? `${who} rolled a 6 but nothing can move. Roll again.${late}` : `${who} rolled a ${e.face}. No move.${late}`;
    return `${who} rolled a ${e.face}.${late}`;
  }
  const parts: string[] = [];
  if (e.victims.length) parts.push(`${who} captured ${join(e.victims.map((v) => `${names[v]}'s token`))}!`);
  else if (e.home) parts.push(`${who} got a token home!`);
  else if (e.out) parts.push(`${who} brought a token out.`);
  else parts.push(`${who} moved ${e.face}.`);
  if (e.place !== null) parts.push(`${who} finished ${ordinal(e.place)}!`);
  else if (e.again) parts.push("Roll again.");
  return parts.join(" ") + late;
}
