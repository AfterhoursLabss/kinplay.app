export type Level = "Easy" | "Medium" | "Hard";
export const LEVELS: readonly Level[] = ["Easy", "Medium", "Hard"];

export interface WordEntry {
  /** Stable id, used to avoid repeating a pair during a session. */
  key: string;
  /** What the crew sees. */
  word: string;
  /** Optional for custom pairs; always set for the built-in bank. */
  hint?: string;
  /** A close cousin of the word: what the imposter sees instead. */
  related: string;
  relatedHint?: string;
}

export interface WordCategory {
  name: string;
  entries: (WordEntry & { level: Level })[];
}

/** [crew word, crew hint, imposter word, imposter hint] */
type Tuple = [string, string, string, string];

/**
 * Difficulty guide:
 * - Easy: everyday words; the two words are clearly different, hints are direct.
 * - Medium: familiar words from the same family; hints are subtler.
 * - Hard: near-identical pairs; hints are deliberately vague and could fit both.
 */
function category(name: string, tiers: Record<Level, Tuple[]>): WordCategory {
  const entries = LEVELS.flatMap((level) =>
    tiers[level].map(([word, hint, related, relatedHint]) => ({
      key: `${name}|${word}|${related}`, level, word, hint, related, relatedHint,
    })),
  );
  return { name, entries };
}

