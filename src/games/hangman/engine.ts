import type { Level } from "../../lib/levels";
import { CATEGORIES, WORDS, type Category } from "./words";

/** Hangman rules. Pure functions, no React. See docs/games/hangman.md. */
export const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
/** Wrong letters that end the game. The last one draws the right leg. */
export const ALLOWED: Record<Level, number> = { Easy: 5, Medium: 10, Hard: 10 };
export const RANDOM = "Random";
export type Choice = Category | typeof RANDOM;

export interface Round {
  word: string;
  category: Category;
  level: Level;
  /** Letters used so far, in order, including the one a hint revealed. */
  used: string[];
  hinted: boolean;
  phase: "play" | "won" | "lost";
}

/** The word's A to Z letters in capitals, without spaces and hyphens. */
export const lettersOf = (word: string) => [...word.toUpperCase()].filter((c) => c >= "A" && c <= "Z");

export function levelOf(word: string): Level {
  const n = lettersOf(word).length;
  return n <= 5 ? "Easy" : n <= 8 ? "Medium" : "Hard";
}

export const wordsFor = (category: Category, level: Level): string[] => WORDS[category].filter((w) => levelOf(w) === level);

/** Words already used, oldest first, for each category and level. */
export type UsedWords = Record<string, string[]>;

/** Picks a word that has not been used in its category and level; once all have been, that list starts over. */
export function drawWord(choice: Choice, level: Level, usedWords: UsedWords, rng: () => number) {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rng() * a.length)];
  const category = choice === RANDOM ? pick(CATEGORIES) : choice;
  const key = `${category}:${level}`;
  const pool = wordsFor(category, level);
  let used = (Array.isArray(usedWords[key]) ? usedWords[key] : []).filter((w) => pool.includes(w));
  if (used.length >= pool.length) used = used.slice(-1); // never the same word twice in a row
  const word = pick(pool.filter((w) => !used.includes(w)));
  return { word, category, usedWords: { ...usedWords, [key]: [...used, word] } };
}

export const newRound = (word: string, category: Category): Round =>
  ({ word, category, level: levelOf(word), used: [], hinted: false, phase: "play" });

export const wrongLetters = (r: Round) => r.used.filter((l) => !lettersOf(r.word).includes(l));
export const wrongLeft = (r: Round) => ALLOWED[r.level] - wrongLetters(r).length;
export const hiddenLetters = (r: Round) => [...new Set(lettersOf(r.word))].filter((l) => !r.used.includes(l));

function addLetter(r: Round, letter: string): Round {
  const next = { ...r, used: [...r.used, letter] };
  return { ...next, phase: hiddenLetters(next).length === 0 ? "won" : wrongLeft(next) <= 0 ? "lost" : "play" };
}

/** Guesses a letter. Returns the same round if the letter can't be chosen. */
export const guess = (r: Round, letter: string): Round =>
  r.phase !== "play" || !LETTERS.includes(letter) || r.used.includes(letter) ? r : addLetter(r, letter);

/** Reveals one hidden letter everywhere it occurs. Once per word. */
export function hint(r: Round, rng: () => number): Round {
  if (r.phase !== "play" || r.hinted) return r;
  const hidden = hiddenLetters(r);
  return addLetter({ ...r, hinted: true }, hidden[Math.floor(rng() * hidden.length)]);
}

/** Points a win gives with the wrong letters and hint used so far. */
export const winPoints = (r: Round) => Math.max(10, 100 - 10 * wrongLetters(r).length - (r.hinted ? 20 : 0));
export const scoreOf = (r: Round) => (r.phase === "won" ? winPoints(r) : 0);
