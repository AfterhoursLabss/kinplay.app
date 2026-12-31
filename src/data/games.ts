export type Category = "Party" | "Strategy" | "Trivia" | "Casual" | "Multiplayer";
export type Accent = "lavender" | "pink" | "mint" | "sun" | "peach";
export type ArtKind =
  | "scribble" | "words" | "trivia" | "castle" | "bluff" | "tiles"
  | "fingers" | "trade" | "quiz" | "bomb" | "colors" | "picnic" | "imposter"
  | "snake" | "ladders" | "connect" | "blocks" | "dice" | "tictactoe" | "cards" | "notebook" | "ludo" | "bingo" | "dots" | "chain" | "uno" | "hangman"
  | "sudoku" | "blockpuzzle" | "maze" | "fruit";

/** Ways a game can be played. "local" = several people on one device. */
export type PlayMode = "online" | "local" | "computer" | "solo";

export const playModes: { id: PlayMode; label: string; help: string }[] = [
  { id: "online", label: "Online", help: "Each on their own phone, join with a code" },
  { id: "local", label: "One phone", help: "Pass one phone around" },
  { id: "computer", label: "Vs computer", help: "Play against the computer" },
  { id: "solo", label: "Solo", help: "Just you" },
];

export interface Game {
  id: string;
  title: string;
  description: string;
  category: Category;
  players: string;
  /** Key of the built-in SVG artwork. Swap for an image URL when real art exists. */
  art: ArtKind;
  accent: Accent;
  /** Placeholder link; replace with the real game URL. */
  href: string;
  /** "live" games are playable now; "soon" ones render as non-clickable teasers. */
  status: "live" | "soon";
  /** How it can be played, for the home page filter and card badges. */
  modes: PlayMode[];
}

export const categories: ("All" | Category)[] = [
  "All", "Party", "Strategy", "Trivia", "Casual", "Multiplayer",
];