export const wordCategories: WordCategory[] = [
  category("Food & drink", {
    Easy: [
      ["Pizza", "Round, cheesy, sliced", "Burger", "Stacked, grilled, held in two hands"],
      ["Coffee", "Hot, bitter, morning fuel", "Tea", "Hot, steeped, comforting"],
      ["Apple", "Crunchy, red or green, keeps the doctor away", "Banana", "Yellow, you peel it, monkeys love it"],
      ["Ice cream", "Cold, scooped, melts fast", "Chocolate", "Sweet, comes in bars, melts in warm hands"],
      ["Milk", "White, from a cow, poured on cereal", "Juice", "Sweet, squeezed from fruit, comes in cartons"],
      ["Rice", "Tiny white grains, eaten with curry", "Bread", "Baked, sliced, made into toast"],
      ["Cake", "Candles on top, birthday treat", "Biscuit", "Crunchy, dunked in tea"],
      ["Egg", "Cracks open, breakfast, white and yellow", "Potato", "Grows underground, fried or mashed"],
    ],
    Medium: [
      ["Burger", "Stacked, grilled, held in two hands", "Sandwich", "Layered between bread"],
      ["Popcorn", "Crunchy, buttery, movie night", "Chips", "Crunchy, salty, snack bag"],
      ["Pasta", "Boiled, twirled on a fork, sauce on top", "Noodles", "Boiled, slurped, comes in a bowl"],
      ["Mango", "King of fruits, sweet, orange flesh", "Papaya", "Tropical, soft, seeds in the middle"],
      ["Lassi", "Thick, cold, made from yogurt", "Milkshake", "Thick, cold, sipped with a straw"],
      ["Dosa", "Crisp, thin, folded with chutney", "Pancake", "Flat, flipped on a pan, breakfast"],
      ["Cola", "Fizzy, dark, served cold", "Lemonade", "Sour-sweet, served cold, summer drink"],
    ],
    Hard: [
      ["Latte", "Milky, smooth, art on top", "Cappuccino", "Milky, frothy, dusted with powder"],
      ["Biryani", "Rice, spices, layered", "Pulao", "Rice, milder, one-pot"],
      ["Frozen yogurt", "Cold, swirled, slightly tangy", "Gelato", "Cold, dense, scooped"],
      ["Butter", "Yellow, spreads on toast", "Margarine", "Spreads on toast, made from oil"],
      ["Jam", "Sweet, fruity, in a jar", "Marmalade", "Bitter-sweet, citrus, in a jar"],
      ["Cupcake", "Small, frosted, single serving", "Muffin", "Small, baked, single serving"],
    ],
  }),
  category("Animals", {
    Easy: [
      ["Dog", "Barks, loyal, loves fetch", "Cat", "Purrs, whiskers, naps in the sun"],
      ["Elephant", "Huge, trunk, never forgets", "Giraffe", "Tall, spotted, long neck"],
      ["Fish", "Swims, scales, gills", "Bird", "Feathers, wings, sings at dawn"],
      ["Cow", "Gives milk, says moo", "Horse", "Gallops, mane, can be ridden"],
      ["Lion", "Big cat, mane, roars", "Monkey", "Swings, climbs, loves bananas"],
      ["Duck", "Quacks, waddles, paddles", "Sheep", "Woolly, bleats, follows the flock"],
      ["Snake", "Slithers, no legs, hisses", "Frog", "Green, hops, croaks"],
    ],
    Medium: [
      ["Dolphin", "Sea, clicks, jumps", "Shark", "Sea, fins, top predator"],
      ["Owl", "Night, feathers, hoots", "Bat", "Night, wings, hangs upside down"],
      ["Penguin", "Cold, waddles, black and white", "Seal", "Cold, slides on ice, whiskers"],
      ["Cheetah", "Fastest runner, spots, savanna", "Leopard", "Spots, climbs trees, hunts at night"],
      ["Rhino", "Horn, thick skin, charges", "Hippo", "River, huge mouth, wallows"],
      ["Crow", "Black, loud, clever", "Pigeon", "Grey, coos, city streets"],
      ["Camel", "Hump, desert, carries loads", "Llama", "Wool, mountains, spits"],
      ["Butterfly", "Colourful wings, starts as a caterpillar", "Bee", "Buzzes, stripy, makes honey"],
    ],
    Hard: [
      ["Crocodile", "Long snout, sharp teeth, river or sea", "Alligator", "Broad snout, sharp teeth, river or swamp"],
      ["Turtle", "Shell, swims, slow", "Tortoise", "Shell, walks, slow"],
      ["Hare", "Long ears, sprints, lives alone", "Rabbit", "Long ears, hops, lives in burrows"],
      ["Wolf", "Howls, hunts in packs, wild", "Coyote", "Howls, hunts in small groups, wild"],
      ["Ostrich", "Huge bird, runs fast, long legs", "Emu", "Huge bird, runs fast, shaggy feathers"],
      ["Moth", "Fluttering, night, drawn to lamps", "Dragonfly", "Four wings, hovers over ponds"],
    ],
  }),
  category("Places", {
    Easy: [
      ["Beach", "Sand, waves, sunscreen", "Mountain", "Snow, peaks, climbing"],
      ["School", "Bells, classrooms, homework", "Hospital", "Doctors, beds, ambulances"],
      ["Park", "Swings, grass, picnics", "Market", "Stalls, bargaining, crowds"],
      ["Airport", "Planes, gates, luggage", "Bus stop", "Wait, timetable, shelter"],
      ["Kitchen", "Cooking, fridge, good smells", "Bedroom", "Sleeping, pillows, quiet"],
      ["Zoo", "Animals, keepers, families", "Farm", "Tractors, barns, fields"],
      ["Restaurant", "Menus, waiters, bills", "Cinema", "Dark, big screen, snacks"],
    ],
    Medium: [
      ["Library", "Quiet, shelves, borrow", "Bookstore", "Shelves, buy, cashier"],
      ["Railway station", "Platforms, tickets, timetables", "Metro station", "Escalators, tokens, underground"],
      ["Theatre", "Stage, live actors, curtain", "Circus", "Ring, tent, performers"],
      ["Swimming pool", "Water, towels, lifeguard", "Lake", "Water, boats, calm"],
      ["Museum", "Exhibits, quiet, tickets", "Art gallery", "Paintings, quiet, frames"],
      ["Supermarket", "Trolleys, aisles, billing", "Mall", "Shops, escalators, food court"],
      ["Temple", "Bells, quiet, shoes off", "Church", "Bells, pews, quiet"],
    ],
    Hard: [
      ["Village", "Small, fields, everyone knows everyone", "Town", "Bigger, main street, weekly market"],
      ["Hotel", "Rooms, reception, key cards", "Hostel", "Bunk beds, shared rooms, budget"],
      ["Stadium", "Crowds, seats, floodlights", "Arena", "Crowds, seats, indoor events"],
      ["Bakery", "Fresh bread, ovens, morning queue", "Sweet shop", "Sugary, jars, treats"],
      ["Island", "Surrounded by water, boats, small", "Peninsula", "Nearly surrounded by water, coastline, narrow"],
      ["Aquarium", "Tanks, glass, fish", "Planetarium", "Dome, dark, shows above"],
    ],
  }),
  category("Activities", {
    Easy: [
      ["Swimming", "Water, goggles, splashing", "Running", "Shoes, track, fast legs"],
      ["Singing", "Voice, tune, lyrics", "Dancing", "Moves, music, steps"],
      ["Reading", "Pages, quiet, story", "Drawing", "Pencil, paper, sketch"],
      ["Cooking", "Pans, spices, tasty smells", "Cleaning", "Broom, dust, tidy"],
      ["Sleeping", "Bed, dreams, quiet", "Walking", "Feet, steady pace, outdoors"],
      ["Fishing", "Rod, patience, river", "Sailing", "Boat, wind, water"],
      ["Shopping", "Bags, tills, bargains", "Painting", "Brushes, colour, canvas"],
    ],
    Medium: [
      ["Camping", "Tent, fire, stars", "Hiking", "Trails, boots, backpack"],
      ["Karaoke", "Mic, lyrics, off-key", "Concert", "Stage, crowd, live music"],
      ["Yoga", "Stretching, mat, calm breathing", "Gym", "Weights, treadmill, sweat"],
      ["Gardening", "Soil, seeds, watering", "Farming", "Crops, tractors, harvest"],
      ["Picnic", "Blanket, basket, outdoors", "Barbecue", "Grill, smoke, sausages"],
      ["Photography", "Camera, frames, lighting", "Filmmaking", "Scripts, cameras, editing"],
    ],
    Hard: [
      ["Diving", "Board, plunge, depth", "Snorkelling", "Mask, shallow water, fish watching"],
      ["Jogging", "Steady pace, morning, park", "Sprinting", "All-out speed, short, track"],
      ["Knitting", "Wool, needles, scarves", "Crocheting", "Wool, a single hook, blankets"],
      ["Skiing", "Snow, poles, downhill", "Snowboarding", "Snow, one board, downhill"],
      ["Meditation", "Quiet, breathing, eyes closed", "Napping", "Quiet, eyes closed, short"],
      ["Baking", "Oven, flour, sweet smells", "Roasting", "Oven, heat, savoury smells"],
    ],
  }),
  category("Everyday things", {
    Easy: [
      ["Umbrella", "Rain, handle, folds", "Hat", "Head, brim, sunny days"],
      ["Phone", "Screen, calls, pocket", "Watch", "Wrist, tells the time, strap"],
      ["Shoes", "Laces, feet, come in pairs", "Socks", "Feet, soft, come in pairs"],
      ["Chair", "Four legs, you sit on it", "Table", "Four legs, meals happen on it"],
      ["Spoon", "Scoop, soup, metal", "Fork", "Prongs, spears food"],
      ["Clock", "Ticks, hands, numbers", "Calendar", "Dates, months, hangs on a wall"],
      ["Key", "Metal, opens doors", "Wallet", "Holds cards and cash, pocket"],
    ],
    Medium: [
      ["Backpack", "Straps, carries books, zips", "Suitcase", "Wheels, travel, zips"],
      ["Sunglasses", "Bright days, on your face, shades", "Glasses", "On your face, lenses, help you see"],
      ["Toothbrush", "Bristles, morning, minty", "Comb", "Teeth, hair, fits a pocket"],
      ["Mirror", "Reflects, glass, bathroom", "Window", "Glass, view, opens"],
      ["Bicycle", "Two wheels, pedals, bell", "Scooter", "Two wheels, handlebars, push off"],
      ["Pillow", "Soft, head, bed", "Cushion", "Soft, sofa, decorative"],
      ["Candle", "Wax, flame, wick", "Lamp", "Light, switch, bulb"],
      ["Fan", "Blades, breeze, summer", "Air conditioner", "Cold air, remote, summer"],
    ],
    Hard: [
      ["Pencil", "Graphite, erasable, sharpened", "Crayon", "Wax, colourful, chunky"],
      ["Escalator", "Moving stairs, malls", "Elevator", "A box that rises, buttons"],
      ["Fridge", "Cold, food storage, hums", "Freezer", "Very cold, ice, frost"],
      ["Laptop", "Portable, keyboard, screen", "Tablet", "Portable, touch screen, no keyboard"],
      ["Kettle", "Boils water, spout, handle", "Teapot", "Pours tea, spout, handle"],
      ["Rug", "Floor, soft, patterned", "Carpet", "Floor, fitted, wall to wall"],
    ],
  }),
  category("Festivals & celebrations", {
    Easy: [
      ["Diwali", "Lights, sweets, fireworks", "Holi", "Colours, water, spring"],
      ["Christmas", "Tree, gifts, December", "New Year", "Countdown, midnight, resolutions"],
      ["Birthday party", "Cake, candles, gifts", "Wedding", "Vows, outfits, big celebration"],
      ["Halloween", "Costumes, candy, spooky", "Carnival", "Costumes, parades, music"],
      ["Easter", "Eggs, bunnies, spring", "Thanksgiving", "Turkey, gratitude, family dinner"],
      ["Valentine’s Day", "Hearts, roses, cards", "Mother’s Day", "Flowers, cards, saying thanks"],
    ],
    Medium: [
      ["Onam", "Flower carpets, feast on banana leaf, Kerala", "Pongal", "Harvest, sweet rice, Tamil Nadu"],
      ["Navratri", "Nine nights, garba, dancing", "Durga Puja", "Idols, pandals, Bengal"],
      ["Ganesh Chaturthi", "Elephant-headed god, modaks, immersion", "Janmashtami", "Krishna’s birthday, dahi handi, midnight"],
      ["Eid", "Feast, new clothes, moon sighting", "Ramadan", "Fasting, dawn to dusk, month-long"],
      ["Lohri", "Bonfire, popcorn, winter", "Makar Sankranti", "Kites, sesame sweets, January"],
      ["Independence Day", "Flag hoisting, speeches, freedom", "Republic Day", "Grand parade, constitution, tableaux"],
    ],
    Hard: [
      ["Dussehra", "Effigy burning, good over evil, Ravana", "Diwali night", "Lamps, homecoming of Rama, fireworks"],
      ["Christmas Eve", "The night before, stockings, carols", "Christmas Day", "Gifts opened, feast, morning"],
      ["New Year’s Eve", "Countdown, parties, midnight", "New Year’s Day", "Resolutions, quiet morning, fresh start"],
      ["Wedding reception", "Dinner, speeches, dancing", "Engagement party", "Ring, announcement, family gathering"],
      ["Baisakhi", "Harvest, bhangra, April", "Bihu", "Harvest, dance, Assam"],
    ],
  }),
  category("Sports & games", {
    Easy: [
      ["Cricket", "Bat, ball, wickets", "Football", "Goals, pitch, kicking"],
      ["Chess", "Board, kings, checkmate", "Ludo", "Dice, tokens, race home"],
      ["Basketball", "Hoops, dribbling, tall players", "Tennis", "Racket, net, courts"],
      ["Badminton", "Shuttlecock, net, racket", "Table tennis", "Small bat, table, tiny ball"],
      ["Hockey", "Sticks, goals, field", "Golf", "Clubs, holes, green"],
      ["Kabaddi", "Chanting, tag, mat", "Kho-kho", "Chasing, sitting rows, tag"],
      ["Snakes and ladders", "Dice, climb, slide", "Carrom", "Striker, coins, board"],
    ],
    Medium: [
      ["Baseball", "Bat, ball, bases", "Softball", "Bat, bigger ball, bases"],
      ["Volleyball", "Net, spike, six players", "Handball", "Goal, throw, seven players"],
      ["Boxing", "Gloves, ring, rounds", "Wrestling", "Mat, grappling, holds"],
      ["Archery", "Bow, arrow, target", "Darts", "Board, throws, bullseye"],
      ["Skateboarding", "Deck, tricks, ramps", "Rollerblading", "Wheels in a line, boots, glide"],
      ["Rugby", "Oval ball, tackles, scrums", "American football", "Helmets, touchdowns, oval ball"],
      ["Cycling", "Pedals, road race, helmet", "Motor racing", "Engines, circuits, pit stops"],
    ],
    Hard: [
      ["Snooker", "Cues, big table, red balls", "Pool", "Cues, smaller table, striped balls"],
      ["Squash", "Walled court, small rubber ball, racket", "Racquetball", "Walled court, bigger ball, racket"],
      ["Marathon", "Long road race, endurance, medal", "Half marathon", "Long road race, half the distance, medal"],
      ["Rowing", "Oars, boat, teamwork", "Canoeing", "Paddle, boat, teamwork"],
      ["Judo", "Throws, white uniform, belts", "Karate", "Strikes, white uniform, belts"],
      ["Golf", "Clubs, holes, greens", "Mini golf", "Putter, windmills, small course"],
    ],
  }),
  category("Jobs & school", {
    Easy: [
      ["Doctor", "White coat, stethoscope, check-ups", "Nurse", "Cares for patients, uniform, ward"],
      ["Teacher", "Chalk, lessons, marks", "Student", "Books, school bag, homework"],
      ["Chef", "Kitchen, tall hat, recipes", "Waiter", "Serves, notepad, tips"],
      ["Pilot", "Cockpit, planes, uniform", "Bus driver", "Steering wheel, roads, routes"],
      ["Farmer", "Fields, tractor, harvest", "Fisherman", "Nets, boats, sea"],
      ["Police officer", "Uniform, sirens, keeps order", "Firefighter", "Hose, siren, rescues"],
      ["Singer", "Mic, songs, stage", "Actor", "Scripts, roles, screen"],
    ],
    Medium: [
      ["Scientist", "Lab, experiments, discoveries", "Engineer", "Builds, designs, solves problems"],
      ["Lawyer", "Court, arguments, cases", "Judge", "Court, gavel, decisions"],
      ["Dentist", "Teeth, drills, waiting room", "Optician", "Eyes, tests, glasses"],
      ["Journalist", "News, interviews, deadlines", "Author", "Books, writing, imagination"],
      ["Architect", "Blueprints, buildings, designs", "Interior designer", "Rooms, colours, furniture"],
      ["Carpenter", "Wood, saws, furniture", "Plumber", "Pipes, wrenches, leaks"],
      ["Electrician", "Wires, circuits, sockets", "Mechanic", "Engines, spanners, garage"],
    ],
    Hard: [
      ["Professor", "University, lectures, research", "Lecturer", "University, lectures, classes"],
      ["Accountant", "Numbers, taxes, spreadsheets", "Banker", "Money, loans, counters"],
      ["Film director", "Says action, sets, vision", "Film producer", "Budgets, deals, sets"],
      ["Referee", "Whistle, rules, decisions", "Umpire", "Signals, rules, decisions"],
      ["Surgeon", "Operating theatre, precise, masks", "Physician", "Clinic, consults, prescribes"],
      ["Barista", "Coffee art, machines, mornings", "Bartender", "Drinks, shaker, evenings"],
    ],
  }),
];

export const ALL_CATEGORIES = "Surprise me";
export const CUSTOM_CATEGORY = "Custom words";

/** Built-in pairs for a category ("Surprise me" = all) at one difficulty. */
export function builtInPool(categoryName: string, level: Level): WordEntry[] {
  return wordCategories
    .filter((c) => categoryName === ALL_CATEGORIES || c.name === categoryName)
    .flatMap((c) => c.entries.filter((e) => e.level === level));
}
