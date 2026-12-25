/**
 * A small bad-word filter for text other players will see (Scribble names, guesses and custom words).
 * It matches whole words, so "class" or "Scunthorpe" pass, plus a few unmistakable words anywhere.
 * It is a courtesy between friends, not moderation: add words here as they come up.
 */
const WHOLE = [
  // English
  "anal", "anus", "arse", "arsehole", "ass", "asses", "asshole", "bastard", "bitch", "bitches", "boob", "boobs", "bollocks", "bugger",
  "cock", "cocks", "crap", "cum", "cunt", "dick", "dicks", "dildo", "fag", "fags", "faggot", "fuk", "fck", "fcuk", "horny", "jerkoff", "jizz",
  "nigga", "nigger", "nude", "nudes", "orgasm", "penis", "piss", "pissed", "poop", "porn", "porno", "prick", "pussy", "rape", "rapist", "retard",
  "sex", "sexy", "shit", "shite", "slut", "sluts", "tit", "tits", "titties", "twat", "vagina", "wank", "wanker", "whore", "wtf", "stfu",
  // Hindi and Tamil, romanised
  "bakchod", "behenchod", "bhadwa", "bhenchod", "bhosdi", "bhosdike", "bhosadike", "chod", "chodu", "chut", "chutiya", "chutiye", "gaand", "gand", "gandu",
  "harami", "haramkhor", "haramzada", "jhant", "kamina", "kutiya", "lauda", "lavda", "lawda", "loda", "lund", "madarchod", "randi", "saala",
  "baadu", "koothi", "kudhi", "ommala", "otha", "oombu", "punda", "pundai", "thevdiya", "thevidiya",
];
const ANYWHERE = ["fuck", "motherf", "bullshit", "asshole", "bitch", "faggot", "chutiya", "bhenchod", "behenchod", "madarchod", "bhosdi", "thevdiya", "thevidiya"];

const LOOKALIKE: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
/** "fuuuck" and "fuck" are the same word: runs of a letter count once. */
const squash = (s: string) => s.replace(/(.)\1+/g, "$1");
const whole = new Set(WHOLE), wholeSquashed = new Set(WHOLE.map(squash));
const anywhere = ANYWHERE.map(squash);

export function hasBadWord(text: string): boolean {
  const plain = text.toLowerCase().replace(/[013457@$!]/g, (c) => LOOKALIKE[c]);
  const words = plain.split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  // A run of three or more is a stretched word ("shiiit").
  if (words.some((w) => whole.has(w) || (/(.)\1\1/.test(w) && wholeSquashed.has(squash(w))))) return true;
  // Spelled out with spaces or dots: "s h i t".
  const spelled = words.every((w) => w.length === 1) ? words.join("") : "";
  if (spelled && whole.has(spelled)) return true;
  const joined = squash(plain.replace(/[^\p{L}\p{M}]/gu, ""));
  return anywhere.some((w) => joined.includes(w));
}
