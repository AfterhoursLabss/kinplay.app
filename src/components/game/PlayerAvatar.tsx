import Avatar from "@/components/art/Avatar";

const looks = [
  { bg: "#FFB7C5", variant: 1, skin: 1 }, { bg: "#A8D8C8", variant: 0, skin: 2 },
  { bg: "#FFD98E", variant: 2, skin: 0 }, { bg: "#C9C1FB", variant: 3, skin: 3 },
  { bg: "#FFCBA4", variant: 0, skin: 1 }, { bg: "#A8D8C8", variant: 1, skin: 0 },
  { bg: "#FFB7C5", variant: 2, skin: 2 }, { bg: "#FFD98E", variant: 3, skin: 1 },
];

/** Deterministic friendly face for player number `index`. */
export default function PlayerAvatar({ index, size = 44, className = "" }: { index: number; size?: number; className?: string }) {
  const l = looks[index % looks.length];
  return <Avatar bg={l.bg} variant={l.variant} skin={l.skin} size={size} className={className} />;
}
