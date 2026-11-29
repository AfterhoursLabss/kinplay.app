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
  ["Flip the book", "On your turn, flip this book open anywhere. Even reads the left page, Odd reads the right one. Your page gets the circle."],
  ["Read the last digit", "Only the last digit of your page matters. Page 146 means 6 for Even. Page 147 means 7 for Odd."],
  ["Your character", "That digit's character gets its next part. Head, then face, then body, then hands, then legs."],
  ["Wasted turns", "Land on a character that's been taken down and your turn is wasted. In a quick game, Even's 6 and 8 and Odd's 7 and 9 are wasted too."],
  ["The gun", "After the legs comes a doodle gun. Now load it: each time its digit comes up, one bullet goes in. Three bullets fill it."],
  ["Shooting", "With all 3 bullets in, every time its digit comes up it fires one. You pick one of theirs to take down. Out of bullets? Load all 3 again."],
  ["Dead is dead", "A taken-down character is scribbled out for good. Its digit is a wasted turn from now on."],
  ["Winning", "Take down all of their characters before they take down yours. Then shout. Quietly. You're in class."],
];

const TIPS = [
  "Shoot the loaded guns first. A character with bullets in its gun can hit back the next time its digit comes up.",
  "Next, aim at whoever is closest to a gun: legs drawn means one lucky flip from danger.",
  "Each of your five digits is exactly a 1 in 5 chance. No digit is lucky, whatever Panchu says.",
  "Every flip draws something for someone. The real race is who gets the first gun.",
  "Your first armed character is your most valuable one. Hope they don't notice it.",
  "A half-drawn character can still be shot. Don't feel safe just because they're only a head.",
  "A character needs its digit six times before it can shoot. Cheer for all five of yours.",
  "With the bonus-turn rule on, every takedown earns another flip, so one armed character can sweep a sheet.",
  "In a quick game, Even's 6 and 8 and Odd's 7 and 9 are wasted turns. Three characters each, and it's over fast.",
  "Losing a character early isn't the end. One armed character can still win the whole war.",
  "Count their bullets before you pick a target. Always.",
  "Even always reads the left page and Odd the right. The circle shows whose page counted.",
  "Spread your luck: you can't choose which character grows, so cheer for all of them.",
  "Against the computer on Normal, expect it to shoot your most dangerous character.",
  "Keep the book flat on the desk. Teachers notice a book held up to your face.",
];

const ODDS = [
  "Each flip picks one of your five digits, 1 in 5 each.",
  "Chance one particular character of yours is picked on your flip: 20%.",
  "Average flips of yours for one character to get its gun: 30 (it needs its digit six times). Loading all 3 bullets takes about 15 more.",
  "Every flip draws something, unless that character is already down.",
  "Chance the same character is picked on two of your flips in a row: 20%.",
  "A full game usually takes 80 to 105 flips (about 90 on average).",
  "In a quick game, 40% of your flips are wasted: two of your five digits aren't used.",
  "Left pages are always even and right pages always odd, in every book in the world.",
  "Each of your digits has the same chance, even if it appears on a few more pages.",
  "Once a character is down, its digit wastes 1 in 5 of your flips.",
]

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
  add({ chapter: "House Rules", template: "text", title: "Quick game", body: "Three characters each. Odd uses 1, 3 and 5. Even uses 0, 2 and 4. Even's 6 and 8 and Odd's 7 and 9 become wasted turns." });
  add({ chapter: "House Rules", template: "tip", title: "Quick game tip", body: "With fewer characters the first armed one decides almost everything. Hope it's yours." });
  add({ chapter: "House Rules", template: "text", title: "Bonus turn", body: "Take down one of their characters and you flip again straight away." });
  add({ chapter: "House Rules", template: "tip", title: "Bonus turn tip", body: "An armed character on a lucky streak can clear a whole sheet before the other side gets the book back." });
  add({ chapter: "House Rules", template: "text", title: "Rules that never change", body: "Dead is dead. Unlimited shots. The shooter picks the target. Take down all of theirs to win." });

  // The Odds Corner (46-55).
  ODDS.forEach((o, i) => add({ chapter: "The Odds Corner", template: i === 0 ? "diagram" : "tip", title: i === 0 ? "Whose page?" : `Odds fact #${i}`, body: o, data: i === 0 ? { diagram: "odds" } : undefined }));

  // Kinplay games (56-75).
  add({ chapter: "Kinplay Games", template: "text", title: "More games on Kinplay", body: "Page Wars lives on Kinplay, with other games for cousins and friends. Here they are, one per page." });
  live.forEach((g) => add({ chapter: "Kinplay Games", template: "platform-game", title: g.title, body: g.description, data: { gameId: g.id } }));
  while (pages.length < 75) add({ chapter: "Kinplay Games", template: "text", title: "Play online", body: "Most Kinplay games can be played online: make a room, share the four-letter code, and everyone joins on their own phone." });

  // Hall of Fame (76-79).
  add({ chapter: "Hall of Fame", template: "stats", title: "Hall of Fame", body: "Games played on this device." });
  add({ chapter: "Hall of Fame", template: "text", title: "Legends of the last bench", body: "Write your name here when you win ten in a row. Nobody has. Yet." });
  add({ chapter: "Hall of Fame", template: "doodle", title: "Scoreboard", body: "Odd ||||  Even |||", data: { margin: "Recount!" } });
  add({ chapter: "Hall of Fame", template: "text", title: "Fastest win", body: "The fastest possible win takes 33 flips (29 with the bonus-turn rule): six flips to arm one character, three to load, three shots, three more to reload and two last shots, all on the same digit. Good luck." });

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
  add({ chapter: "Back cover", template: "text", title: "About this book", body: "The game everyone played on the last bench, written down at last. Flip, read the last digit, draw, arm, load, fire. On Kinplay." });
  add({ chapter: "The End", template: "doodle", title: "The End?", body: "Not yet. Flip again.", data: { margin: "Rematch after recess" } });
  return pages;
}

export const BOOK = buildBook();
