// Little sounds, made on the spot with Web Audio (no files): a camera shutter,
// a page turning, a pop, a chime, the taps and pings of the OS.
// They play while Settings → Sounds is on (the OS calls setSfx).

type W = { __usSfx?: boolean; webkitAudioContext?: typeof AudioContext };
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as W).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext) {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

/** the OS says whether sound is on */
export const setSfx = (on: boolean) => {
  (window as unknown as W).__usSfx = on;
};
const allowed = (force?: boolean) => force || (typeof window !== "undefined" && (window as unknown as W).__usSfx === true);

function burst(c: AudioContext, at: number, dur: number, type: BiquadFilterType, f0: number, f1: number, vol: number, q = 1) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, at);
  filter.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(at, Math.random() * 0.5, dur + 0.05);
}

function tone(c: AudioContext, at: number, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur * 0.6);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.05);
}

export const sfx = {
  /** wax seal cracking */
  crack(force?: boolean) {
    const c = allowed(force) && audio();
    if (!c) return;
    const t = c.currentTime;
    burst(c, t, 0.07, "highpass", 2500, 1200, 0.5, 0.7);
    burst(c, t + 0.05, 0.12, "bandpass", 1400, 500, 0.35, 1.2);
  },
  /** camera shutter: click, clack */
  shutter() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    burst(c, t, 0.045, "bandpass", 3800, 2500, 0.55, 1.5);
    burst(c, t + 0.07, 0.06, "bandpass", 2200, 1400, 0.45, 1.5);
  },
  /** countdown beep */
  beep(high = false) {
    const c = allowed() && audio();
    if (!c) return;
    tone(c, c.currentTime, high ? 1320 : 880, high ? 1320 : 880, 0.12, 0.12, "triangle");
  },
  /** a pen on paper: a few quick scratches */
  pen() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    for (let i = 0; i < 9; i++) burst(c, t + i * 0.17 + Math.random() * 0.05, 0.1 + Math.random() * 0.08, "bandpass", 3200 + Math.random() * 1400, 2400 + Math.random() * 1600, 0.05 + Math.random() * 0.035, 0.9);
  },
  /** a page turning: a soft filtered swish */
  page() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    burst(c, t, 0.28, "bandpass", 900, 3200, 0.16, 0.8);
    burst(c, t + 0.16, 0.12, "lowpass", 2400, 600, 0.1);
  },
  /** paper heart popping out of the jar */
  pop() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 380, 980, 0.14, 0.22);
    burst(c, t, 0.05, "highpass", 3000, 2000, 0.12);
  },
  /** whoosh of something flying */
  whoosh() {
    const c = allowed() && audio();
    if (!c) return;
    burst(c, c.currentTime, 0.45, "bandpass", 400, 2600, 0.12, 0.6);
  },
  /** a little two-note chime */
  chime() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    [1318.5, 1975.5, 2637].forEach((f, i) => tone(c, t + i * 0.11, f, f, 1.2, 0.09 - i * 0.02));
  },
  /** a tiny tick (for flipping a card) */
  tick() {
    const c = allowed() && audio();
    if (!c) return;
    burst(c, c.currentTime, 0.05, "bandpass", 2000, 1500, 0.25, 2);
  },
  /** the softest click, for opening things */
  tap() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 1400, 900, 0.05, 0.05, "triangle");
    burst(c, t, 0.025, "highpass", 5000, 4000, 0.05);
  },
  /** a notification: two warm notes */
  ping() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 1046.5, 1046.5, 0.5, 0.09);
    tone(c, t + 0.12, 1568, 1568, 0.7, 0.07);
  },
  /** unlocking: a rising little arpeggio */
  unlock(force?: boolean) {
    const c = allowed(force) && audio();
    if (!c) return;
    const t = c.currentTime;
    [784, 988, 1175, 1568].forEach((f, i) => tone(c, t + i * 0.07, f, f, 0.9, 0.07));
  },
  /** locking: one soft low click */
  lock() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    tone(c, t, 420, 260, 0.12, 0.12, "triangle");
    burst(c, t, 0.04, "bandpass", 1800, 900, 0.12, 1.5);
  },
  /** something worth celebrating */
  success() {
    const c = allowed() && audio();
    if (!c) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, t + i * 0.09, f, f, 1, 0.08));
  },
};
