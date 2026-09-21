/** Shared class strings for buttons and surfaces. Buttons use the chunky 3D style defined in globals.css. */
const base =
  "btn-3d inline-flex items-center justify-center gap-2 rounded-2xl font-bold select-none touch-manipulation disabled:cursor-not-allowed disabled:opacity-50";

const variants = {
  primary: "bg-lav-strong text-white [--edge:var(--lav-edge)]",
  ghost: "border-2 border-line bg-card text-ink [--edge:var(--line)]",
  ink: "bg-ink text-cream [--edge:var(--muted)]",
  mint: "bg-mint text-night [--edge:var(--mint-edge)]",
  pink: "bg-pink text-night [--edge:var(--pink-edge)]",
} as const;

const sizes = {
  sm: "min-h-10 px-4 text-[15px] [--depth:3px]",
  md: "min-h-12 px-6 text-base",
  lg: "min-h-14 px-7 text-lg",
  xl: "min-h-16 px-8 text-xl [--depth:6px]",
} as const;

export const button = (variant: keyof typeof variants, size: keyof typeof sizes = "md", extra = "") =>
  `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();

export const btnPrimary = button("primary");
export const btnGhost = button("ghost");
export const panel = "rounded-[2rem] border border-line bg-card p-5 shadow-[0_2px_10px_rgba(41,38,56,0.04)] sm:p-7";
export const input =
  "min-h-12 w-full rounded-2xl border-2 border-line bg-cream px-4 text-base font-medium outline-none transition focus:border-lav-strong";
