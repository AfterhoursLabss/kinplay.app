/** Words to draw: child-friendly, easy to picture, grouped by category (docs/games/scribble.md). No word may appear twice. */
export const WORDS = {
  Animals: ["cat", "dog", "elephant", "lion", "tiger", "monkey", "giraffe", "zebra", "rabbit", "horse", "cow", "goat", "sheep", "pig", "camel", "bear", "panda", "kangaroo", "fox", "deer", "squirrel", "mouse", "hedgehog", "bat", "crocodile", "snake", "tortoise", "frog", "lizard", "dinosaur"],
  "Birds and sea life": ["parrot", "peacock", "owl", "duck", "penguin", "crow", "flamingo", "eagle", "hen", "swan", "fish", "shark", "whale", "dolphin", "octopus", "crab", "starfish", "jellyfish", "seahorse", "snail"],
  Insects: ["butterfly", "bee", "ant", "spider", "ladybird", "mosquito", "caterpillar", "grasshopper", "dragonfly", "scorpion"],
  "Food and drink": ["pizza", "burger", "sandwich", "ice cream", "cake", "cupcake", "biscuit", "chocolate", "popcorn", "noodles", "egg", "bread", "cheese", "samosa", "dosa", "idli", "jalebi", "laddu", "chapati", "biryani", "lollipop", "doughnut", "honey", "soup", "milkshake", "tea", "pancake", "salad"],
  "Fruit and vegetables": ["apple", "banana", "mango", "grapes", "orange", "watermelon", "pineapple", "strawberry", "cherry", "coconut", "papaya", "lemon", "pear", "carrot", "potato", "tomato", "onion", "corn", "pumpkin", "chilli", "mushroom", "cabbage", "peas", "brinjal", "cucumber"],
  "At home": ["chair", "table", "bed", "lamp", "clock", "door", "window", "key", "lock", "mirror", "pillow", "blanket", "sofa", "television", "fan", "fridge", "candle", "bucket", "broom", "spoon", "fork", "plate", "cup", "bottle", "kettle", "pressure cooker", "toothbrush", "soap", "comb", "umbrella", "stairs", "bathtub"],
  "School and work": ["pencil", "book", "school bag", "ruler", "scissors", "eraser", "blackboard", "computer", "keyboard", "globe", "paintbrush", "glue", "notebook", "calculator", "envelope", "stamp", "map", "microscope", "magnet", "newspaper"],
  Clothes: ["shirt", "trousers", "sock", "shoe", "hat", "cap", "glove", "scarf", "dress", "sari", "turban", "belt", "glasses", "watch", "ring", "necklace", "crown", "button", "pocket", "slippers", "raincoat", "tie"],
  "Getting around": ["car", "bus", "bicycle", "motorbike", "train", "aeroplane", "helicopter", "boat", "ship", "rocket", "auto rickshaw", "tractor", "truck", "ambulance", "fire engine", "submarine", "hot air balloon", "bullock cart", "skateboard", "parachute", "traffic light"],
  Places: ["house", "castle", "temple", "bridge", "beach", "island", "mountain", "volcano", "waterfall", "river", "desert", "forest", "farm", "tent", "hospital", "lighthouse", "igloo", "windmill", "swimming pool", "playground", "Taj Mahal", "pyramid", "zoo", "well"],
  "Sky and nature": ["sun", "moon", "star", "cloud", "rainbow", "rain", "lightning", "snowman", "tree", "flower", "leaf", "cactus", "rose", "sunflower", "lotus", "nest", "feather", "shell", "fire", "planet", "tornado", "palm tree", "rock"],
  "Sport and play": ["cricket bat", "football", "basketball", "tennis racket", "badminton", "chess", "carrom", "kite", "marbles", "spinning top", "swing", "slide", "seesaw", "skipping rope", "teddy bear", "doll", "puzzle", "dice", "trophy", "medal", "balloon", "yoyo", "bowling", "surfing", "karate"],
  Music: ["guitar", "drum", "piano", "flute", "violin", "trumpet", "tabla", "microphone", "headphones", "bell", "radio"],
  "People and stories": ["king", "queen", "princess", "pirate", "robot", "astronaut", "doctor", "farmer", "chef", "police officer", "clown", "magician", "superhero", "mermaid", "dragon", "unicorn", "ghost", "witch", "fairy", "giant", "scarecrow", "baby", "ninja"],
  "Actions": ["sleeping", "running", "dancing", "swimming", "cooking", "fishing", "crying", "laughing", "reading", "singing", "climbing", "jumping", "sneezing", "brushing teeth"],
  "Festivals and fun": ["gift", "firecracker", "diya", "rangoli", "lantern", "Christmas tree", "Santa Claus", "Easter egg", "party hat", "ferris wheel", "circus", "camera", "treasure chest", "sandcastle", "flag", "bow and arrow", "bubble"],
  "Body": ["eye", "nose", "ear", "hand", "foot", "tooth", "moustache", "beard", "skeleton", "heart", "tongue", "muscle"],
} as const;

export interface Word { word: string; category: string }
export const ALL_WORDS: readonly Word[] = Object.entries(WORDS).flatMap(([category, words]) => words.map((word) => ({ word, category })));
