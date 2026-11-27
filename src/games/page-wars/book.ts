/**
 * "The Official Handbook of Page Wars": every page of the in-game book, as data. About sixty
 * pages are written by hand; the rest cycle through tips, character diary entries, odds facts,
 * teacher remarks and Kinplay game blurbs so no page is ever blank. Keep text short: a page is
 * read at a glance after a flip.
 */
import { games } from "../../data/games";
import { CREW } from "./crew";
import { PAGES } from "./engine";

export type Template = "title" | "text" | "character" | "tip" | "diagram" | "doodle" | "platform-game" | "stats";
export interface BookPage {
  number: number;
  chapter: string;
  template: Template;
  title?: string;
  body?: string;
  data?: { digit?: number; gameId?: string; diagram?: "stages" | "digits" | "odds"; margin?: string };
}

const live = games.filter((g) => g.status === "live" && g.id !== "page-wars");

const HOW_TO: [string, string][] = [
  ["Two sides", "One of you is Odd, the other is Even. Odd owns 1, 3, 5, 7 and 9. Even owns 0, 2, 4, 6 and 8."],
  ["One character per digit", "Every digit you own is a character on your sheet. Five each. Draw them, arm them, protect them."],
  ["Flip the book", "On your turn, flip this book open anywhere. The page that's circled is the one that counts."],
  ["Read the last digit", "Only the last digit of the page number matters. Page 147 means 7. Page 80 means 0."],
  ["Your digit?", "That character gets its next part. Head, then face, then body, then hands, then legs."],
  ["Their digit?", "Bad luck. Your turn is wasted and nothing happens. Pass the book."],
  ["The gun", "After the legs comes a doodle gun. Now the character is armed."],
  ["Shooting", "Every time an armed character's digit comes up, it fires. You pick one of their characters to take down."],
  ["Dead is dead", "A taken-down character is scribbled out for good. Its digit is a wasted turn from now on."],
  ["Winning", "Take down all of their characters before they take down yours. Then shout. Quietly. You're in class."],
];

const TIPS = [
  "Shoot the armed ones first. A character with a gun can hit back every time its digit comes up.",
  "Next, aim at whoever is closest to a gun: legs drawn means one lucky flip from danger.",
  "Every digit is exactly a 1 in 10 chance. No digit is lucky, whatever Panchu says.",
  "Half of all flips are wasted turns. Patience wins more than speed.",
  "Your first armed character is your most valuable one. Hope they don't notice it.",
  "A half-drawn character can still be shot. Don't feel safe just because they're only a head.",
  "Ten flips each means about five of your digits come up. Not much! Every hit counts.",
  "With the bonus-turn rule on, a lucky streak can end a game fast. Watch out.",
  "In a quick game, 6, 7, 8 and 9 do nothing for anyone. Three characters each, and it's over fast.",
  "Losing a character early isn't the end. One armed character can still win the whole war.",
  "Count their armed characters before you pick a target. Always.",
  "The book doesn't care about left or right pages. The circle decides, and it's fair.",
  "Spread your luck: you can't choose which character grows, so cheer for all of them.",
  "Against the computer on Normal, expect it to shoot your most dangerous character.",
  "Keep the book flat on the desk. Teachers notice a book held up to your face.",
];

const ODDS = [
  "Each flip: 50% your digit, 50% theirs.",
  "Chance a given digit comes up on one flip: 10%.",
  "Average flips for one character to get a gun: 60 (it needs its digit 6 times).",
  "Average flips before your first digit comes up: just 2.",
  "Chance of three wasted turns in a row: 12.5%.",
  "Chance the same digit comes up twice in a row: 10%.",
  "With 5 characters each, a full game usually takes 90 to 145 flips (about 115 on average).",
  "Chance of ten wasted turns in a row: about 0.1%. Blame the book anyway.",
  "In a quick game, 40% of flips are wasted for everyone.",
  "Each of the 10 digits has 23 or 24 pages in this book, but the circle picks digits evenly.",
];