export const games: Game[] = [
  { id: "imposter", title: "Imposter", description: "One of you got a different word. Give clues, spot the odd one out.", category: "Party", players: "3–12 Players", art: "imposter", accent: "lavender", href: "/play/imposter", status: "live", modes: ["online", "local"] },
  { id: "snake", title: "Snake", description: "Guide the snake to the apples. Every apple makes it longer and faster.", category: "Casual", players: "1–8 Players", art: "snake", accent: "mint", href: "/play/snake", status: "live", modes: ["online", "solo"] },
  { id: "tic-tac-toe", title: "Tic-Tac-Toe", description: "Three in a row wins. Play a friend, or a computer that never gives up on Hard.", category: "Strategy", players: "1–2 Players", art: "tictactoe", accent: "mint", href: "/play/tic-tac-toe", status: "live", modes: ["online", "local", "computer"] },
  { id: "four-in-a-row", title: "Four in a Row", description: "Drop discs and line up four before your opponent does. Play a friend or the computer.", category: "Strategy", players: "1–2 Players", art: "connect", accent: "lavender", href: "/play/four-in-a-row", status: "live", modes: ["online", "local", "computer"] },
  { id: "poker", title: "Poker", description: "Texas Hold'em with up to 8 friends on their own phones, or against computer players who bluff like real people.", category: "Multiplayer", players: "1–8 Players", art: "cards", accent: "mint", href: "/play/poker", status: "live", modes: ["online", "computer"] },
  { id: "page-wars", title: "Page Wars", description: "The last-bench notebook game. Flip the book, read the last digit, draw your characters and take theirs down.", category: "Strategy", players: "1–2 Players", art: "notebook", accent: "sun", href: "/play/page-wars", status: "live", modes: ["online", "local", "computer"] },
  { id: "trivia-trail", title: "Trivia Trail", description: "Pass the phone, answer in turn and keep your streak alive. Out-know your cousins.", category: "Trivia", players: "1–8 Players", art: "trivia", accent: "lavender", href: "/play/trivia-trail", status: "live", modes: ["online", "local", "solo"] },
  { id: "ludo", title: "Ludo", description: "Roll a 6 to get out, capture your cousins and race all four tokens home. 2 to 6 players, with bots or friends.", category: "Multiplayer", players: "2–6 Players", art: "ludo", accent: "pink", href: "/play/ludo", status: "live", modes: ["online", "local", "computer"] },
  { id: "bingo", title: "Bingo", description: "Arrange your own grid, take turns calling numbers and cut a letter for every line. First to press BINGO wins.", category: "Multiplayer", players: "2–5 Players", art: "bingo", accent: "lavender", href: "/play/bingo", status: "live", modes: ["online", "computer"] },
  { id: "dots-and-boxes", title: "Dots and Boxes", description: "Join the dots, close squares and claim them with your initial. Most squares wins. Play a bot or your friends.", category: "Strategy", players: "2–6 Players", art: "dots", accent: "sun", href: "/play/dots-and-boxes", status: "live", modes: ["online", "local", "computer"] },
  { id: "chain-reaction", title: "Chain Reaction", description: "Fill cells until they burst and turn the neighbours your colour. Last one with orbs wins. Play a bot or your friends.", category: "Strategy", players: "2–8 Players", art: "chain", accent: "pink", href: "/play/chain-reaction", status: "live", modes: ["online", "local", "computer"] },
  { id: "uno", title: "UNO", description: "Match the colour or number, stack the +2s and +4s, and call UNO before someone catches you. Play three bots or up to 9 friends.", category: "Multiplayer", players: "2–10 Players", art: "uno", accent: "mint", href: "/play/uno", status: "live", modes: ["online", "computer"] },
  { id: "scribble", title: "Scribble", description: "Draw it, guess it, laugh at it. One draws, everyone else races to type the word. Terrible artists welcome.", category: "Party", players: "2–10 Players", art: "scribble", accent: "pink", href: "/play/scribble", status: "live", modes: ["online"] },
  { id: "hangman", title: "Hangman", description: "Guess the hidden word one letter at a time before our stick-figure friend is all drawn. 16 categories, three levels.", category: "Casual", players: "1 Player", art: "hangman", accent: "peach", href: "/play/hangman", status: "live", modes: ["solo"] },
  { id: "sudoku", title: "Sudoku", description: "Fill every row, column and box with 1 to 9. Three levels graded by the thinking they need, never by guessing.", category: "Casual", players: "1 Player", art: "sudoku", accent: "lavender", href: "/play/sudoku", status: "live", modes: ["solo"] },
  { id: "block-puzzle", title: "Block Puzzle", description: "Drag the blocks onto the board, fill rows and columns to clear them, and keep going for as long as something fits.", category: "Casual", players: "1 Player", art: "blockpuzzle", accent: "sun", href: "/play/block-puzzle", status: "live", modes: ["solo"] },
  { id: "maze-paint", title: "Maze Paint", description: "Paint every tile of the maze in one line, without crossing your own path. 100 levels that get trickier.", category: "Casual", players: "1 Player", art: "maze", accent: "pink", href: "/play/maze-paint", status: "live", modes: ["solo"] },
  { id: "slice-the-fruit", title: "Slice the Fruit", description: "Swipe to slice the flying fruit, three or more for a combo, and keep away from the bombs.", category: "Casual", players: "1 Player", art: "fruit", accent: "mint", href: "/play/slice-the-fruit", status: "live", modes: ["solo"] },
  { id: "snakes-and-ladders", title: "Snakes & Ladders", description: "Roll, race to 100, climb the ladders and dodge the snakes.", category: "Multiplayer", players: "2–4 Players", art: "ladders", accent: "sun", href: "/play/snakes-and-ladders", status: "live", modes: ["online", "local"] },
  { id: "2048", title: "2048", description: "Slide and merge matching tiles to make 2048. Easy to learn, hard to stop.", category: "Casual", players: "1–8 Players", art: "blocks", accent: "peach", href: "/play/2048", status: "live", modes: ["online", "solo"] },
  { id: "pass-the-bomb", title: "Pass the Bomb", description: "Answer before the ring runs out, then pass it on. Don’t be holding it when it pops.", category: "Party", players: "2–12 Players", art: "bomb", accent: "peach", href: "/play/pass-the-bomb", status: "live", modes: ["online", "local"] },
  { id: "hold-or-roll", title: "Hold or Roll", description: "Roll to build your points, but a 1 wipes them out. Bank them before it does.", category: "Party", players: "2–4 Players", art: "dice", accent: "pink", href: "/play/hold-or-roll", status: "live", modes: ["online", "local"] },
  { id: "fast-fingers", title: "Fast Fingers", description: "A two-player reflex duel. Tap first when it says go, but not a moment early.", category: "Multiplayer", players: "2–8 Players", art: "fingers", accent: "sun", href: "/play/fast-fingers", status: "live", modes: ["online", "local"] },
  { id: "tile-tumble", title: "Tile Tumble", description: "Flip, remember, match. Play solo or take turns with up to four.", category: "Casual", players: "1–4 Players", art: "tiles", accent: "mint", href: "/play/tile-tumble", status: "live", modes: ["online", "local", "solo"] },
  { id: "word-nest", title: "Word Nest", description: "Race to build the longest word from a shared pile of tiles.", category: "Casual", players: "2–6 Players", art: "words", accent: "sun", href: "#play/word-nest", status: "soon", modes: [] },
  { id: "bluff-cafe", title: "Bluff Café", description: "Everyone is lying a little. Work out who, before the coffee cools.", category: "Party", players: "4–10 Players", art: "bluff", accent: "peach", href: "#play/bluff-cafe", status: "soon", modes: [] },
  { id: "pixel-picnic", title: "Pixel Picnic", description: "A cosy co-op world where everyone brings a dish to the table.", category: "Multiplayer", players: "2–6 Players", art: "picnic", accent: "mint", href: "#play/pixel-picnic", status: "soon", modes: [] },
];
