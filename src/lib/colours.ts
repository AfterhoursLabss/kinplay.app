/** The six player colours shared by games where everyone picks one (Ludo, Dots and Boxes). */
export const COLOURS = ["red", "green", "yellow", "blue", "purple", "orange"] as const;
export type Colour = (typeof COLOURS)[number];
export const COLOUR_NAMES: Record<Colour, string> = { red: "Red", green: "Green", yellow: "Yellow", blue: "Blue", purple: "Purple", orange: "Orange" };

/** Piece colours. Board artwork keeps fixed fills in both themes, like the game covers. */
export const PAINT: Record<Colour, { base: string; soft: string; edge: string }> = {
  red: { base: "#F27A8A", soft: "#FFD9DF", edge: "#B94357" },
  green: { base: "#5CC497", soft: "#D2F0E2", edge: "#2C8A62" },
  yellow: { base: "#FFCB57", soft: "#FFF0C4", edge: "#C28E12" },
  blue: { base: "#67A6EE", soft: "#D6E7FC", edge: "#2F6CB5" },
  purple: { base: "#A58AF3", soft: "#E6DDFF", edge: "#6A4FC9" },
  orange: { base: "#FF9B57", soft: "#FFE1CB", edge: "#C4632A" },
};

/** The first colour nobody has. */
export const nextFree = (taken: readonly (Colour | null)[]): Colour => COLOURS.find((c) => !taken.includes(c)) ?? COLOURS[0];