const REMARKS = [
  "Teacher's remark: \"Who is drawing in the back of the book again?\"",
  "Teacher's remark: \"Neat handwriting. Shame about the war.\"",
  "Teacher's remark: \"See me after class. Bring your characters.\"",
  "Teacher's remark: \"Very good. 10/10. Now do your homework.\"",
  "Teacher's remark: \"Whose pencil is this? It has 4 kills written on it.\"",
  "Note passed from the last bench: \"Your 7 is armed. Flip faster.\"",
  "Note passed from the last bench: \"Recess? Rematch.\"",
  "Note in the margin: \"Do not open in class.\" (It was opened in class.)",
  "Note in the margin: \"Monitor is watching. Act like you're reading.\"",
  "Note in the margin: \"If found, return to the last bench.\"",
];

const DIARY = [
  (n: string) => `Dear diary, today I got my head drawn. Big day. - ${n}`,
  (n: string) => `Dear diary, still no legs. Standing is hard. - ${n}`,
  (n: string) => `Dear diary, I have a gun now. Nobody look at me. - ${n}`,
  (n: string) => `Dear diary, my digit came up four times in a row. I am unstoppable. - ${n}`,
  (n: string) => `Dear diary, got scribbled out. Watching from the margin now. - ${n}`,
];

const DOODLES = ["A rocket drawn in the margin", "Somebody's attempt at a cricket bat", "A sun with sunglasses", "A very angry cloud", "Tic-tac-toe, unfinished", "A boat that will not float", "Stars. So many stars.", "A cat. Probably a cat."];

