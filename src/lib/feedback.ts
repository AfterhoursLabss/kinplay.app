/**
 * Tiny sound and haptic feedback for the games. Sounds are synthesised with the
 * Web Audio API (no asset files) and can be muted; the choice is remembered.
 * Call from event handlers only: browsers require a user gesture before audio starts.
 */
const KEY = "sound-muted";
const listeners = new Set<() => void>();

export const subscribeMuted = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};
export const getMuted = () => {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
};
export const setMuted = (muted: boolean) => {
  try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {}
  listeners.forEach((l) => l());
};

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = "sine", vol = 0.07, slideTo?: number) {
  const c = audio();
  if (!c || getMuted()) return;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

let lastGameSfx = 0;
const mark = () => { lastGameSfx = performance.now(); };
/** True right after a game sound played, so the site-wide click sound can stay quiet and not double up. */
export const gameSoundJustPlayed = () => performance.now() - lastGameSfx < 120;

const vibrate = (pattern: number | number[]) => {
  try { navigator.vibrate?.(pattern); } catch {}
};

export const sfx = {
  /** Soft click for everyday buttons and links outside game logic. Sound only, no vibration. */
  click() { tone(480, 0, 0.05, "triangle", 0.05); tone(720, 0.025, 0.05, "sine", 0.035); },
  tap() { mark(); tone(520, 0, 0.06, "triangle", 0.06); vibrate(8); },
  flip() { mark(); tone(720, 0, 0.05, "triangle", 0.05); vibrate(6); },
  select() { mark(); tone(600, 0, 0.07, "triangle", 0.06); vibrate(8); },
  correct() { mark(); tone(660, 0, 0.12); tone(880, 0.1, 0.18); vibrate(15); },
  wrong() { mark(); tone(240, 0, 0.16, "sawtooth", 0.05, 160); tone(180, 0.14, 0.22, "sawtooth", 0.05, 110); vibrate([40, 30, 40]); },
  go() { mark(); tone(880, 0, 0.14, "square", 0.05); vibrate(20); },
  win() { mark(); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.2, "triangle", 0.07)); vibrate([20, 40, 20, 40, 60]); },
  boom() { mark(); tone(140, 0, 0.5, "sawtooth", 0.09, 40); tone(90, 0, 0.6, "square", 0.06, 30); vibrate([120, 40, 200]); },
};
