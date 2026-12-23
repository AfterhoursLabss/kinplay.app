"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import { games } from "@/data/games";
import { sfx } from "@/lib/feedback";
import { CODE_LENGTH, cleanCode, connect, roomGame, withTimeout } from "@/lib/online/rooms";
import { button, input } from "@/lib/ui";
import { useOnline } from "@/lib/useOnline";

/** Home-screen shortcut into a friend's room: type the code and it opens the right game. Without internet it says what still works. */
export default function JoinRoom() {
  const online = useOnline();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join() {
    if (code.length !== CODE_LENGTH) { setError(`Room codes have ${CODE_LENGTH} characters.`); return; }
    sfx.select();
    setBusy(true); setError("");
    try {
      const id = await withTimeout(connect().then((c) => roomGame(c, code)));
      const game = games.find((g) => g.id === id);
      if (game) { router.push(`${game.href}?room=${code}`); return; }
      setError("No room with that code. Check it and try again.");
    } catch {
      setError("Couldn't reach the game server. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (!online) {
    return (
      <p role="status" className="mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-sun-soft px-4 py-3 font-semibold">
        <WifiOff size={20} className="shrink-0" aria-hidden="true" />
        You&apos;re offline. Every game still works on this device. Connect to play with friends on theirs.
      </p>
    );
  }
  return (
    <form className="mx-auto grid max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); void join(); }}>
      <label htmlFor="join-code" className="text-center text-sm font-bold uppercase tracking-wider text-muted">Got a room code?</label>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input
          id="join-code" className={`${input} text-center font-display text-xl font-extrabold uppercase tracking-[0.3em]`} value={code} maxLength={CODE_LENGTH}
          autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="CODE" onChange={(e) => setCode(cleanCode(e.target.value))}
        />
        <button type="submit" className={button("primary", "md")} disabled={busy}>{busy ? "Joining…" : "Join"}</button>
      </div>
      {error && <p role="alert" className="rounded-2xl bg-pink-soft px-4 py-3 text-center font-semibold">{error}</p>}
    </form>
  );
}
