import { Circle, Clover, Diamond, Flower2, Heart, Moon, Square, Star, Sun, Triangle, type LucideIcon } from "lucide-react";

/** Tile faces (a Lucide icon on a pastel tile) and board sizes, shared by both modes. */
export const faces: { Icon: LucideIcon; label: string; bg: string }[] = [
  { Icon: Star, label: "star", bg: "#FFD98E" }, { Icon: Heart, label: "heart", bg: "#FFB7C5" },
  { Icon: Circle, label: "circle", bg: "#A8D8C8" }, { Icon: Triangle, label: "triangle", bg: "#FFCBA4" },
  { Icon: Square, label: "square", bg: "#C9C1FB" }, { Icon: Diamond, label: "diamond", bg: "#A8D8C8" },
  { Icon: Moon, label: "moon", bg: "#FFD98E" }, { Icon: Clover, label: "clover", bg: "#FFB7C5" },
  { Icon: Sun, label: "sun", bg: "#FFCBA4" }, { Icon: Flower2, label: "flower", bg: "#C9C1FB" },
];
export const sizes = [
  { name: "Easy", pairs: 6, cols: "grid-cols-3" },
  { name: "Medium", pairs: 8, cols: "grid-cols-4" },
  { name: "Hard", pairs: 10, cols: "grid-cols-4" },
] as const;
