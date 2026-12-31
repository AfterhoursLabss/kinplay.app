/**
 * Search-facing copy for each playable game. It is rendered as real HTML below the game
 * (GameInfo) and feeds the page title, description, keywords and structured data.
 * Keep it accurate: it must describe what the game really does.
 */
export interface Faq { q: string; a: string }

export interface GameSeo {
  /** <title> text without the brand: the site template adds " | Kinplay". Keep it under 50 characters. */
  title: string;
  /** Meta description, about 110 to 155 characters. */
  description: string;
  /** Other names people search for. */
  aka?: string[];
  keywords: string[];
  intro: string;
  howTo: string[];
  tips?: string[];
  faq: Faq[];
  /** Game ids to link to as "more games". */
  related: string[];
}

export const gameSeo: Record<string, GameSeo> = {
  imposter: {
    title: "Imposter Word Game: Free Party Game for Friends",
    description: "Play Imposter free: a word bluffing party game for 3-12 players on one phone. One player gets a similar word. Give clues and find the imposter.",
    aka: ["Undercover word game", "Odd one out word game"],
    keywords: ["imposter game", "imposter word game", "undercover word game", "word bluffing game", "party game with words", "who is the imposter game", "pass the phone game", "game to play with friends"],
    intro:
      "Imposter is a free word-bluffing party game for 3 to 12 players that you play on a single phone. Everyone privately sees a secret word and a hint, but the imposter is given a similar word instead. Take turns giving one clue about your word, then talk it over and vote. Can the crew spot the odd one out, or will the imposter blend in? Choose Easy, Medium or Hard word pairs, pick a category such as food, animals, places or festivals, or type your own custom words. There is no sign-up.",
    howTo: [
      "Add 3 to 12 players, choose a category and a difficulty, then tap Deal the words.",
      "Pass the phone around. Each player taps their name, flips the card to read their word and hint, then hides it again.",
      "Take turns saying one clue about your word out loud. Keep it true, but not so obvious that the imposter can copy it.",
      "Discuss who sounds different, vote, and tap Reveal to see the imposter and both words.",
    ],
    tips: [
      "Give clues that fit your word but could also fit a similar one, so you do not hand the imposter the answer.",
      "If you are the imposter, listen to the first clues and shape yours to match.",
    ],
    faq: [
      { q: "How many players do you need for Imposter?", a: "Three to twelve. With more players you can add more than one imposter." },
      { q: "Does the imposter know they are the imposter?", a: "You choose. By default the imposter is told. Turn that off for sneaky mode, where they get a look-alike word and do not know they are different." },
      { q: "Can I use my own words?", a: "Yes. Choose Custom words and type up to 10 pairs, each with an optional hint for the crew and for the imposter." },
      { q: "Will the same words come up twice?", a: "Not in the same session. Pairs you have already played are skipped until every pair in that set has been used." },
    ],
    related: ["pass-the-bomb", "trivia-trail", "hold-or-roll"],
  },

  "trivia-trail": {
    title: "Trivia Quiz Game: Play Free with Friends",
    description: "Free trivia quiz for 1-8 players on one phone. 260 questions on Easy, Medium and Hard. Pass the phone, keep your streak and out-know your family.",
    aka: ["General knowledge quiz", "Family quiz game"],
    keywords: ["trivia game", "trivia quiz for friends", "general knowledge quiz", "family quiz game", "quiz game for groups", "free trivia game", "india quiz game", "pass the phone quiz"],
    intro:
      "Trivia Trail is a free trivia quiz for one to eight players on a single phone. Pass the phone, answer your question, and keep your streak alive. Pick Easy, Medium or Hard from a bank of 260 general knowledge questions covering space, geography, science, nature, history, movies, food, sports, tech, maths and India. Questions do not repeat during a session until the level has been used up, so every game feels fresh.",
    howTo: [
      "Add players, choose Easy, Medium or Hard, and choose how many questions each player gets (3, 5 or 8).",
      "Read the question, then tap one of the four answers. Correct answers turn green, wrong ones turn pink and show the right answer.",
      "Tap the button to pass the phone to the next player. Two correct answers in a row start a streak.",
      "After the last question the leaderboard shows who knows the most.",
    ],
    tips: ["Play at Easy with kids and Hard with adults, or mix levels between rounds."],
    faq: [
      { q: "How many trivia questions are there?", a: "260 general knowledge questions: 84 Easy, 91 Medium and 85 Hard." },
      { q: "Can I play trivia alone?", a: "Yes. It works for one to eight players, and a solo game shows your score at the end." },
      { q: "Do the questions repeat?", a: "Not while the app stays open. Questions you have already seen are skipped until the whole level has been used, and then the oldest come back first." },
      { q: "Is it suitable for children?", a: "The Easy level uses common knowledge that most children can answer, such as the largest planet or the capital of India." },
    ],
    related: ["imposter", "tile-tumble", "hold-or-roll"],
  },

  "pass-the-bomb": {
    title: "Pass the Bomb: Free Party Game with a Timer",
    description: "Pass the Bomb is a free party game for 2-12 players. Answer the prompt before the timer ring empties, then pass the phone. Do not hold it when it pops.",
    aka: ["Hot potato word game", "Category bomb game"],
    keywords: ["pass the bomb game", "hot potato game", "party game with timer", "category party game", "quick party game", "word bomb game", "game for a group", "pass the phone game"],
    intro:
      "Pass the Bomb is a fast, free party game for 2 to 12 players. A timer ring drains around the bomb. When it is your turn you must say something that fits the prompt, such as a fruit or a Bollywood movie, before the time runs out, then pass the phone on. If the ring empties while you are holding the bomb, it explodes and you lose a life. Choose 1, 2, 3 or 5 lives and 5, 8 or 12 seconds per turn. The last player standing wins.",
    howTo: [
      "Add 2 to 12 players and choose how many lives each player has and how long each turn lasts.",
      "Tap Light the fuse. A prompt appears, like a type of pasta or an animal that lives in water.",
      "Say an answer out loud, tap Answered, and pass the phone. The timer resets to full for the next player.",
      "If the ring empties, the holder loses a life. Play on until one player is left.",
    ],
    tips: ["Agree a house rule that answers cannot be repeated in the same round. The group checks the answers, the app keeps the time."],
    faq: [
      { q: "How much time does each player get?", a: "You choose 5, 8 or 12 seconds. The timer refills every time the phone is passed." },
      { q: "How many people can play Pass the Bomb?", a: "Two to twelve players on one phone." },
      { q: "What are the prompts?", a: "There are 35 category prompts such as a fruit, a country in Asia, a board game, a street food or something you find in a kitchen." },
      { q: "Does the app check the answers?", a: "No. Your group decides if an answer counts. The app only runs the timer and the lives." },
    ],
    related: ["imposter", "hold-or-roll", "fast-fingers"],
  },

  "fast-fingers": {
    title: "Fast Fingers: Free 2-Player Reaction Game",
    description: "Free two-player reaction game on one phone. Tap your pad the moment it says TAP, but tap early and you lose the round. First to 3 rounds wins.",
    aka: ["Reflex duel", "Quick draw tap game"],
    keywords: ["reaction time game", "two player reflex game", "two player game on one phone", "tap game for two", "quick reaction duel", "free 2 player game", "reflex game"],
    intro:
      "Fast Fingers is a free two-player reflex game that you play on one phone. Lay the phone flat between you so each player owns half of the screen. Both pads say Wait, then suddenly turn green and say TAP. The first player to tap wins the round and their reaction time is shown. Tap too early and you lose the round. The first player to win three rounds takes the match.",
    howTo: [
      "Place the phone flat between two players. Player 2's half is turned around so it reads correctly from their side.",
      "Tap Start and wait. The pads stay purple and say Wait for a random 1.5 to 5 seconds.",
      "When the pads turn green and say TAP, tap your half as fast as you can.",
      "Win three rounds to win the match, then tap Play again for a rematch.",
    ],
    faq: [
      { q: "Do we need two phones?", a: "No. Both players use the same phone, each with their own half of the screen." },
      { q: "What is a false start?", a: "Tapping before the pads say TAP. The other player wins that round." },
      { q: "What is a good reaction time?", a: "Most people react in roughly 200 to 300 milliseconds. The game shows the winner's time after every round." },
    ],
    related: ["tic-tac-toe", "four-in-a-row", "pass-the-bomb"],
  },

  "tile-tumble": {
    title: "Memory Match Game: Play Free Online",
    description: "Play a free memory match game solo or with up to 4 players. Flip tiles, find pairs and earn stars on Easy, Medium or Hard boards.",
    aka: ["Concentration game", "Matching pairs game"],
    keywords: ["memory game", "memory match game", "matching pairs game", "concentration game", "brain game", "free memory game", "memory game for kids and adults"],
    intro:
      "Tile Tumble is a free memory matching game for 1 to 4 players. Flip two tiles at a time and remember where each shape is hiding. Match a pair to score and go again. Miss, and the turn passes to the next player. Choose an Easy board with 6 pairs, a Medium board with 8 pairs or a Hard board with 10 pairs. Playing solo, you earn one to three stars depending on how few moves you need.",
    howTo: [
      "Add one to four players and choose a board size.",
      "On your turn tap two tiles. If the shapes match, they stay face up, you score a point and you go again.",
      "If they do not match, they flip back and the next player takes a turn.",
      "Find every pair to finish. The player with the most pairs wins, or you earn stars if you play solo.",
    ],
    faq: [
      { q: "How many pairs are there?", a: "Easy has 6 pairs, Medium has 8 and Hard has 10." },
      { q: "Can I play the memory game alone?", a: "Yes. Solo play counts your moves and gives one to three stars." },
      { q: "Is it friendly for people who are colour blind?", a: "Yes. Every pair shares a shape as well as a colour, so you can match by shape alone." },
    ],
    related: ["2048", "trivia-trail", "snake"],
  },

  snake: {
    title: "Snake Game: Play Free Online, No Download",
    description: "Play Snake free in your browser or on your phone. Swipe or use arrow keys, eat apples, grow longer and beat your best score. No download.",
    aka: ["Classic snake", "Retro snake game"],
    keywords: ["snake game", "play snake online", "snake game free", "classic snake game", "retro snake game", "snake game for mobile", "snake game unblocked no download"],
    intro:
      "Snake is the classic arcade game, free to play with or without internet. Steer the snake to the apples. Each apple makes it longer and faster, so the board fills up quickly. Swipe on the board, use the on-screen arrows, or use the arrow keys or WASD on a keyboard. Pick Easy, Medium or Hard speed, and choose Solid walls, where hitting a wall ends the game, or Wrap mode, where the snake comes out the other side. Your best score is saved on your device.",
    howTo: [
      "Choose a speed and a wall mode, then tap Play.",
      "Tap the board or press any arrow key to start.",
      "Steer with a swipe, the on-screen arrows, the arrow keys or WASD. Press Space or P to pause.",
      "Eat apples to score. The game ends if you hit a wall in Solid mode or run into your own tail.",
    ],
    tips: ["Keep to the edges early on and leave the middle open for turning.", "Wrap mode is more forgiving: use the edges to get out of trouble."],
    faq: [
      { q: "How do I control the snake?", a: "Swipe on a touch screen, tap the on-screen arrows, or use the arrow keys or WASD on a keyboard. Space or P pauses." },
      { q: "What is the difference between Solid and Wrap?", a: "In Solid mode a wall ends the game. In Wrap mode you go through one edge and come out of the opposite one." },
      { q: "Is my high score saved?", a: "Yes, for each speed and wall setting on the device you are using." },
      { q: "Does the snake get faster?", a: "Yes. Every few apples the snake speeds up, down to a maximum speed." },
    ],
    related: ["2048", "tile-tumble", "tic-tac-toe"],
  },

  ludo: {
    title: "Ludo Online: Play Free with Friends or Bots",
    description: "Play Ludo free with 2 to 6 players: against bots, on one phone, or online with friends. Classic rules, safe stars, captures and a six-player board.",
    aka: ["Ludo board game", "Pachisi", "Chaupar", "Parcheesi"],
    keywords: ["ludo", "ludo online", "ludo game", "play ludo with friends", "ludo with bots", "6 player ludo", "ludo online multiplayer", "free ludo game"],
    intro:
      "Ludo is the classic race game played across India and the world. Each player has four tokens in their yard. Roll a 6 to bring a token out, move it round the board, and bring all four into the centre before anyone else. Land on a lone opponent to send it back to its yard, and use the star squares to stay safe. Play against 1 to 5 bots, pass one phone around with up to 6 friends, or play online with each person on their own phone. Games with 5 or 6 players use a six-sided board.",
    howTo: [
      "Choose Play with bot, or Play with friends on one device or your own devices.",
      "Pick a colour. Everyone gets a different one.",
      "On your turn tap Roll. A 6 brings a token out of the yard onto your start square.",
      "Tap a token to move it. Land on a single opponent token to send it home, then roll again.",
      "Bring all four tokens up your home column to the centre. You need the exact number to finish.",
    ],
    tips: [
      "Spread your risk: a token alone just ahead of an opponent is easy to capture.",
      "Star squares and start squares are safe. Park there when someone is close behind.",
      "Two of your tokens on one square can't be captured.",
    ],
    faq: [
      { q: "How many players can play this Ludo?", a: "2 to 6. Up to 4 players use the classic four-sided board; 5 or 6 players use a six-sided board with 78 track squares." },
      { q: "Do I need a 6 to start?", a: "Yes. A token only leaves the yard on a 6. A 6 also gives you another roll, but three 6s in a row end your turn." },
      { q: "What are the safe squares?", a: "Every start square and the star square 8 steps after each one. Tokens there can't be captured." },
      { q: "Can I change how good the bots are?", a: "Yes. Pick Easy, Medium or Hard before you start. Easy bots mostly move any token, Medium bots capture and run from danger, and Hard bots weigh every move." },
      { q: "Can I play Ludo online with friends?", a: "Yes. Choose Play with friends, then Own device. One person creates a room and picks its size, friends join with the code, everyone picks a colour and taps Ready. Each turn has 15 seconds." },
      { q: "What happens if someone's phone disconnects?", a: "A bot plays for them for up to 5 turns. If they come back in time they carry on; otherwise they are removed and their tokens leave the board." },
    ],
    related: ["snakes-and-ladders", "hold-or-roll", "poker"],
  },

  bingo: {
    title: "Bingo Online: Play Free with Friends or a Bot",
    description: "Play the classic notebook Bingo free: arrange 1 to 25, take turns calling numbers and cut B-I-N-G-O. Play a bot or 2 to 5 friends online.",
    aka: ["BINGO number game", "Notebook Bingo", "1 to 25 Bingo", "School Bingo"],
    keywords: ["bingo", "bingo online", "bingo game with friends", "bingo number game", "1 to 25 bingo", "play bingo online free", "two player bingo", "bingo multiplayer"],
    intro:
      "This is the Bingo you played on the last page of a notebook. Fill a grid with the numbers 1 to 25 in any order you like, then take turns calling a number that everyone strikes off. Every full row, column or diagonal cuts one letter of B-I-N-G-O, and the first player to cut them all and press the BINGO button wins. Play one against one with an Easy, Medium or Hard bot, or make a room for 2 to 5 friends, each on their own phone. With more players the grid grows up to 8 by 8 and the word gets longer: WINNER, VICTORY or CHAMPION.",
    howTo: [
      "Choose Play with bot and a level, or Play with friends and create or join a room. Friends tap Ready, then the host taps Start.",
      "Tap the empty squares to place 1, 2, 3 and so on, or tap Shuffle. Then tap Ready.",
      "On your turn, tap a number on your grid to call it.",
      "When someone else calls a number, find it on your own grid and tap it to strike it.",
      "Each full row, column or diagonal cuts a letter. Cut them all, then press BINGO before anyone else.",
    ],
    tips: [
      "Call numbers that sit on several of your lines at once, such as the middle square and the diagonals.",
      "Everyone strikes the number you call, so watch for how fast the game is moving.",
      "Cutting the last letter is not enough. You only win when you press BINGO.",
    ],
    faq: [
      { q: "How many players can play Bingo?", a: "2 to 5 friends online, each on their own phone, or just you against a bot." },
      { q: "How big is the grid?", a: "Two players use a 5 by 5 grid with 1 to 25. Three players use 6 by 6, four use 7 by 7 and five use 8 by 8, with a longer word to cut each time." },
      { q: "Can other players see my grid?", a: "No. Your grid is only sent to your own phone, and the bot never looks at it either." },
      { q: "What if two players finish on the same number?", a: "Both see the BINGO button, and whoever presses it first wins." },
      { q: "Is there a time limit?", a: "Only with friends: 60 to 150 seconds to arrange your grid, 15 seconds to call a number and 10 seconds to strike it. There are no timers against the bot." },
    ],
    related: ["ludo", "tic-tac-toe", "tile-tumble"],
  },

  "dots-and-boxes": {
    title: "Dots and Boxes Online: Play Friends or a Bot",
    description: "Play Dots and Boxes free online. Draw lines, close squares and claim the most. Play a bot, 2 to 6 friends on one phone, or online with a code.",
    aka: ["Dots", "Boxes", "Dot game", "Squares", "Paddocks"],
    keywords: ["dots and boxes", "dots and boxes online", "dot game", "dots and boxes with friends", "dots and boxes 2 player", "dots and boxes multiplayer", "paper and pencil games", "connect the dots game"],
    intro:
      "Dots and Boxes is the pencil and paper game from the back of every school notebook. Take turns joining two neighbouring dots. Draw the fourth side of a square and it is yours: your initial goes in it and you draw again. When every line is drawn, the player with the most squares wins. Play against an Easy, Medium or Hard bot, pass one phone around with 2 to 6 players, or make a room and play with friends on their own phones. Pick any board from 4 by 4 to 9 by 9 dots.",
    howTo: [
      "Choose Play with bot, or Play with friends on one device or on your own devices.",
      "Pick the board size and, with friends, a colour for each player. A random player starts.",
      "On your turn, tap between two neighbouring dots to draw a line.",
      "Draw the fourth side of a square to claim it and take another turn.",
      "When all the lines are drawn, the player with the most squares wins. Tied players share the win.",
    ],
    tips: [
      "Avoid drawing the third side of a square, because the next player can close it.",
      "When you have to give squares away, open the shortest row of joined squares.",
      "Near the end, leaving the last two squares of a long row can force the other player to open the next one.",
    ],
    faq: [
      { q: "How many players can play Dots and Boxes?", a: "2 to 6 friends, on one phone or each on their own, or just you against a bot." },
      { q: "Do you get another turn when you close a box?", a: "Yes. Every line that closes a square gives you one more turn, even if it closes two squares at once." },
      { q: "Do I have to close a square if I can?", a: "No. You can draw any free line, and sometimes leaving squares is the better move." },
      { q: "What board sizes are there?", a: "From 4 by 4 dots (9 squares) to 9 by 9 dots (64 squares). The suggested size grows with the number of players." },
      { q: "Is there a time limit?", a: "Only when everyone plays on their own phone: 15 seconds for each line. After that a line is drawn for you." },
    ],
    related: ["bingo", "tic-tac-toe", "four-in-a-row"],
  },
  "chain-reaction": {
    title: "Chain Reaction Game Online: Friends or a Bot",
    description: "Play Chain Reaction free online. Place orbs, burst cells and take over the board. Play a bot, 2 to 8 friends on one phone, or online with a code.",
    aka: ["Orbs game", "Exploding orbs", "Atoms"],
    keywords: ["chain reaction", "chain reaction game", "chain reaction online", "chain reaction multiplayer", "chain reaction with friends", "chain reaction 2 player", "orb game", "exploding atoms game"],
    intro:
      "Chain Reaction is a quick strategy game of exploding orbs. Take turns placing an orb in an empty cell or one of your own. A cell that fills up bursts, sends its orbs to the cells around it and turns them your colour, which can set off the next one. Lose all your orbs and you are out. Play against an Easy, Medium or Hard bot, pass one phone around with up to 8 players, or make a room so everyone plays on their own phone.",
    howTo: [
      "Choose Play with bot, or Play with friends on one device or on your own devices.",
      "Everyone picks a colour. A random player starts.",
      "On your turn, tap an empty cell or one of your own to place an orb.",
      "Corners burst at 2 orbs, edges at 3 and middle cells at 4. The orbs fly to the neighbouring cells and take them over.",
      "A player with no orbs left is out. The last player with orbs on the board wins.",
    ],
    tips: [
      "Corners need only 2 orbs, so they are quick to fill and hard to attack.",
      "Don't build next to another player's cell that is one orb from bursting. It pulses to warn you.",
      "Keep your full cells close together, so one burst sets off the next.",
    ],
    faq: [
      { q: "How many players can play Chain Reaction?", a: "2 to 8 friends, on one phone or each on their own, or just you against a bot." },
      { q: "When does a cell explode?", a: "When it holds as many orbs as it has neighbours: 2 in a corner, 3 on an edge and 4 in the middle." },
      { q: "Can I place an orb in another player's cell?", a: "No. You can only use empty cells and your own. You take over other cells by exploding next to them." },
      { q: "How big is the board?", a: "9 by 6 for up to 4 players, 12 by 8 for 5 or 6, and 14 by 9 for 7 or 8." },
      { q: "Is there a time limit?", a: "Only when everyone plays on their own phone: 15 seconds a turn. After that an orb is placed for you." },
    ],
    related: ["dots-and-boxes", "ludo", "four-in-a-row"],
  },

  scribble: {
    title: "Scribble: Free Online Draw and Guess Game",
    description: "Play Scribble free online: one player draws a word and 2 to 10 friends race to guess it. Make a room, share the code and draw on any device.",
    aka: ["Draw and guess", "Drawing guessing game", "Doodle guessing game"],
    keywords: ["draw and guess game", "drawing game with friends", "online drawing game", "guess the drawing", "multiplayer drawing game", "scribble game online", "private room drawing game"],
    intro:
      "Scribble is a free draw and guess game for 2 to 10 friends, each on their own phone, tablet or laptop. One player picks a word out of five and has 80 seconds to draw it. Everyone else types guesses, and the faster you get it, the more points you earn. There are no blanks and no letter hints: the only help is being told when you are one letter off. Rooms are private and open only with a code, and you can add your own words, such as family jokes and places you all know.",
    howTo: [
      "Type your name and create a room, or join a friend's room with its code.",
      "The host picks the number of players and 2 to 8 rounds, adds their own words if they like, and taps Start.",
      "On your turn, pick one of five words within 15 seconds and draw it. No letters or numbers!",
      "When someone else draws, type as many guesses as you like. Wrong guesses cost nothing.",
      "Everyone draws once per round. The highest total at the end wins.",
    ],
    tips: [
      "Draw the big shape first. A quick outline beats a perfect detail.",
      "Use Fill for skies, grass and water. It is much faster than colouring in.",
      "Guess early and often, because speed is worth up to 50 extra points.",
    ],
    faq: [
      { q: "How many people can play?", a: "2 to 10 friends in one private room, each on their own device. There are no computer players." },
      { q: "How are points given?", a: "A correct guess earns 50 to 100 points depending on the time left. The drawer earns 20 points for each player who guesses the word." },
      { q: "Can I add my own words?", a: "Yes. The host can type words before the game starts. They are mixed in with the built-in ones, and other players don't see the list." },
      { q: "What if I lose my connection?", a: "Join again with the same name and room code. You keep your score. If the host drops off, another player becomes the host and the game goes on." },
      { q: "Is it suitable for children?", a: "The built-in words are all child friendly, a filter blocks common bad words, rooms are private, and the host can remove a player." },
    ],
    related: ["imposter", "hangman", "uno"],
  },

  hangman: {
    title: "Hangman Online: Free Word Guessing Game",
    description: "Play Hangman free online. Guess the hidden word letter by letter in 16 categories and three levels. Child friendly, no timer and no sign-up.",
    aka: ["Guess the word", "Word guessing game"],
    keywords: ["hangman", "hangman online", "hangman game free", "word guessing game", "guess the word game", "hangman for kids", "spelling game", "single player word game"],
    intro:
      "The computer hides a word and you guess it one letter at a time. A right letter shows everywhere it appears; a wrong one draws the next part of a smiling stick figure. Reveal the word before the drawing is finished. Pick Easy, Medium or Hard and one of 16 categories, from Animals and Space to Movies and Musical instruments, or let Random choose. This version is made for children too: there is no rope, the figure just stands there and smiles, and there is no timer.",
    howTo: [
      "Choose Easy, Medium or Hard, pick a category or Random, and tap Start.",
      "Tap a letter, or type it on a laptop. A right letter appears in every place it occurs.",
      "Every wrong letter draws the next part of the figure. Easy allows 5 wrong letters, Medium and Hard allow 10.",
      "Stuck? Use your one hint per word to reveal a letter. It costs 20 points.",
      "Reveal every letter before the right leg is drawn to win and keep your streak going.",
    ],
    tips: [
      "Start with the vowels. Nearly every word has an A, E, I or O.",
      "Then try common consonants such as R, S, T, N and L.",
      "Let the category narrow it down, and save the hint for when you have few wrong letters left.",
    ],
    faq: [
      { q: "Is this Hangman suitable for children?", a: "Yes. There is no rope or noose, the figure smiles all the way through, and every word is chosen to be child friendly." },
      { q: "How is the score worked out?", a: "A win gives 100 points, minus 10 for each wrong letter and 20 if you used the hint, but never less than 10. A loss gives 0." },
      { q: "Will I get the same word again?", a: "Not until you have used all the other words in that category and level." },
      { q: "Are my scores saved?", a: "Your best word, total score and best streak are saved on the device you play on." },
      { q: "Can I play Hangman with friends?", a: "It is a game for one player against the computer, but you can always guess together on one screen." },
    ],
    related: ["trivia-trail", "2048", "tile-tumble"],
  },
  sudoku: {
    title: "Sudoku: Free Puzzles, Easy, Medium and Hard",
    description: "Play Sudoku free online in Easy, Medium and Hard. Notes, undo and hints, and your puzzle is saved. Every puzzle has one solution, no guessing.",
    aka: ["Number place puzzle", "9 by 9 number puzzle"],
    keywords: ["sudoku", "free sudoku online", "easy sudoku", "medium sudoku", "hard sudoku", "sudoku with notes", "number puzzle game", "daily brain puzzle"],
    intro:
      "Fill the 9 by 9 grid so that every row, every column and every 3 by 3 box holds each number from 1 to 9 once. The levels are graded by the solving methods a puzzle needs, not just by how many numbers you are given: Easy takes simple looking, Medium needs pairs and locked numbers, and Hard needs triples and patterns such as X-Wing. No puzzle ever needs a guess. Take notes, undo, ask for up to three hints, and come back later to a puzzle you haven't finished.",
    howTo: [
      "Choose Easy, Medium or Hard and tap Start.",
      "Tap a cell, then tap a number. On a laptop, use the arrow keys and 1 to 9.",
      "Turn on Notes to pencil in the numbers a cell might be.",
      "On Easy, a wrong number shows in red and clears itself, as often as you need. On Medium and Hard it counts as a mistake: the 5th ends a Medium game and the 3rd a Hard one.",
      "Fill every cell to solve the puzzle. Leave at any time and tap Continue later.",
    ],
    tips: [
      "Start with the rows, columns and boxes that are nearly full.",
      "Tap a number on the grid to light up all the others like it.",
      "If two cells in a row can only hold the same two numbers, no other cell in that row can have them.",
    ],
    faq: [
      { q: "Does every puzzle have only one solution?", a: "Yes. Every puzzle is checked to have exactly one solution that can be reached by logic alone." },
      { q: "What makes a puzzle Easy, Medium or Hard?", a: "The methods it needs. Easy needs only single-number moves, Medium also needs pairs and locked candidates, and Hard also needs triples or patterns such as X-Wing." },
      { q: "Is my puzzle saved?", a: "Yes. An unfinished puzzle and the number you have solved at each level are saved on your device." },
      { q: "What happens after three mistakes?", a: "The game ends. You can retry the same puzzle or take a new one." },
    ],
    related: ["block-puzzle", "2048", "hangman"],
  },
  "block-puzzle": {
    title: "Block Puzzle: Free 8 by 8 Block Game Online",
    description: "Play Block Puzzle free online. Drag blocks onto an 8 by 8 board, fill rows and columns to clear them and chase your best score. No timer.",
    aka: ["Wood block puzzle style game", "Block fitting game"],
    keywords: ["block puzzle", "block puzzle game", "block puzzle online free", "8x8 block puzzle", "block fitting game", "relaxing puzzle game", "puzzle game no timer"],
    intro:
      "Three blocks wait under an 8 by 8 board. Drag them on in any order; a full row or column clears and makes room for more. Clear several lines with one block, or clear on moves in a row, and the points climb. There is no timer and no hurry: the game goes on until none of your blocks fits. Your best score and any unfinished game are saved on your device.",
    howTo: [
      "Drag one of the three pieces onto empty squares. An outline shows where it will land.",
      "You can also tap a piece and then tap the board.",
      "Fill a whole row or column to clear it for 10 points.",
      "Place all three pieces to get three new ones. At least one of them always fits.",
      "The game ends when no piece you have left fits.",
    ],
    tips: [
      "Keep room for a 3 by 3 square and a line of five.",
      "Clear a row and a column with the same piece for bonus points.",
      "Clear a line on every move to grow the combo: 5 extra points, then 10, then 15.",
    ],
    faq: [
      { q: "Can I turn the pieces?", a: "No. Each piece goes on the way it is shown." },
      { q: "Is there a time limit?", a: "No. Take as long as you like over each move." },
      { q: "How is the score worked out?", a: "1 point for each square you place, 10 for each line, 10 more for every extra line cleared at once, and a growing bonus for clearing on moves in a row." },
      { q: "Is my game saved?", a: "Yes. An unfinished game and your best score are saved on your device." },
    ],
    related: ["sudoku", "2048", "maze-paint"],
  },
  "maze-paint": {
    title: "Maze Paint: One Line Puzzle, 100 Free Levels",
    description: "Play Maze Paint free online. Draw one line through the maze and paint every tile without crossing your path. 100 levels, from easy to tricky.",
    aka: ["Paint the maze", "One line maze game"],
    keywords: ["maze paint", "paint the maze", "one line puzzle", "one line drawing game", "fill the maze game", "maze puzzle game", "maze game online free"],
    intro:
      "Draw one line through the maze and paint every tile. Each step paints one tile, and you can never go over a tile you have already painted, so plan the way round before you start. There are 100 different mazes, growing from 6 by 6 to 14 by 14, and every one can be finished. Undo as often as you like on the first 60 levels. From level 41 fewer undos earn more stars, and from level 61 the number of undos is limited.",
    howTo: [
      "Drag up, down, left or right to draw. On a laptop, use the arrow keys.",
      "Each step paints one tile. Walls and painted tiles stop the line.",
      "Tap Undo to go back to the last tile where you could have gone another way.",
      "Paint every open tile to finish and open the next level.",
      "Tap Restart to begin the level again.",
    ],
    tips: [
      "Look for dead ends first. Only one can be left for last.",
      "Don’t cut the maze in two: you can’t come back for the other half.",
      "Follow the edges and corners before you use up the open middle.",
    ],
    faq: [
      { q: "How many levels are there?", a: "100, in five sizes from 6 by 6 to 14 by 14. No layout is repeated." },
      { q: "Can I go over a painted tile again?", a: "No. Each tile is painted once. If the line has nowhere left to go, undo or restart." },
      { q: "How do stars work?", a: "From level 41, finishing without an undo earns 3 stars, up to 5 undos earns 2, and more earns 1." },
      { q: "Is there an undo limit?", a: "Only from level 61: 20 undos, and 10 from level 81. If you get stuck with none left, the level starts again and you can try as often as you like." },
      { q: "Is my progress saved?", a: "Yes. Your open levels and best stars are saved on your device." },
    ],
    related: ["block-puzzle", "sudoku", "snake"],
  },
  "slice-the-fruit": {
    title: "Slice the Fruit: Free Fruit Slicing Game",
    description: "Play Slice the Fruit free online. Swipe to slice flying fruit, build combos and dodge the bombs. Classic, Timed and Relaxed modes.",
    aka: ["Fruit cutting game", "Fruit slicing game"],
    keywords: ["slice the fruit", "fruit slicing game", "fruit cutting game", "fruit slice online free", "swipe game", "reflex game", "fruit game for kids"],
    intro:
      "Fruit flies up from the bottom of the screen and you swipe to slice it before it falls. Cut three or more in one swipe for a combo that pays as many points again. Classic ends after three missed fruits or one bomb, Timed gives you 60 seconds, and Relaxed is 90 seconds of fruit with no bombs at all. It is safe for children: fruit splashes juice and a bomb only goes puff.",
    howTo: [
      "Choose Classic, Timed or Relaxed and tap Play.",
      "Swipe across the fruit. On a laptop, hold the mouse button and drag.",
      "Slice three or more in one swipe for a combo bonus.",
      "Keep away from the dark bombs with a cross.",
      "As your score grows, the fruit comes faster and in bigger groups.",
    ],
    tips: [
      "Wait for a group to bunch up at the top, then cut it in one swipe.",
      "Use short swipes when a bomb is close.",
      "In Timed, a bomb costs 10 points, so a safe small combo beats a risky big one.",
    ],
    faq: [
      { q: "Which modes are there?", a: "Classic has no time limit and ends after three missed fruits or a bomb. Timed is 60 seconds. Relaxed is 90 seconds without bombs." },
      { q: "How do combos work?", a: "Three or more fruits in one swipe earn a bonus equal to the number of fruits, so three fruits are worth 6 points." },
      { q: "Is it suitable for children?", a: "Yes. Sliced fruit splashes juice and a bomb shows a cartoon puff. Relaxed mode has no bombs." },
      { q: "Can I play it on a laptop?", a: "Yes. Hold the mouse button and drag to slice, and press P to pause." },
    ],
    related: ["fast-fingers", "snake", "block-puzzle"],
  },
  uno: {
    title: "UNO Online with Stacking: Friends or Bots",
    description: "Play UNO free online with stacking. Pass on the +2s and +4s, call UNO and empty your hand first. Play three bots or 2 to 10 friends with a code.",
    aka: ["Uno card game", "Crazy Eights style game", "Colour card game"],
    keywords: ["uno", "uno online", "uno with friends", "uno with stacking", "uno multiplayer", "play uno online free", "uno against bots", "card games with friends"],
    intro:
      "Match the top card by colour, number or symbol and be the first to empty your hand. This version of UNO has stacking: answer a +2 with another +2 or a +4, and the whole pile lands on the first player who can't or won't add to it. Call UNO when you are down to one card, or someone will catch you. The game goes on for 2nd, 3rd and every place down to the loser. Play against three Easy, Medium or Hard bots, or make a room for 2 to 10 friends, each on their own phone. Kinplay is a fan-made site and is not connected to the makers of the UNO card game.",
    howTo: [
      "Choose Play with bot and a level, or Play with friends and create or join a room. Friends tap Ready, then the host taps Start.",
      "On your turn, tap a raised card to play it, or tap Draw. If the card you draw fits, you can play it at once.",
      "When a +2 or +4 is played on you, stack another one or draw the whole stack and miss your turn.",
      "Tap UNO just before or just after playing your second-last card.",
      "If someone forgets, tap Catch before the next player acts and they draw 2 cards.",
    ],
    tips: [
      "Keep a +2 or +4 in your hand, so you have an answer when a stack comes round.",
      "Save Wild cards for the end, when nothing else fits.",
      "Watch the card counts and hit the next player when they are nearly out.",
    ],
    faq: [
      { q: "How many players can play?", a: "2 to 10 friends online, each on their own phone, or just you against three bots." },
      { q: "How does stacking work?", a: "A +2 can be answered with a +2 of any colour or a +4. A +4 can only be answered with a +4. Whoever doesn't add a card draws the total and misses their turn." },
      { q: "What happens if I forget to call UNO?", a: "Any other player can tap Catch until the next player acts, and you draw 2 cards." },
      { q: "Can other players see my cards?", a: "No. Your cards are only sent to your own phone. Others see how many you hold." },
      { q: "Is there a time limit?", a: "Only with friends: 15 seconds a turn, including choosing a colour. After that the game plays the turn for you." },
    ],
    related: ["poker", "bingo", "ludo"],
  },

  "snakes-and-ladders": {
    title: "Snakes and Ladders: Play Free Online",
    description: "Play Snakes and Ladders free with 2-4 players on one phone. Roll a 3D die, climb ladders, dodge snakes and race to 100. Saanp Seedhi online.",
    aka: ["Saanp Seedhi", "Moksha Patam", "Snakes & Ladders"],
    keywords: ["snakes and ladders", "snakes and ladders online", "snakes and ladders game", "saanp seedhi game", "family board game online", "free board game", "dice board game", "board game for kids"],
    intro:
      "Snakes and Ladders is the classic race to 100, played by 2 to 4 people on one phone. Roll the die, move your token, climb the ladders and slide down the snakes. Known in India as Saanp Seedhi, it is a favourite for family game night. This version uses the traditional 10 by 10 board with 9 ladders and 10 snakes and a real 3D rolling die. You can choose whether you need an exact roll to finish and whether rolling a 6 gives you another turn.",
    howTo: [
      "Add 2 to 4 players and choose the rules, then tap Start the race.",
      "On your turn tap Roll. The die tumbles and your token walks that many squares.",
      "Land on the bottom of a ladder to climb to its top. Land on a snake's head to slide down to its tail.",
      "Be the first to reach square 100. With exact finish on, you need the exact number to land on 100.",
    ],
    faq: [
      { q: "How do you win Snakes and Ladders?", a: "Be the first player to land on square 100. With the exact finish rule on, you must roll exactly what you need." },
      { q: "What happens if I roll too high near the end?", a: "With exact finish on, your token stays where it is and the turn passes. With it off, any roll that reaches 100 wins." },
      { q: "What happens if I roll three sixes in a row?", a: "When Roll again on a 6 is on, three sixes in a row lose your turn and you do not move." },
      { q: "Can a ladder take me straight to 100?", a: "No. In this version no ladder ends on 100 or 99, so the last square has to be reached by walking onto it." },
    ],
    related: ["hold-or-roll", "four-in-a-row", "tic-tac-toe"],
  },

  "four-in-a-row": {
    title: "Four in a Row Online: Play Free vs Computer",
    description: "Play Four in a Row free against a friend or the computer. Drop discs and connect four in a line. Easy, Medium and Hard levels. No download.",
    aka: ["Connect four", "Connect 4 style game"],
    keywords: ["four in a row", "four in a row online", "connect four online", "connect 4 game free", "2 player board game", "four in a row vs computer", "strategy game for two"],
    intro:
      "Four in a Row is a two-player connection game, sometimes called Connect Four, played on a board with 7 columns and 6 rows. Take turns dropping discs. Each disc falls to the lowest free slot in its column. The first player to line up four discs horizontally, vertically or diagonally wins. Play a friend on the same phone, or challenge the computer on Easy, Medium or Hard. Each disc has a shape as well as a colour so both players are easy to tell apart.",
    howTo: [
      "Choose Two players or Vs computer, and a computer level if you like.",
      "Tap a column, or press the keys 1 to 7, to drop your disc.",
      "Block your opponent's lines while building your own.",
      "Connect four in a row to win. If the board fills up first, the game is a draw.",
    ],
    tips: ["The middle column is the strongest, because it is part of the most possible lines.", "Watch for a row of two or three open discs: block early before it becomes a double threat."],
    faq: [
      { q: "Can I play Four in a Row against the computer?", a: "Yes. Choose Vs computer and pick Easy, Medium or Hard." },
      { q: "Can the computer be beaten?", a: "Yes. Easy makes mistakes, Medium looks a few moves ahead and Hard looks six moves ahead, which makes it a serious opponent." },
      { q: "Who goes first?", a: "The first game starts with Player 1. After that the starting player alternates each game." },
      { q: "What happens if the board fills up?", a: "If all 42 slots are filled with no line of four, the game is a draw." },
    ],
    related: ["tic-tac-toe", "snakes-and-ladders", "2048"],
  },

  "tic-tac-toe": {
    title: "Tic-Tac-Toe: Play Free vs Friend or Computer",
    description: "Play Tic-Tac-Toe (noughts and crosses) free against a friend or the computer. Hard level never loses. Two players on one phone, no sign-up.",
    aka: ["Noughts and crosses", "X and O"],
    keywords: ["tic tac toe", "tic tac toe online", "noughts and crosses", "tic tac toe vs computer", "unbeatable tic tac toe", "2 player tic tac toe", "tic tac toe free"],
    intro:
      "Tic-Tac-Toe, also called noughts and crosses, is the classic game of X and O on a 3 by 3 grid. Take turns placing your mark and be the first to get three in a row across, down or diagonally. Play a friend on the same phone, or play the computer on Easy, Medium or Hard. On Hard the computer plays perfectly and never loses, so the best you can do is force a draw. A running scoreboard keeps track of wins and draws between rounds.",
    howTo: [
      "Choose Two players or Vs computer, and a computer level if you like.",
      "Tap a square, or press the keys 1 to 9, to place your mark.",
      "Get three of your marks in a line to win. The winning line is struck through.",
      "Tap Play again for another round. The players swap X and O so the starter alternates.",
    ],
    tips: ["As X, start in a corner or the centre.", "If your opponent takes a corner, take the centre."],
    faq: [
      { q: "Can you beat the computer at Tic-Tac-Toe?", a: "On Easy and Medium, yes. On Hard it plays perfectly, so the best result is a draw." },
      { q: "Who goes first?", a: "X always goes first. The players swap marks after every game, so the starter alternates." },
      { q: "Is there a winning strategy?", a: "With perfect play from both sides the game is always a draw. Winning depends on your opponent making a mistake." },
      { q: "Can two people play on one phone?", a: "Yes. Choose Two players and take turns tapping the squares." },
    ],
    related: ["four-in-a-row", "fast-fingers", "snakes-and-ladders"],
  },

  "2048": {
    title: "2048 Game: Play the Number Puzzle Free",
    description: "Play 2048 free online. Slide and merge tiles to reach 2048, with undo, swipe and keyboard controls and a saved best score. No download.",
    aka: ["2048 puzzle", "Tile merge game"],
    keywords: ["2048", "2048 game", "play 2048 online", "2048 puzzle", "number puzzle game", "tile merge game", "sliding tile puzzle", "brain game free"],
    intro:
      "2048 is a free sliding-tile number puzzle. Slide all the tiles on a 4 by 4 board at once. When two tiles with the same number touch, they merge into one tile worth double. Reach the 2048 tile to win, then keep going for an even higher score. Swipe, use the arrow keys or WASD, or tap the on-screen arrows. You can undo your last move, and your best score is saved on your device.",
    howTo: [
      "Tap Play. Two tiles start on the board.",
      "Choose a direction with a swipe, the arrow keys, WASD or the on-screen arrows. Every tile slides that way as far as it can go.",
      "Tiles with the same number that touch merge into one with double the value. A new 2 or 4 appears after every move.",
      "Make a 2048 tile to win. The game ends when the board is full and no tiles can merge.",
    ],
    tips: ["Keep your biggest tile in a corner and build around it.", "Prefer moves in two directions and use the third only when you must."],
    faq: [
      { q: "How do you play 2048?", a: "Every move slides all the tiles in one direction. Matching numbers that touch merge into one tile with double the value. Keep merging to reach 2048." },
      { q: "What are the controls for 2048?", a: "Swipe on a touch screen, use the arrow keys or WASD on a keyboard, or tap the on-screen arrows." },
      { q: "Can I undo a move?", a: "Yes, one step. Undo takes back your last move and its score." },
      { q: "Why do new tiles show a 2 or a 4?", a: "After each move a new tile appears. It is a 2 nine times out of ten and a 4 the other time." },
    ],
    related: ["tile-tumble", "snake", "tic-tac-toe"],
  },

  poker: {
    title: "Free Texas Hold'em Poker with Friends or Bots",
    description: "Play free Texas Hold'em with up to 8 friends on their own phones, or against computer players who bluff like real people. No sign-up, no money.",
    aka: ["Texas Hold'em", "Hold'em poker", "Poker against the computer", "Online poker with friends"],
    keywords: ["free poker game", "texas holdem free", "poker vs computer", "poker against bots", "poker with friends online", "private poker room", "poker for beginners", "play poker online free no money", "holdem practice"],
    intro:
      "Poker on Kinplay is no-limit Texas Hold'em for up to 8 players. Play with friends, each on their own phone: one of you creates a private room and the others join with a four-letter code, and you can fill empty seats with computer players. Or play alone against one to seven computer players. The computer never peeks: each player only sees its own two cards and the table, then estimates its chances, reads the size of your bets and decides. Every player has their own style. Some fold almost everything, some call too much, some love to bluff, and a bad beat can put them on tilt for a few hands. Blinds rise every 8 hands, so a game always finishes. There is no real money and nothing to buy.",
    howTo: [
      "Choose Vs computer and pick 1 to 7 opponents, or choose With friends, create a room and share its code. Friends join on their own phones.",
      "Look at your two cards. Fold, check or call to stay in, or raise to put pressure on.",
      "Three shared cards come on the flop, one on the turn and one on the river, with betting before each.",
      "Make the best five-card hand from your two cards and the five shared ones. Win every chip at the table to win the game.",
    ],
    tips: ["Play fewer hands, but bet the good ones.", "Watch how each opponent plays: the one who raises every hand is often bluffing, the one who rarely bets usually has it."],
    faq: [
      { q: "Can I play poker with friends online?", a: "Yes. Choose With friends, create a room and share the four-letter code or invite link. Up to 8 people can join, each on their own phone, and the host can add computer players to fill empty seats. No account is needed." },
      { q: "Does the computer see my cards?", a: "No. Each computer player decides using only its own two cards, the shared cards and the bets everyone has made, so it can be bluffed and can get it wrong." },
      { q: "Do the computer players bluff?", a: "Yes. Each one has a style. Some bluff often, some almost never, and they all mix it up at random so you can't read them perfectly." },
      { q: "Is this real money poker?", a: "No. The chips are just for fun. There is nothing to buy and no sign-up." },
      { q: "What poker hands beat what?", a: "From best to worst: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card." },
      { q: "How long does a game take?", a: "Usually 10 to 20 minutes. The blinds go up every 8 hands, so someone always ends up with all the chips." },
    ],
    related: ["hold-or-roll", "four-in-a-row", "tic-tac-toe"],
  },

  "page-wars": {
    title: "Page Wars: The Notebook Page Number Game",
    description: "Play Page Wars, the school notebook game: flip the book, read the last digit of the page, draw your stick figures, arm them and take the other side down.",
    aka: ["Book cricket style notebook game", "Page number game", "Odd vs even book game", "Last bench game"],
    keywords: ["page number game", "notebook game", "school notebook games", "book flip game", "odd even game", "last bench games", "classroom paper games", "games we played in school", "pen and paper games online"],
    intro:
      "Page Wars is the game everyone played on the last bench with a textbook and a pencil, now on Kinplay. One player is Odd (digits 1, 3, 5, 7 and 9), the other is Even (0, 2, 4, 6 and 8), and each digit is a stick-figure character. Flip the handbook open and read your own page: Even reads the left page (always even), Odd the right page (always odd). Its last digit picks one of your characters, which gets its next part: head, face, body, hands, legs and finally a doodle gun. An armed character loads one bullet each time its digit comes up; with all three loaded, each hit fires one, and you pick which of the other side's characters to scribble out. Once the three are spent it loads again. Take them all down to win. Play two people on one phone, against the computer, or online with a friend.",
    howTo: [
      "Choose Pass & play, Vs computer, or Play online with friends, and decide who is Odd with a coin toss.",
      "On your turn tap Flip! The book opens with a riffle. Even reads the left page, Odd the right page; yours is circled in pencil.",
      "The last digit of your page picks one of your characters, which gets its next part: head, face, body, hands, legs, then a gun.",
      "An armed character loads one bullet per hit. With 3 loaded, each hit fires one: pick one of their characters to take down. Empty guns load 3 again. Scribble them all out to win.",
    ],
    tips: ["Shoot loaded guns first, then guns still loading, then whoever is closest to getting a gun.", "Each of your five digits is exactly a 1 in 5 chance, so no number is luckier than another."],
    faq: [
      { q: "How do you play the notebook page number game?", a: "Two players split the digits into odd and even. Flip a book open: Even reads the left page, Odd the right. The last digit of your page draws the next part of that stick figure; once it has a gun and three bullets loaded, each hit shoots one of the other player's figures. Take all of theirs down to win." },
      { q: "Why does Even read the left page?", a: "In every book, left pages are even and right pages are odd. So Even reads the left page and Odd the right one, and each flip picks one of your own five characters, each exactly 1 in 5." },
      { q: "Can I play against the computer?", a: "Yes. The computer flips for itself and chooses who to shoot. On Easy it picks at random; on Normal it shoots your most dangerous character." },
      { q: "What are the house rules?", a: "Quick game gives each side three characters (1 3 5 against 0 2 4); Even's 6 and 8 and Odd's 7 and 9 waste the turn. Bonus turn lets you flip again every time you take down one of their characters." },
      { q: "Can we play Page Wars online?", a: "Yes. Tap Play online with friends, create a room and share the code. Each of you plays on your own phone." },
    ],
    related: ["tic-tac-toe", "four-in-a-row", "hold-or-roll"],
  },
  "hold-or-roll": {
    title: "Hold or Roll (Pig): Free Dice Game for Friends",
    description: "Play Hold or Roll (the dice game Pig) free with 2-4 players. Roll to build points but a 1 wipes them out. Race to 50 or 100 on one phone.",
    aka: ["Pig", "Pig dice game", "Push your luck dice game"],
    keywords: ["pig dice game", "dice game for friends", "push your luck game", "simple dice game", "family dice game", "hold or roll", "dice game for two players", "free dice game online"],
    intro:
      "Hold or Roll is the classic push-your-luck dice game known as Pig, for 2 to 4 players on one phone. On your turn, keep rolling one die and adding to your turn total. Roll a 1 and you lose the whole turn total and your turn ends. Hold at any time to bank your points into your score. It is quick to learn and hard to put down. Race to 50 for a short game or 100 for the full game.",
    howTo: [
      "Add 2 to 4 players and choose Race to 50 or Race to 100.",
      "Tap Roll. Any number from 2 to 6 is added to your turn total.",
      "Roll again to gamble for more, or tap Hold to bank your turn total and pass the turn.",
      "Roll a 1 and your turn total is lost. The first player to reach the target wins.",
    ],
    tips: ["Bank your points once your turn total reaches about 20.", "If an opponent is close to winning, take bigger risks."],
    faq: [
      { q: "How do you play the dice game Pig?", a: "Roll a die repeatedly to build a turn total. A 1 loses the turn total and ends your turn. Hold to bank the total. First to the target score wins." },
      { q: "What happens when I roll a 1?", a: "You lose everything you built up this turn and the turn passes. Points you already banked are safe." },
      { q: "What is a good Pig strategy?", a: "A common rule is to hold once your turn total reaches about 20." },
      { q: "Should I play to 50 or 100?", a: "Fifty is a quick game of a few minutes. One hundred is the traditional full-length game." },
    ],
    related: ["poker", "snakes-and-ladders", "pass-the-bomb"],
  },
};
