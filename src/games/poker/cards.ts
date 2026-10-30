/**
 * Cards and hand ranking for Texas Hold'em. Pure functions, no React.
 * A card is a number 0..51: rank = (card >> 2) + 2 (2..14, 14 = ace), suit = card & 3.
 */
export type Card = number;
export type Suit = 0 | 1 | 2 | 3;

export const SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
export const rankOf = (c: Card) => (c >> 2) + 2;
export const suitOf = (c: Card) => (c & 3) as Suit;
export const makeCard = (rank: number, suit: number): Card => ((rank - 2) << 2) | suit;
export const isRed = (c: Card) => suitOf(c) === 1 || suitOf(c) === 2;

const LABEL: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };
export const rankLabel = (r: number) => LABEL[r] ?? String(r);
const NAME: Record<number, [string, string]> = {
  2: ["Two", "Twos"], 3: ["Three", "Threes"], 4: ["Four", "Fours"], 5: ["Five", "Fives"], 6: ["Six", "Sixes"],
  7: ["Seven", "Sevens"], 8: ["Eight", "Eights"], 9: ["Nine", "Nines"], 10: ["Ten", "Tens"], 11: ["Jack", "Jacks"],
  12: ["Queen", "Queens"], 13: ["King", "Kings"], 14: ["Ace", "Aces"],
};
export const cardName = (c: Card) => `${NAME[rankOf(c)][0]} of ${SUITS[suitOf(c)]}`;

export const fullDeck = (): Card[] => Array.from({ length: 52 }, (_, i) => i);

export const CATEGORIES = [
  "High card", "Pair", "Two pair", "Three of a kind", "Straight", "Flush", "Full house", "Four of a kind", "Straight flush",
] as const;

export interface HandValue {
  /** Higher is better; equal scores tie. */
  score: number;
  /** Index into CATEGORIES. */
  category: number;
  /** The five cards that make the hand. */
  best: Card[];
  /** e.g. "Two pair, Kings and Fives". */
  name: string;
}

const scoreOf = (category: number, kickers: number[]) => {
  let s = category;
  for (let i = 0; i < 5; i++) s = s * 15 + (kickers[i] ?? 0);
  return s;
};

/** Highest straight in a by-rank table (index 2..14), or null. Handles the A-2-3-4-5 wheel. */
function findStraight(byRank: Card[][]): { top: number; cards: Card[] } | null {
  for (let top = 14; top >= 5; top--) {
    const cards: Card[] = [];
    for (let r = top; r > top - 5; r--) {
      const bucket = byRank[r === 1 ? 14 : r];
      if (!bucket.length) break;
      cards.push(bucket[0]);
    }
    if (cards.length === 5) return { top, cards };
  }
  return null;
}

/** Best five-card hand from 5 to 7 cards. */
export function evaluate(cards: readonly Card[]): HandValue {
  if (cards.length < 5) throw new Error("Need at least five cards");
  const byRank: Card[][] = Array.from({ length: 15 }, () => []);
  const bySuit: Card[][] = [[], [], [], []];
  for (const c of cards) { byRank[rankOf(c)].push(c); bySuit[suitOf(c)].push(c); }
  const desc = (a: Card, b: Card) => rankOf(b) - rankOf(a);

  const flushCards = bySuit.find((s) => s.length >= 5);
  if (flushCards) {
    const fr: Card[][] = Array.from({ length: 15 }, () => []);
    for (const c of flushCards) fr[rankOf(c)].push(c);
    const sf = findStraight(fr);
    if (sf) {
      const name = sf.top === 14 ? "Royal flush" : `Straight flush, ${NAME[sf.top][0]} high`;
      return { score: scoreOf(8, [sf.top]), category: 8, best: sf.cards, name };
    }
  }

  // Ranks grouped by how many of each, biggest groups first, then by rank.
  const groups: { r: number; n: number }[] = [];
  for (let r = 14; r >= 2; r--) if (byRank[r].length) groups.push({ r, n: byRank[r].length });
  groups.sort((a, b) => b.n - a.n || b.r - a.r);
  const rest = (exclude: number[], count: number) =>
    groups.filter((g) => !exclude.includes(g.r)).slice(0, count).map((g) => g.r);
  const cardsOf = (ranks: number[], counts: number[]) => ranks.flatMap((r, i) => byRank[r].slice(0, counts[i]));

  const [g0, g1] = groups;
  if (g0.n === 4) {
    const [k] = rest([g0.r], 1);
    return { score: scoreOf(7, [g0.r, k]), category: 7, best: cardsOf([g0.r, k], [4, 1]), name: `Four ${NAME[g0.r][1]}` };
  }
  if (g0.n === 3 && g1 && g1.n >= 2) {
    return { score: scoreOf(6, [g0.r, g1.r]), category: 6, best: cardsOf([g0.r, g1.r], [3, 2]), name: `Full house, ${NAME[g0.r][1]} over ${NAME[g1.r][1]}` };
  }
  if (flushCards) {
    const best = [...flushCards].sort(desc).slice(0, 5);
    return { score: scoreOf(5, best.map(rankOf)), category: 5, best, name: `Flush, ${NAME[rankOf(best[0])][0]} high` };
  }
  const st = findStraight(byRank);
  if (st) return { score: scoreOf(4, [st.top]), category: 4, best: st.cards, name: `Straight, ${NAME[st.top][0]} high` };
  if (g0.n === 3) {
    const ks = rest([g0.r], 2);
    return { score: scoreOf(3, [g0.r, ...ks]), category: 3, best: cardsOf([g0.r, ...ks], [3, 1, 1]), name: `Three ${NAME[g0.r][1]}` };
  }
  if (g0.n === 2 && g1 && g1.n === 2) {
    const [k] = rest([g0.r, g1.r], 1);
    return { score: scoreOf(2, [g0.r, g1.r, k]), category: 2, best: cardsOf([g0.r, g1.r, k], [2, 2, 1]), name: `Two pair, ${NAME[g0.r][1]} and ${NAME[g1.r][1]}` };
  }
  if (g0.n === 2) {
    const ks = rest([g0.r], 3);
    return { score: scoreOf(1, [g0.r, ...ks]), category: 1, best: cardsOf([g0.r, ...ks], [2, 1, 1, 1]), name: `Pair of ${NAME[g0.r][1]}` };
  }
  const best = [...cards].sort(desc).slice(0, 5);
  return { score: scoreOf(0, best.map(rankOf)), category: 0, best, name: `${NAME[rankOf(best[0])][0]} high` };
}

/** What a player's hole cards make so far (with or without a board), for the "You have" hint. */
export function describe(hole: readonly Card[], board: readonly Card[]): string {
  if (board.length >= 3) return evaluate([...hole, ...board]).name;
  const [a, b] = hole.map(rankOf);
  if (a === b) return `Pair of ${NAME[a][1]}`;
  return `${NAME[Math.max(a, b)][0]} high`;
}
