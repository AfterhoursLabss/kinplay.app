export interface WordEntry {
  /** What the crew sees. */
  word: string;
  hint: string;
  /** A close cousin of the word: what the imposter sees instead. */
  related: string;
  relatedHint: string;
}

export interface WordCategory {
  name: string;
  entries: WordEntry[];
}

const e = (word: string, hint: string, related: string, relatedHint: string): WordEntry => ({ word, hint, related, relatedHint });

export const wordCategories: WordCategory[] = [
  { name: "Food & drink", entries: [
    e("Pizza", "Round, cheesy, sliced", "Calzone", "Folded, baked, stuffed with cheese"),
    e("Ice cream", "Cold, scooped, melts fast", "Frozen yogurt", "Cold, swirled, a bit tangy"),
    e("Burger", "Stacked, grilled, held with two hands", "Sandwich", "Layered between bread"),
    e("Coffee", "Hot, bitter, morning fuel", "Tea", "Hot, steeped, calming"),
    e("Popcorn", "Crunchy, buttery, movie night", "Chips", "Crunchy, salty, snack bag"),
    e("Biryani", "Rice, spices, layered", "Pulao", "Rice, milder, one-pot"),
  ] },
  { name: "Animals", entries: [
    e("Lion", "Big cat, mane, roars", "Tiger", "Big cat, striped, solitary"),
    e("Dolphin", "Sea, clicks, jumps", "Shark", "Sea, fins, top predator"),
    e("Owl", "Night, feathers, hoots", "Bat", "Night, wings, hangs upside down"),
    e("Penguin", "Cold, waddles, black and white", "Seal", "Cold, slides on ice, whiskers"),
    e("Elephant", "Huge, trunk, never forgets", "Rhino", "Huge, horn, thick skin"),
    e("Frog", "Green, hops, croaks", "Toad", "Bumpy, hops, lives on land"),
  ] },
  { name: "Places", entries: [
    e("Beach", "Sand, waves, sunscreen", "Swimming pool", "Water, towels, lifeguard"),
    e("Library", "Quiet, shelves, borrow", "Bookstore", "Shelves, buy, cashier"),
    e("Airport", "Gates, luggage, delays", "Railway station", "Platforms, tickets, timetables"),
    e("Cinema", "Dark, big screen, snacks", "Theatre", "Stage, seats, live actors"),
    e("Hospital", "Beds, doctors, waiting room", "Clinic", "Small, appointments, check-ups"),
    e("Zoo", "Cages, keepers, families", "Aquarium", "Tanks, glass, fish"),
  ] },
  { name: "Activities", entries: [
    e("Camping", "Tent, fire, stars", "Hiking", "Trails, boots, backpack"),
    e("Karaoke", "Mic, lyrics, off-key", "Concert", "Stage, crowd, live music"),
    e("Cricket", "Bat, ball, wickets", "Baseball", "Bat, ball, bases"),
    e("Swimming", "Laps, goggles, splash", "Diving", "Board, plunge, depth"),
    e("Birthday party", "Cake, candles, gifts", "Wedding", "Vows, outfits, big celebration"),
    e("Chess", "Board, kings, checkmate", "Checkers", "Board, discs, jumps"),
  ] },
  { name: "Everyday things", entries: [
    e("Umbrella", "Rain, handle, folds", "Raincoat", "Rain, wearable, hood"),
    e("Backpack", "Straps, carries books, zips", "Suitcase", "Wheels, travel, zips"),
    e("Sunglasses", "Bright days, on your face, shades", "Glasses", "On your face, lenses, help you see"),
    e("Toothbrush", "Bristles, morning, minty", "Comb", "Teeth, hair, fits a pocket"),
    e("Mirror", "Reflects, glass, bathroom", "Window", "Glass, view, opens"),
    e("Bicycle", "Two wheels, pedals, bell", "Scooter", "Two wheels, handlebars, push off"),
  ] },
  { name: "Festivals", entries: [
    e("Diwali", "Lights, sweets, fireworks", "Holi", "Colours, water, spring"),
    e("Christmas", "Tree, gifts, December", "New Year", "Countdown, midnight, resolutions"),
    e("Eid", "Feast, new clothes, moon sighting", "Ramadan", "Fasting, dawn to dusk, month-long"),
    e("Halloween", "Costumes, candy, spooky", "Carnival", "Costumes, parades, music"),
  ] },
];

export const ALL_CATEGORIES = "Surprise me";
