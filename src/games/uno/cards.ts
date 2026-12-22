/**
 * UNO cards. A card is a number: deck * 108 + its place in a sorted deck. Places 0-99 are the four
 * colours (25 each: one 0, two of 1-9, Skip, Reverse and +2), 100-103 are Wilds and 104-107 are +4s.
 */
export type Card = number;
export const SUITS = ["red", "yellow", "green", "blue"] as const;
export type Suit = (typeof SUITS)[number];
export const SUIT_NAMES: Record<Suit, string> = { red: "Red", yellow: "Yellow", green: "Green", blue: "Blue" };
export type Face = number | "skip" | "reverse" | "+2" | "wild" | "+4";

export const DECK = 108;

/** The card's colour, or null for Wild and +4. */
export function suitOf(card: Card): Suit | null {
  const k = card % DECK;
  return k < 100 ? SUITS[Math.floor(k / 25)] : null;
}
export function faceOf(card: Card): Face {
  const k = card % DECK;
  if (k >= 100) return k < 104 ? "wild" : "+4";
  const j = k % 25;
  return j === 0 ? 0 : j <= 18 ? ((j - 1) % 9) + 1 : j <= 20 ? "skip" : j <= 22 ? "reverse" : "+2";
}
export const isWild = (card: Card) => suitOf(card) === null;
export const isNumber = (card: Card) => typeof faceOf(card) === "number";
/** How many cards it makes the next player draw. */
export const drawsOf = (card: Card) => (faceOf(card) === "+2" ? 2 : faceOf(card) === "+4" ? 4 : 0);

const FACE_NAMES = { skip: "Skip", reverse: "Reverse", "+2": "+2", wild: "Wild", "+4": "Wild +4" } as const;
export function cardName(card: Card): string {
  const f = faceOf(card), s = suitOf(card);
  const name = typeof f === "number" ? String(f) : FACE_NAMES[f];
  return s ? `${SUIT_NAMES[s]} ${name}` : name;
}

export const decksFor = (players: number) => (players <= 4 ? 1 : players <= 7 ? 2 : 3);
export const newDeck = (decks: number): Card[] => Array.from({ length: decks * DECK }, (_, i) => i);

const faceValue = (card: Card) => { const f = faceOf(card); return typeof f === "number" ? f : { skip: 10, reverse: 11, "+2": 12, wild: 13, "+4": 14 }[f]; };
const rank = (card: Card) => { const s = suitOf(card); return (s ? SUITS.indexOf(s) : SUITS.length) * 20 + faceValue(card); };
/** A hand grouped by colour, low to high, with Wilds at the end. */
export const sortHand = (hand: Card[]) => [...hand].sort((a, b) => rank(a) - rank(b) || a - b);
