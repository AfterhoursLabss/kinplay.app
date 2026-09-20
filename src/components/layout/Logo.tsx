export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="11" cy="15" r="9" fill="#8B7CF6" /><circle cx="19" cy="15" r="9" fill="#FFB7C5" opacity=".9" />
        <circle cx="15" cy="15" r="3" fill="#292638" />
      </svg>
      Kinplay
    </span>
  );
}