/** The whole book, pages 1 to PAGES. */
export function buildBook(): BookPage[] {
  const pages: BookPage[] = [];
  const add = (p: Omit<BookPage, "number">) => pages.push({ ...p, number: pages.length + 1 });

  add({ chapter: "Title", template: "title", title: "The Official Handbook of Page Wars", body: "As played on the last bench, now on Kinplay." });
  add({ chapter: "Dedication", template: "text", title: "For you", body: "To everyone who got caught playing this in the last bench. And to the teachers who pretended not to see." });
  add({ chapter: "Contents", template: "text", title: "Contents", body: "How to Play: 5. Meet the Characters: 15. Strategy Tips: 25. House Rules: 40. The Odds Corner: 46. Kinplay Games: 56. Hall of Fame: 76. Notes and Doodles: 80. Index: 237." });
  add({ chapter: "Contents", template: "doodle", title: "Name: ____________", body: "Class: ____   Roll no: ____", data: { margin: "Property of the last bench" } });

  // How to Play (5-14), with a diagram among the text.
  HOW_TO.forEach(([title, body], i) => add({ chapter: "How to Play", template: i === 4 ? "diagram" : i === 0 ? "diagram" : "text", title, body, data: i === 4 ? { diagram: "stages" } : i === 0 ? { diagram: "digits" } : undefined }));

  // Meet the Characters (15-24).
  CREW.forEach((c, d) => add({ chapter: "Meet the Characters", template: "character", title: `${d}. ${c.name}`, body: c.bio, data: { digit: d } }));

  // Strategy Tips (25-39).
  TIPS.forEach((t, i) => add({ chapter: "Strategy Tips", template: "tip", title: `Tip #${i + 1}`, body: t }));

  // House Rules (40-45).
  add({ chapter: "House Rules", template: "text", title: "House rules", body: "Every bench has its own rules. These two are the classics. Both are off unless you switch them on before you play." });
  add({ chapter: "House Rules", template: "text", title: "Quick game", body: "Three characters each. Odd uses 1, 3 and 5. Even uses 0, 2 and 4. Any other digit is a wasted turn for everyone." });
  add({ chapter: "House Rules", template: "tip", title: "Quick game tip", body: "With fewer characters the first armed one decides almost everything. Hope it's yours." });
  add({ chapter: "House Rules", template: "text", title: "Bonus turn", body: "Land on one of your own digits and you flip again. Lucky streaks get very lucky." });
  add({ chapter: "House Rules", template: "tip", title: "Bonus turn tip", body: "Shots count as your digit too, so an armed character on a streak can clear a whole sheet." });
  add({ chapter: "House Rules", template: "text", title: "Rules that never change", body: "Dead is dead. Unlimited shots. The shooter picks the target. Take down all of theirs to win." });

  // The Odds Corner (46-55).
  ODDS.forEach((o, i) => add({ chapter: "The Odds Corner", template: i === 0 ? "diagram" : "tip", title: i === 0 ? "Odd or even?" : `Odds fact #${i}`, body: o, data: i === 0 ? { diagram: "odds" } : undefined }));

  // Kinplay games (56-75).
  add({ chapter: "Kinplay Games", template: "text", title: "More games on Kinplay", body: "Page Wars lives on Kinplay, with other games for cousins and friends. Here they are, one per page." });
  live.forEach((g) => add({ chapter: "Kinplay Games", template: "platform-game", title: g.title, body: g.description, data: { gameId: g.id } }));
  while (pages.length < 75) add({ chapter: "Kinplay Games", template: "text", title: "Play online", body: "Most Kinplay games can be played online: make a room, share the four-letter code, and everyone joins on their own phone." });

  // Hall of Fame (76-79).
  add({ chapter: "Hall of Fame", template: "stats", title: "Hall of Fame", body: "Games played on this device." });
  add({ chapter: "Hall of Fame", template: "text", title: "Legends of the last bench", body: "Write your name here when you win ten in a row. Nobody has. Yet." });
  add({ chapter: "Hall of Fame", template: "doodle", title: "Scoreboard", body: "Odd ||||  Even |||", data: { margin: "Recount!" } });
  add({ chapter: "Hall of Fame", template: "text", title: "Fastest win", body: "The fastest possible win takes 21 flips (11 with the bonus-turn rule): six to arm one character, five shots, and the other side wasting every turn in between. Good luck." });

  // Notes, diaries, tips and doodles until the index (80-236).
  let k = 0;
  while (pages.length < PAGES - 4) {
    const kind = k % 6;
    const d = (k * 7) % 10;
    if (kind === 0) add({ chapter: "Notes", template: "doodle", title: DOODLES[k % DOODLES.length], body: REMARKS[k % REMARKS.length] });
    else if (kind === 1) add({ chapter: "Diaries", template: "character", title: `${CREW[d].name}'s diary`, body: DIARY[(k >> 1) % DIARY.length](CREW[d].name), data: { digit: d } });
    else if (kind === 2) add({ chapter: "Strategy Tips", template: "tip", title: `Tip #${TIPS.length + Math.floor(k / 6) + 1}`, body: TIPS[(k * 5) % TIPS.length] });
    else if (kind === 3) add({ chapter: "The Odds Corner", template: "tip", title: "Odds fact", body: ODDS[(k * 3) % ODDS.length] });
    else if (kind === 4) { const g = live[k % live.length]; add({ chapter: "Kinplay Games", template: "platform-game", title: g.title, body: g.description, data: { gameId: g.id } }); }
    else add({ chapter: "Notes", template: "text", title: "Margin note", body: REMARKS[(k * 3 + 1) % REMARKS.length] });
    k++;
  }

  add({ chapter: "Index", template: "text", title: "Index", body: "Armed: 11. Bonus turn: 43. Characters: 15. Dead is dead: 13. Digits: 5. Gun: 11. Odds: 46. Quick game: 41. Shooting: 12. Winning: 14." });
  add({ chapter: "Index", template: "text", title: "Index (continued)", body: "Kinplay games: 56. Hall of Fame: 76. Diaries: everywhere. Teachers' remarks: also everywhere." });
  add({ chapter: "Back cover", template: "text", title: "About this book", body: "The game everyone played on the last bench, written down at last. Flip, read the last digit, draw, arm, fire. On Kinplay." });
  add({ chapter: "The End", template: "doodle", title: "The End?", body: "Not yet. Flip again.", data: { margin: "Rematch after recess" } });
  return pages;
}

export const BOOK = buildBook();
