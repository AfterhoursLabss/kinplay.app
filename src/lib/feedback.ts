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

/** A burst of filtered noise: paper rustle, pencil scratch, eraser rub. */
let noiseBuf: AudioBuffer | null = null;
function noise(at: number, dur: number, vol: number, freq: number, q = 1) {
  const c = audio();
  if (!c || getMuted()) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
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
  /** Pages riffling under a thumb, slowing down. `seconds` is roughly how long the riffle lasts. */
  riffle(seconds = 1.2) { mark(); let t = 0; for (let i = 0; i < 12; i++) { noise(t, 0.05, 0.08, 2600 + i * 90, 0.8); t += (seconds / 12) * (0.4 + (i / 11) * 1.2); } vibrate(10); },
  /** A pencil scratching a stroke on paper. */
  pencil() { mark(); noise(0, 0.22, 0.05, 5200, 2.5); noise(0.18, 0.18, 0.04, 4700, 2.5); },
  /** An angry scribble-out. */
  scribble() { mark(); for (let i = 0; i < 6; i++) noise(i * 0.09, 0.08, 0.09, 1500 + (i % 2) * 900, 1.2); vibrate([30, 30, 30]); },
  /** A cartoon "pew". */
  pew() { mark(); tone(1400, 0, 0.18, "square", 0.05, 380); vibrate(20); },
  /** A die rattling in a cupped hand, then landing. */
  dice() { mark(); for (let i = 0; i < 5; i++) noise(i * 0.07, 0.05, 0.07, 1800 + i * 260, 1.4); tone(300, 0.4, 0.07, "triangle", 0.06); vibrate([8, 30, 8]); },
  /** A soft pop, higher with each step of a chain (0 = first). */
  pop(step = 0) { mark(); const f = 300 * 2 ** (Math.min(step, 24) / 12); tone(f, 0, 0.1, "triangle", 0.07, f * 1.8); vibrate(10); },
  /** The school bell: a bright ring that fades. */
  bell() { mark(); for (let i = 0; i < 6; i++) { tone(1568, i * 0.11, 0.1, "triangle", 0.06); tone(2093, i * 0.11 + 0.05, 0.08, "sine", 0.04); } vibrate([40, 40, 40, 40, 80]); },
};
