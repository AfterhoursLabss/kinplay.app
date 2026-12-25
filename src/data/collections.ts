import type { Faq } from "./seo";

/**
 * Topic pages at /games/<slug> for the broader searches people make ("party games for friends",
 * "two player games", "games to play with cousins"). Each lists the matching live games.
 */
export interface Collection {
  slug: string;
  /** The page heading (h1). */
  heading: string;
  /** <title> without the brand suffix, under 50 characters. */
  title: string;
  description: string;
  keywords: string[];
  intro: string[];
  /** Game ids, in display order. */
  games: string[];
  faq: Faq[];
}

export const collections: Collection[] = [
  {
    slug: "party-games",
    heading: "Party games to play with friends",
    title: "Free Party Games to Play with Friends",
    description: "Free party games for groups on one phone: Imposter, Pass the Bomb, Hold or Roll and more. No download, no sign-up. Pass the phone and play.",
    keywords: ["party games", "party games for friends", "free party games", "group games on one phone", "pass the phone party games", "games for a group"],
    intro: [
      "The best party games need no setup: one phone, a few friends and a couple of minutes. These free party games are built for groups. Bluff your way through Imposter, race a timer in Pass the Bomb, or push your luck in Hold or Roll.",
      "Every game on this page works on a single phone that you pass around, so nobody needs to install anything or make an account.",
    ],
    games: ["imposter", "pass-the-bomb", "hold-or-roll", "poker", "trivia-trail", "fast-fingers"],
    faq: [
      { q: "What are the best party games with no setup?", a: "Games that need only one phone and no extra items. Imposter, Pass the Bomb and Hold or Roll take under a minute to explain and work for groups of 2 to 12." },
      { q: "How many people can play these party games?", a: "It depends on the game. Imposter supports 3 to 12 players, Pass the Bomb 2 to 12 and Hold or Roll 2 to 4." },
    ],
  },
  {
    slug: "family-games",
    heading: "Family games to play together",
    title: "Free Family Games to Play with Cousins",
    description: "Free family games for cousins, kids and grandparents on one phone: trivia, Snakes and Ladders, Hold or Roll and more. No download or sign-up.",
    keywords: ["family games", "games to play with cousins", "family game night", "games for kids and adults", "games for family gathering", "free family games online"],
    intro: [
      "Family gatherings are better with a game everyone can join. These free games are easy to learn, work for all ages and need only one phone, so cousins, parents and grandparents can all take a turn.",
      "Start with Snakes and Ladders or Hold or Roll for a relaxed game, try the Easy trivia quiz for mixed ages, or pick Imposter when the group is ready for some bluffing.",
    ],
    games: ["ludo", "uno", "snakes-and-ladders", "dots-and-boxes", "chain-reaction", "trivia-trail", "hold-or-roll", "imposter", "pass-the-bomb", "tile-tumble"],
    faq: [
      { q: "What games can cousins play together on one phone?", a: "Snakes and Ladders (2 to 4 players), Trivia Trail (1 to 8), Imposter (3 to 12) and Pass the Bomb (2 to 12) all work by passing a single phone around." },
      { q: "Are there games for young children?", a: "Snakes and Ladders, Tile Tumble and the Easy level of Trivia Trail are simple enough for young children to play with a grown-up." },
    ],
  },
  {
    slug: "two-player-games",
    heading: "Two player games on one phone",
    title: "Free Two Player Games on One Phone",
    description: "Free 2 player games you can play on one phone: Tic-Tac-Toe, Four in a Row, Fast Fingers, Snakes and Ladders and more. No download needed.",
    keywords: ["two player games", "2 player games", "2 player games on one phone", "two player games online free", "games for two people", "games to play with a friend"],
    intro: [
      "Just the two of you? These free two-player games run on one phone. Face off in Tic-Tac-Toe and Four in a Row, test your reflexes in Fast Fingers, or race each other to 100 in Snakes and Ladders.",
      "Playing alone works too. Tic-Tac-Toe and Four in a Row both have a computer opponent with three difficulty levels.",
    ],
    games: ["tic-tac-toe", "four-in-a-row", "dots-and-boxes", "chain-reaction", "page-wars", "fast-fingers", "ludo", "snakes-and-ladders", "hold-or-roll", "tile-tumble"],
    faq: [
      { q: "What two player games work on one phone?", a: "Tic-Tac-Toe, Four in a Row, Fast Fingers, Snakes and Ladders, Hold or Roll and Tile Tumble all support two players on a single phone." },
      { q: "Can I play these games against the computer instead?", a: "Yes. Tic-Tac-Toe and Four in a Row have a computer opponent with Easy, Medium and Hard levels." },
    ],
  },
  {
    slug: "board-games",
    heading: "Free board games to play online",
    title: "Free Board Games to Play Online",
    description: "Play classic board games free online: Ludo, Snakes and Ladders, Four in a Row and Tic-Tac-Toe. Play a friend on one phone or the computer.",
    keywords: ["board games online", "free board games", "classic board games online", "board games for two", "online board games no download", "strategy board games free"],
    intro: [
      "Classic board games without the board. Race four tokens home in Ludo, race to 100 in Snakes and Ladders, connect four discs in Four in a Row, or line up three in Tic-Tac-Toe.",
      "They work on a phone or computer with no download, and you can play a friend on the same device or take on the computer.",
    ],
    games: ["ludo", "bingo", "dots-and-boxes", "chain-reaction", "snakes-and-ladders", "four-in-a-row", "tic-tac-toe", "hold-or-roll", "poker", "page-wars"],
    faq: [
      { q: "Which board games can I play online for free?", a: "Ludo, Snakes and Ladders, Four in a Row and Tic-Tac-Toe, plus the dice game Hold or Roll. All are free with no sign-up." },
      { q: "Can I play these board games against the computer?", a: "Ludo, Four in a Row and Tic-Tac-Toe have computer opponents. Snakes and Ladders is played with friends." },
    ],
  },
  {
    slug: "online-games",
    heading: "Online games to play with friends",
    title: "Free Online Games to Play with Friends",
    description: "Free online games to play with friends on your own phones: Poker, Imposter, Trivia, Four in a Row and more. Join with a code. No sign-up.",
    keywords: ["online games with friends", "games to play online with friends", "multiplayer games on phone", "play with friends online free", "online party games", "games with a room code"],
    intro: [
      "Not in the same room? These free games work online. One person creates a room, everyone else joins with a four-letter code or an invite link, and you all play on your own phones from wherever you are.",
      "Draw and guess in Scribble, answer trivia at the same time, find the imposter with typed clues and a secret vote, play poker with private cards, or race each other at Snake and 2048. Some games let you fill empty seats with computer players.",
    ],
    games: ["scribble", "poker", "uno", "ludo", "bingo", "dots-and-boxes", "chain-reaction", "imposter", "trivia-trail", "page-wars", "four-in-a-row", "tic-tac-toe", "hold-or-roll", "pass-the-bomb", "snakes-and-ladders", "tile-tumble", "fast-fingers", "snake", "2048"],
    faq: [
      { q: "How do I play these games online with friends?", a: "Open a game, tap Play online with friends and create a room. Share the four-letter code or the invite link; friends tap Join on their own phones. No account or download is needed." },
      { q: "Can people in different cities play together?", a: "Yes. Everyone plays on their own phone over the internet, so it works across rooms, cities or countries." },
      { q: "Can other players see my cards or secret word?", a: "No. Private information such as your poker cards or your Imposter word is only sent to your own phone." },
    ],
  },
  {
    slug: "brain-games",
    heading: "Brain games and puzzles",
    title: "Free Brain Games and Puzzle Games Online",
    description: "Free brain games and puzzles online: 2048, memory match, trivia, Four in a Row and Tic-Tac-Toe. Train your memory and logic. No download.",
    keywords: ["brain games", "free brain games online", "puzzle games", "logic games", "memory games", "number puzzle games", "games to train your brain"],
    intro: [
      "Give your brain a workout. Merge numbers in 2048, train your memory with Tile Tumble, test your knowledge in Trivia Trail, or plan ahead in Four in a Row and Tic-Tac-Toe.",
      "All of these brain games are free, run in your browser and remember your best score on your device.",
    ],
    games: ["2048", "sudoku", "block-puzzle", "maze-paint", "hangman", "tile-tumble", "trivia-trail", "four-in-a-row", "dots-and-boxes", "chain-reaction", "tic-tac-toe"],
    faq: [
      { q: "What are good free brain games?", a: "2048 and Sudoku (number puzzles), Block Puzzle and Maze Paint (planning), Tile Tumble (memory), Trivia Trail (general knowledge) and Four in a Row (strategy) each exercise a different skill." },
      { q: "Do these games save my score?", a: "2048 and Snake save your best score on the device you use. Tile Tumble shows your moves and star rating after each game." },
    ],
  },
  {
    slug: "single-player-games",
    heading: "Single player games",
    title: "Free Single Player Games to Play Online",
    description: "Free single player games online: Snake, 2048, memory match and trivia. Play alone in your browser or on your phone. No download or account.",
    keywords: ["single player games", "one player games", "games to play alone", "free solo games online", "offline style games", "casual games for one"],
    intro: [
      "Playing solo? These free games are made for one. Chase a high score in Snake and 2048, earn stars in the Tile Tumble memory game, or quiz yourself in Trivia Trail.",
      "There is nothing to install and no account to make. Your best scores are saved on your device.",
    ],
    games: ["snake", "2048", "sudoku", "block-puzzle", "maze-paint", "slice-the-fruit", "hangman", "poker", "tile-tumble", "trivia-trail", "tic-tac-toe", "four-in-a-row", "bingo", "dots-and-boxes", "chain-reaction", "uno"],
    faq: [
      { q: "What games can I play alone?", a: "Snake, 2048, Sudoku, Block Puzzle, Maze Paint, Slice the Fruit, Hangman, Tile Tumble, Trivia Trail, and Poker, Tic-Tac-Toe and Four in a Row against the computer." },
      { q: "Do I need to create an account to play?", a: "No. Kinplay games are free with no sign-up." },
    ],
  },
];

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);

