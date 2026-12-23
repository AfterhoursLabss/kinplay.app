/** Hangman rules and word lists. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/levels";
import { nextRandom } from "../../lib/prng";
import { ALLOWED, LETTERS, RANDOM, drawWord, guess, hiddenLetters, hint, levelOf, lettersOf, newRound, scoreOf, winPoints, wordsFor, wrongLeft, wrongLetters, type Round, type UsedWords } from "./engine";
import { CATEGORIES, WORDS } from "./words";

const seeded = (seed: number) => () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const play = (r: Round, letters: string) => [...letters].reduce(guess, r);

test("the word lists follow the spec", () => {
  assert.equal(CATEGORIES.length, 16);
  const seen = new Map<string, string>();
  for (const c of CATEGORIES) {
    for (const w of WORDS[c]) {
      assert.match(w, /^[A-Za-z]+([ -][A-Za-z]+)*$/, w);
      assert.ok(lettersOf(w).length >= 3, w);
      assert.ok(w.split(/[ -]/).every((part) => part.length <= 13), `${w} is too wide for a phone`);
      const k = lettersOf(w).join("");
      assert.ok(!seen.has(k), `${w} is in ${seen.get(k)} and ${c}`);
      seen.set(k, c);
    }
    for (const l of LEVELS) assert.ok(wordsFor(c, l).length >= 8, `${c} ${l} has ${wordsFor(c, l).length}`);
  }
});

test("levels go by letters, without spaces and hyphens", () => {
  assert.equal(levelOf("Cat"), "Easy");
  assert.equal(levelOf("Tiger"), "Easy");
  assert.equal(levelOf("Rabbit"), "Medium");
  assert.equal(levelOf("Toy Story"), "Medium");
  assert.equal(levelOf("Kho-kho"), "Medium");
  assert.equal(levelOf("Ice cream"), "Medium");
  assert.equal(levelOf("Crocodile"), "Hard");
});

test("a word does not repeat until its list is used up", () => {
  const rng = seeded(3);
  let used: UsedWords = {};
  const n = wordsFor("Birds", "Easy").length;
  let last = "";
  for (let lap = 0; lap < 5; lap++) {
    const drawn = new Set<string>();
    // After the first lap, the last word of the lap before is held back for one lap.
    for (let i = 0; i < (lap ? n - 1 : n); i++) {
      const d = drawWord("Birds", "Easy", used, rng);
      used = d.usedWords;
      assert.notEqual(d.word, last);
      last = d.word;
      drawn.add(d.word);
    }
    assert.equal(drawn.size, lap ? n - 1 : n);
  }
});

test("Random reaches every category, at the chosen level, and survives bad saved data", () => {
  const rng = seeded(5), seen = new Set<string>();
  let used = { "Birds:Hard": "nonsense" } as unknown as UsedWords;
  for (let i = 0; i < 600; i++) {
    const d = drawWord(RANDOM, "Hard", used, rng);
    used = d.usedWords;
    seen.add(d.category);
    assert.equal(levelOf(d.word), "Hard");
  }
  assert.equal(seen.size, 16);
});

test("a correct letter shows everywhere and costs nothing", () => {
  const r = guess(newRound("Banana", "Fruits and vegetables"), "A");
  assert.deepEqual(hiddenLetters(r), ["B", "N"]);
  assert.equal(wrongLeft(r), 10);
  assert.equal(play(r, "BN").phase, "won");
});

test("used letters and other keys are ignored", () => {
  const r = guess(newRound("Cat", "Animals"), "Z");
  assert.equal(guess(r, "Z"), r);
  assert.equal(guess(r, "1"), r);
  assert.equal(guess(r, "é"), r);
});

test("the last allowed wrong letter loses", () => {
  for (const [word, wrong] of [["Cat", "ZXWVU"], ["Rabbit", "ZXWVUOPQLM"], ["Crocodile", "ZXWVUTPQNM"]] as const) {
    const r = newRound(word, "Animals");
    assert.equal(ALLOWED[r.level], wrong.length);
    assert.equal(play(r, wrong.slice(0, -1)).phase, "play");
    const lost = play(r, wrong);
    assert.equal(lost.phase, "lost");
    assert.equal(scoreOf(lost), 0);
    assert.equal(guess(lost, "C"), lost);
  }
});

test("score: 10 off per wrong letter, 20 for the hint, never under 10 for a win", () => {
  const r = newRound("Rabbit", "Animals");
  assert.equal(scoreOf(play(r, "RABIT")), 100);
  assert.equal(scoreOf(play(r, "ZXRABIT")), 80);
  assert.equal(scoreOf(play(hint(r, () => 0), "RABIT")), 80);
  assert.equal(scoreOf(play(hint(play(r, "ZXWVUOPQL"), () => 0), "RABIT")), 10);
  assert.equal(winPoints(play(r, "Z")), 90);
});

test("one hint per word; it draws no part and can finish the word", () => {
  const r = hint(newRound("Banana", "Fruits and vegetables"), () => 0.5);
  assert.deepEqual(r.used, ["A"]);
  assert.equal(wrongLetters(r).length, 0);
  assert.equal(hint(r, () => 0), r);
  assert.equal(hint(play(newRound("Cat", "Animals"), "CA"), () => 0).phase, "won");
});

test("random play always ends in a win or a loss", () => {
  const rng = seeded(11);
  let used: UsedWords = {}, wins = 0;
  for (let i = 0; i < 1500; i++) {
    const d = drawWord(RANDOM, LEVELS[i % 3], used, rng);
    used = d.usedWords;
    let r = newRound(d.word, d.category);
    for (const l of [...LETTERS].sort(() => rng() - 0.5)) { if (rng() < 0.05) r = hint(r, rng); r = guess(r, l); }
    assert.notEqual(r.phase, "play");
    if (r.phase === "won") { wins++; assert.ok(scoreOf(r) >= 10); } else assert.equal(wrongLeft(r), 0);
  }
  assert.ok(wins > 0);
});
