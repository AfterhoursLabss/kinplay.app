import { cardName, SUIT_NAMES, isWild } from "./cards";
import type { GameEvent } from "./engine";

export const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
const cards = (n: number) => `${n} card${n === 1 ? "" : "s"}`;

/** One line about what just happened. `names` has the viewer as "You". */
export function eventText(e: GameEvent, names: string[]): string {
  const who = names[e.seat];
  switch (e.kind) {
    case "play": {
      const played = `${who} played ${cardName(e.card)}${isWild(e.card) ? ` and chose ${SUIT_NAMES[e.suit].toLowerCase()}` : ""}.`;
      const skipped = e.skipped === null ? "" : ` ${names[e.skipped]} miss${names[e.skipped] === "You" ? "" : "es"} a turn.`;
      return `${played}${e.place ? ` ${who} finished ${ordinal(e.place)}!` : ""}${skipped}`;
    }
    case "draw": return e.count === 0 ? `${who} had no cards left to draw.` : `${who} drew ${cards(e.count)}${e.penalty ? ` and miss${who === "You" ? "" : "es"} a turn` : ""}.`;
    case "keep": return `${who} drew a card and kept it.`;
    case "uno": return `${who} called UNO!`;
    case "caught": return `${names[e.by]} caught ${who === "You" ? "you" : who}, who forgot UNO: ${cards(e.count)} drawn.`;
    case "left": return `${who} left the game.`;
  }
}
