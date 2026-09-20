export interface Question {
  topic: string;
  q: string;
  /** First option is the correct answer; options are shuffled when a game starts. */
  a: [string, string, string, string];
}

export const questions: Question[] = [
  { topic: "Space", q: "Which is the largest planet in our solar system?", a: ["Jupiter", "Saturn", "Neptune", "Mercury"] },
  { topic: "Space", q: "Which planet is known as the Red Planet?", a: ["Mars", "Venus", "Mercury", "Jupiter"] },
  { topic: "Space", q: "Which planet is most famous for its rings?", a: ["Saturn", "Mars", "Earth", "Venus"] },
  { topic: "Geography", q: "How many continents are there?", a: ["7", "5", "6", "8"] },
  { topic: "Geography", q: "What is the capital of Japan?", a: ["Tokyo", "Kyoto", "Osaka", "Seoul"] },
  { topic: "Geography", q: "What is the capital of Australia?", a: ["Canberra", "Sydney", "Melbourne", "Perth"] },
  { topic: "Geography", q: "Which is the largest ocean?", a: ["Pacific", "Atlantic", "Indian", "Arctic"] },
  { topic: "Geography", q: "In which city is the Taj Mahal?", a: ["Agra", "Delhi", "Jaipur", "Lucknow"] },
  { topic: "Geography", q: "Which is the highest mountain above sea level?", a: ["Mount Everest", "K2", "Kilimanjaro", "Mont Blanc"] },
  { topic: "Geography", q: "Which country has the largest population today?", a: ["India", "China", "USA", "Indonesia"] },
  { topic: "Geography", q: "What is the capital of France?", a: ["Paris", "Lyon", "Marseille", "Brussels"] },
  { topic: "Science", q: "What is the chemical symbol for gold?", a: ["Au", "Ag", "Gd", "Go"] },
  { topic: "Science", q: "What is the hardest natural substance?", a: ["Diamond", "Quartz", "Steel", "Granite"] },
  { topic: "Science", q: "Which gas do plants absorb from the air?", a: ["Carbon dioxide", "Oxygen", "Nitrogen", "Helium"] },
  { topic: "Science", q: "How many bones does an adult human have?", a: ["206", "180", "250", "312"] },
  { topic: "Science", q: "At what temperature does water freeze in Celsius?", a: ["0°", "10°", "-10°", "32°"] },
  { topic: "Science", q: "Which element has the symbol O?", a: ["Oxygen", "Gold", "Osmium", "Iron"] },
  { topic: "Science", q: "Who developed the theory of relativity?", a: ["Albert Einstein", "Isaac Newton", "Nikola Tesla", "Marie Curie"] },
  { topic: "Nature", q: "What is the fastest land animal?", a: ["Cheetah", "Lion", "Horse", "Leopard"] },
  { topic: "Nature", q: "What is the largest mammal?", a: ["Blue whale", "Elephant", "Giraffe", "Hippo"] },
  { topic: "Nature", q: "Which is the largest bird, and cannot fly?", a: ["Ostrich", "Eagle", "Penguin", "Emu"] },
  { topic: "Nature", q: "What is India’s national animal?", a: ["Tiger", "Lion", "Elephant", "Leopard"] },
  { topic: "Nature", q: "How many colours are in a rainbow?", a: ["7", "5", "6", "8"] },
  { topic: "Culture", q: "Who painted the Mona Lisa?", a: ["Leonardo da Vinci", "Michelangelo", "Raphael", "Van Gogh"] },
  { topic: "Culture", q: "Who wrote the Harry Potter books?", a: ["J.K. Rowling", "Roald Dahl", "Enid Blyton", "C.S. Lewis"] },
  { topic: "Culture", q: "Who wrote Romeo and Juliet?", a: ["William Shakespeare", "Charles Dickens", "Jane Austen", "Mark Twain"] },
  { topic: "Culture", q: "Which festival is known as the festival of lights?", a: ["Diwali", "Holi", "Onam", "Baisakhi"] },
  { topic: "Culture", q: "What is the currency of the United Kingdom?", a: ["Pound sterling", "Euro", "Dollar", "Franc"] },
  { topic: "Fun & games", q: "How many players are on the pitch for one football team?", a: ["11", "9", "10", "12"] },
  { topic: "Fun & games", q: "In which sport do you hit a shuttlecock?", a: ["Badminton", "Tennis", "Squash", "Table tennis"] },
  { topic: "Maths", q: "How many sides does a hexagon have?", a: ["6", "5", "7", "8"] },
  { topic: "Maths", q: "What is the smallest prime number?", a: ["2", "1", "3", "0"] },
  { topic: "Maths", q: "How many minutes are in a day?", a: ["1440", "1200", "1240", "2400"] },
];
