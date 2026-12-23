/**
 * Hangman's words. A word's level comes from its length (see `levelOf` in engine.ts), so a new word only
 * needs to go in the right category. Rules, checked by engine.test.ts: suitable for children, only A to Z
 * plus spaces and hyphens, no word twice, and at least 8 words per category and level.
 */
const list = (s: string) => s.split(",").map((w) => w.trim());

export const WORDS = {
  Animals: list(`Cat, Dog, Cow, Lion, Bear, Tiger, Zebra, Horse, Goat, Wolf, Deer, Panda, Camel, Mouse, Sheep, Koala,
    Rabbit, Monkey, Giraffe, Elephant, Kangaroo, Dolphin, Squirrel, Hamster, Leopard, Buffalo, Cheetah, Hedgehog,
    Crocodile, Chimpanzee, Rhinoceros, Hippopotamus, Polar bear, Porcupine, Orangutan, Guinea pig, Wolverine, Armadillo`),
  Birds: list(`Owl, Hen, Duck, Crow, Swan, Eagle, Robin, Dove, Goose, Emu, Kiwi, Stork,
    Parrot, Peacock, Penguin, Sparrow, Pigeon, Ostrich, Flamingo, Pelican, Toucan, Seagull, Falcon,
    Woodpecker, Kingfisher, Hummingbird, Nightingale, Blackbird, Albatross, Cockatiel, Sandpiper, Guinea fowl, Goldfinch, Roadrunner`),
  "Fruits and vegetables": list(`Apple, Mango, Grape, Pear, Plum, Lemon, Peach, Onion, Peas, Corn, Beans, Guava,
    Banana, Papaya, Tomato, Potato, Carrot, Cabbage, Pumpkin, Spinach, Broccoli, Cucumber, Avocado, Apricot,
    Pineapple, Strawberry, Watermelon, Blueberry, Raspberry, Cauliflower, Sweet potato, Pomegranate, Green beans, Passion fruit, Asparagus, Dragon fruit`),
  Food: list(`Rice, Soup, Bread, Pizza, Pasta, Cake, Taco, Curry, Honey, Egg, Dosa, Toast,
    Burger, Noodles, Pancake, Samosa, Popcorn, Omelette, Biscuit, Sausage, Porridge, Pudding, Waffle, Biryani,
    Chocolate, Ice cream, Spaghetti, Fried rice, Sandwiches, Mashed potato, Cheesecake, Milkshake, Croissant, French fries, Gingerbread, Butterscotch`),
  Countries: list(`India, China, Japan, Nepal, Egypt, Italy, Spain, Kenya, Peru, Cuba, Qatar, Chile, Ghana,
    Brazil, France, Germany, Canada, Mexico, Norway, Sweden, Thailand, Portugal, Malaysia, Ireland, Pakistan, Sri Lanka,
    Australia, Singapore, Indonesia, Argentina, Bangladesh, New Zealand, South Africa, Switzerland, United Kingdom, Madagascar, Philippines, Afghanistan, Saudi Arabia`),
  Cities: list(`Paris, Rome, Delhi, Tokyo, Dubai, Milan, Cairo, Seoul, Lima, Oslo, Miami, Kochi, Surat,
    London, Mumbai, Chennai, Sydney, Berlin, Madrid, New York, Toronto, Bangkok, Kolkata, Istanbul, Budapest, Shanghai,
    Bangalore, Hyderabad, Barcelona, Amsterdam, Melbourne, Los Angeles, San Francisco, Copenhagen, Edinburgh, Alexandria, Johannesburg, Coimbatore`),
  Movies: list(`Moana, Coco, Cars, Brave, Bambi, Dumbo, Mulan, Shrek, Bolt, Luca, Rio, Sing, Elf,
    Frozen, Aladdin, Tangled, Encanto, Tarzan, Toy Story, Zootopia, Peter Pan, Matilda, Hercules, Robots, Home Alone,
    Finding Nemo, The Lion King, Kung Fu Panda, Monsters Inc, Inside Out, Pinocchio, Cinderella, Ratatouille, The Jungle Book, Paddington, Happy Feet, Sleeping Beauty, Mary Poppins`),
  Sports: list(`Golf, Judo, Rugby, Polo, Chess, Darts, Yoga, Relay, Rowing, Kho-kho, Luge, Sumo,
    Cricket, Hockey, Tennis, Boxing, Karate, Cycling, Archery, Swimming, Football, Baseball, Softball, Kabaddi, Fencing, Sailing,
    Badminton, Basketball, Volleyball, Gymnastics, Table tennis, Wrestling, Ice skating, Parasailing, Pole vault, Skateboarding, Weightlifting, Horse riding`),
  Nature: list(`Tree, Rain, River, Leaf, Snow, Ocean, Cloud, Beach, Lake, Wind, Hill, Grass, Stone,
    Forest, Flower, Island, Desert, Rainbow, Volcano, Thunder, Glacier, Sunshine, Mountain, Seashore, Meadow, Blossom,
    Waterfall, Lightning, Rainforest, Coral reef, Sunflower, Snowflake, Earthquake, Hailstorm, Hot spring, Riverbank, Autumn leaf`),
  Space: list(`Sun, Moon, Star, Mars, Earth, Venus, Pluto, Orbit, Comet, Alien, Titan,
    Saturn, Jupiter, Mercury, Uranus, Neptune, Rocket, Galaxy, Asteroid, Eclipse, Universe, Gravity, Meteor, Milky Way,
    Astronaut, Telescope, Satellite, Space station, Black hole, Spaceship, Solar system, Constellation, Atmosphere, Moon landing, Observatory, Shooting star`),
  Vehicles: list(`Bus, Van, Train, Truck, Boat, Ship, Tram, Bike, Taxi, Jeep, Plane, Canoe, Car,
    Tractor, Scooter, Minibus, Bicycle, Airplane, Fire truck, Cable car, Trolley, Tricycle, Ferry boat, Dump truck, Caravan, Gondola, Carriage,
    Ambulance, Motorcycle, Helicopter, Submarine, Speedboat, Bulldozer, Police car, Auto rickshaw, Hovercraft, Steam engine, Double decker bus, Hot air balloon`),
  Jobs: list(`Chef, Nurse, Pilot, Baker, Actor, Vet, Judge, Poet, Tutor, Coach, Clown, Tailor,
    Doctor, Teacher, Farmer, Dentist, Painter, Plumber, Engineer, Gardener, Lawyer, Dancer, Mechanic, Musician, Builder, Postman,
    Scientist, Carpenter, Librarian, Firefighter, Electrician, Photographer, Shopkeeper, Pharmacist, Accountant, Hairdresser, Zookeeper, Bus driver, Police officer`),
  School: list(`Pen, Book, Desk, Chalk, Class, Ruler, Paper, Bell, Exam, Board, Maths, Glue, Atlas,
    Pencil, Eraser, Crayon, Library, Science, History, Lesson, Student, Homework, Notebook, Computer, Spelling, Lunch box, Geometry,
    Classroom, Blackboard, Playground, Dictionary, Schoolbag, Geography, Sharpener, Calculator, Headteacher, Timetable, Art lesson, Report card`),
  "Household items": list(`Bed, Lamp, Chair, Table, Spoon, Fork, Sofa, Clock, Towel, Soap, Plate, Broom, Fan, Cup,
    Mirror, Pillow, Bucket, Curtain, Blanket, Cushion, Kettle, Toaster, Wardrobe, Cupboard, Candle, Teapot, Doormat,
    Television, Toothbrush, Refrigerator, Coffee table, Bookshelf, Frying pan, Microwave, Lampshade, Hairbrush, Alarm clock, Coat hanger, Dishwasher, Rocking chair`),
  "Body parts": list(`Arm, Leg, Hand, Foot, Nose, Ear, Eye, Knee, Mouth, Chin, Elbow, Thumb, Heart, Brain,
    Finger, Stomach, Shoulder, Tongue, Eyebrow, Eyelash, Forehead, Muscle, Kneecap, Eyelid, Throat, Nostril,
    Fingernail, Index finger, Little finger, Funny bone, Collarbone, Fingertip, Shoulder blade, Intestine, Heartbeat, Bloodstream, Voice box`),
  "Musical instruments": list(`Drum, Harp, Flute, Piano, Tabla, Viola, Cello, Gong, Bugle, Organ, Banjo, Sitar, Lute,
    Guitar, Violin, Trumpet, Bagpipe, Ukulele, Cymbals, Ocarina, Bassoon, Triangle, Clarinet, Trombone, Recorder, Mandolin, Maracas,
    Saxophone, Xylophone, Harmonica, Accordion, Tambourine, Double bass, French horn, Electric guitar, Steel drums, Glockenspiel, Grand piano, Harmonium, Bass guitar`),
} as const satisfies Record<string, readonly string[]>;

export type Category = keyof typeof WORDS;
export const CATEGORIES = Object.keys(WORDS) as Category[];