/** Questions shown on the home page, and in its FAQ structured data. */
export const homeFaq: Faq[] = [
  { q: "What is Kinplay?", a: "Kinplay is a free collection of games to play with friends, cousins and family. Pass one phone around, or play online with everyone on their own phone. Nobody needs an account or a download." },
  { q: "Is Kinplay free?", a: "Yes. Every game is free to play, with no sign-up and no in-app purchases." },
  { q: "Do we each need a phone?", a: "No, but you can. Most games work on one shared phone that you pass around. Almost every game can also be played online: one person makes a room and the others join with a four-letter code on their own phones, from anywhere." },
  { q: "How do I play online with friends?", a: "Open a game and tap Play online with friends, then Create a room. Share the code or invite link. Friends tap Join and enter their name. No account is needed, and some games let you fill empty seats with computer players." },
  { q: "Which games can I play?", a: "Imposter, Trivia Trail, Pass the Bomb, Fast Fingers, Tile Tumble, Snake, Snakes and Ladders, Four in a Row, Tic-Tac-Toe, 2048, Hold or Roll, Bingo, Dots and Boxes, Chain Reaction, UNO, Scribble, Hangman, Sudoku, Block Puzzle, Maze Paint, Slice the Fruit and Poker, with more on the way." },
  { q: "What are the best games to play with cousins or family?", a: "Snakes and Ladders, Hold or Roll and the Easy trivia quiz suit all ages. Imposter and Pass the Bomb are great once the group is warmed up." },
];
