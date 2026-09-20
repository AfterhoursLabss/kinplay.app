import Image from "next/image";

/** Logo mark (`public/logo.svg`) plus wordmark. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <Image src="/logo.svg" alt="" width={30} height={30} priority />
      Kinplay
    </span>
  );
}
