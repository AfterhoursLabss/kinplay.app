const skins = ["#FFD9C2", "#F2B999", "#C98B66", "#FFE3CC"];

/** Tiny friendly face. Decorative. */
export default function Avatar({ bg, hair = "#292638", skin = 0, variant = 0, size = 44, className = "" }: {
  bg: string; hair?: string; skin?: number; variant?: number; size?: number; className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 rounded-full ${className}`}>
      <rect width="48" height="48" fill={bg} />
      <circle cx="24" cy="26" r="13" fill={skins[skin % skins.length]} />
      {variant === 0 && <path d="M10 26 a14 14 0 0 1 28 0 q-14 -8 -28 0z" fill={hair} />}
      {variant === 1 && <><circle cx="24" cy="10" r="6" fill={hair} /><path d="M10 26 a14 14 0 0 1 28 0 q-14 -9 -28 0z" fill={hair} /></>}
      {variant === 2 && <><path d="M9 34 V24 a15 15 0 0 1 30 0 v10 q-3 -12 -8 -12 h-14 q-5 0 -8 12z" fill={hair} /></>}
      {variant === 3 && <path d="M11 24 a13 13 0 0 1 26 0 q-4 -4 -13 -4 t-13 4z" fill={hair} />}
      <circle cx="19" cy="27" r="1.8" fill="#292638" /><circle cx="29" cy="27" r="1.8" fill="#292638" />
      <path d="M19.5 32 q4.5 4 9 0" stroke="#292638" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}
