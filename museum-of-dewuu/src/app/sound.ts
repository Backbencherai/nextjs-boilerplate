/* Every sound in the museum is made on the spot: no recordings, only noise, sines and the echo of
   a marble hall. */

type Ctx = AudioContext;
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: Ctx | null = null, out: GainNode, hall: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false;

function hallEcho(c: Ctx) {
  const n = Math.floor(c.sampleRate * 3.1), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let l = 0;
    for (let i = 0; i < n; i++) {
      const t = i / c.sampleRate, dark = 0.10 + 0.62 * Math.exp(-t * 2.4);          // high tones die first
      l += ((Math.random() * 2 - 1) - l) * dark;
      d[i] = l * Math.exp(-t * 2.15) * (t < 0.012 ? t / 0.012 : 1) * 1.5;
    }
    // the first walls the sound comes back from
    for (const [t, k] of [[0.019, 0.7], [0.031, -0.5], [0.047, 0.42], [0.071, 0.3], [0.103, -0.22]]) d[Math.floor((t + ch * 0.004) * c.sampleRate)] += k;
  }
  return b;
}

/** call inside a tap */
export function unlock() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext();
      const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 3; press.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.9; out.connect(press);
      const echo = ctx.createConvolver(); echo.buffer = hallEcho(ctx);
      hall = ctx.createGain(); hall.gain.value = 0.5; hall.connect(echo).connect(out);
      const n = ctx.sampleRate * 3; noise = ctx.createBuffer(1, n, ctx.sampleRate); brown = ctx.createBuffer(1, n, ctx.sampleRate);
      const a = noise.getChannelData(0), b = brown.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { a[i] = Math.random() * 2 - 1; l = (l + 0.022 * a[i]) / 1.022; b[i] = l * 3.4; }
    }
    void ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export const context = () => ctx;
export function mute(on: boolean) { muted = on; if (ctx) out.gain.setTargetAtTime(on ? 0 : 0.9, ctx.currentTime, 0.08); }

/** a gain that rises in a seconds, falls in r seconds, and goes into the hall */
function env(t: number, k: number, a: number, r: number, wet = 0.6, dry = 1) {
  const c = ctx!, g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, k), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
  if (dry) { const d = c.createGain(); d.gain.value = dry; g.connect(d).connect(out); }
  if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(hall); }
  return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, detune = 0) {
  const o = ctx!.createOscillator(); o.type = type; o.detune.value = detune;
  o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  o.connect(to); o.start(t); o.stop(t + len + 0.05);
}
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = 0.8, f2 = f, src = noise) {
  const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true;
  b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len);
  s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + 0.05);
  return b;
}
const bell = (t: number, f: number, k: number, len = 2.6, wet = 1) => { const g = env(t, k, 0.005, len, wet, 0.7); tone(t, f, g, len); const h = env(t, k * 0.3, 0.003, len * 0.4, wet, 0.7); tone(t, f * 2.76, h, len * 0.4); const i = env(t, k * 0.12, 0.002, len * 0.18, wet, 0.6); tone(t, f * 5.4, i, len * 0.2); };
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** a scale that sounds like evening: Yaman, from E flat */
const YAMAN = [63, 65, 67, 69, 70, 72, 74, 75, 77, 79, 81, 82, 84];
const beat = (t: number, k: number) => { for (const [d, f, v] of [[0, 62, 1], [0.21, 54, 0.75]]) { const g = env(t + d, k * v, 0.012, 0.26, 0.35); tone(t + d, f * 1.5, g, 0.28, "sine", f * 0.7); } };
/** a bamboo flute: breath, a little vibrato, notes that slide into each other */
function flute(t: number, notes: [number, number][], k: number) {
  const c = ctx!, total = notes.reduce((a, n) => a + n[1], 0), g = env(t, k, 0.12, total + 0.5, 1.1, 0.5), o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain();
  o.type = "triangle"; v.frequency.value = 5.2; vg.gain.value = 5; v.connect(vg).connect(o.detune);
  let at = t; for (const [m, d] of notes) { o.frequency.setTargetAtTime(midi(m), at, 0.045); at += d; }
  o.frequency.setValueAtTime(midi(notes[0][0]), t);
  const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2100; o.connect(f).connect(g);
  const br = c.createGain(); br.gain.value = 0.10; br.connect(g); hiss(t, br, total + 0.4, "bandpass", 1900, 1.4);
  o.start(t); v.start(t); o.stop(t + total + 0.7); v.stop(t + total + 0.7);
}

const S: Record<string, (t: number, k: number) => void> = {
  tap: (t, k) => { const g = env(t, 0.10 * k, 0.002, 0.05, 0.25); tone(t, 1250, g, 0.05, "sine", 800); },
  tear: (t, k) => { for (let i = 0; i < 9; i++) { const g = env(t + i * 0.042 + Math.random() * 0.02, (0.16 + Math.random() * 0.22) * k, 0.004, 0.05, 0.15); hiss(t + i * 0.042, g, 0.09, "bandpass", 2600 + Math.random() * 2600, 0.7); } },
  page: (t, k) => { for (const [d, f] of [[0, 1500], [0.09, 2600], [0.21, 1900]]) { const g = env(t + d, 0.10 * k, 0.05, 0.16, 0.2); hiss(t + d, g, 0.24, "bandpass", f, 0.6, f * 1.6); } },
  stamp: (t, k) => { const g = env(t, 0.8 * k, 0.003, 0.22, 0.5); tone(t, 130, g, 0.2, "sine", 52); const h = env(t, 0.25 * k, 0.002, 0.05, 0.4); hiss(t, h, 0.06, "lowpass", 1400); },
  pop: (t, k) => { const g = env(t, 0.22 * k, 0.004, 0.10, 0.3); tone(t, 320, g, 0.1, "sine", 760); },
  no: (t, k) => { const g = env(t, 0.14 * k, 0.01, 0.2, 0.3); tone(t, 220, g, 0.2, "triangle", 170); },
  breath: (t, k) => { const g = env(t, 0.055 * k, 1.1, 1.6, 0.8, 0.4); hiss(t, g, 2.6, "bandpass", 480, 0.9, 760); },
  rumble: (t, k) => { const g = env(t, 0.75 * k, 1.8, 3.6, 0.5); hiss(t, g, 5.4, "lowpass", 78, 0.7, 120, brown); const h = env(t, 0.30 * k, 1.6, 3.4, 0.2); tone(t, 34, h, 5, "sine", 46); },
  stone: (t, k) => { const g = env(t, 0.50 * k, 0.16, 0.8, 0.9); hiss(t, g, 1, "bandpass", 190, 1.1, 130, brown); const h = env(t + 0.72, 0.55 * k, 0.004, 0.34, 0.9); tone(t + 0.72, 88, h, 0.32, "sine", 40); },
  clunk: (t, k) => { const g = env(t, 0.55 * k, 0.002, 0.16, 1.1); tone(t, 150, g, 0.15, "square", 62); const h = env(t, 0.34 * k, 0.001, 0.025, 1.0); hiss(t, h, 0.03, "highpass", 2400); const i = env(t + 0.03, 0.045 * k, 0.05, 1.3, 0.3); tone(t + 0.03, 100, i, 1.3, "sawtooth"); },
  chain: (t, k) => { for (let i = 0; i < 16; i++) { const a = t + i * 0.058 + Math.random() * 0.03, g = env(a, 0.05 * k * (0.5 + Math.random()), 0.001, 0.07, 0.7); tone(a, 2300 + Math.random() * 2600, g, 0.07, "triangle"); } },
  whoosh: (t, k) => { const g = env(t, 0.17 * k, 0.55, 0.95, 0.8); hiss(t, g, 0.75, "bandpass", 240, 0.8, 1300); hiss(t + 0.7, g, 0.9, "bandpass", 1300, 0.8, 300); },
  thunk: (t, k) => { const g = env(t, 0.42 * k, 0.003, 0.15, 0.9); tone(t, 190, g, 0.14, "triangle", 88); const h = env(t, 0.10 * k, 0.001, 0.04, 0.8); hiss(t, h, 0.05, "bandpass", 1100); },
  glow: (t, k) => { [63, 70, 75, 79, 82].forEach((m, i) => { const g = env(t + i * 0.07, 0.050 * k, 0.55, 2.9, 1.2, 0.5); tone(t + i * 0.07, midi(m), g, 3.4); tone(t + i * 0.07, midi(m) * 2.003, g, 1.6, "sine", midi(m) * 2.003, 4); }); },
  /** one note of the scale for every picture, one higher each time */
  chime: (t, k) => { const i = Math.max(0, Math.round(k)) % YAMAN.length; bell(t, midi(YAMAN[i]), 0.20, 3.2); bell(t + 0.16, midi(YAMAN[i] + 7), 0.09, 2.6); },
  cloth: (t, k) => { const g = env(t, 0.30 * k, 0.14, 0.75, 0.5); const f = hiss(t, g, 0.95, "bandpass", 700, 0.5, 1700); f.frequency.setValueAtTime(700, t); for (let i = 0; i < 6; i++) { const a = env(t + 0.1 + i * 0.11, 0.16 * k * (1 - i * 0.12), 0.02, 0.09, 0.4); hiss(t + 0.1 + i * 0.11, a, 0.12, "lowpass", 900 + Math.random() * 500, 0.6, 400); } },
  flame: (t, k) => { const g = env(t, 0.26 * k, 0.03, 0.42, 0.6); hiss(t, g, 0.45, "highpass", 1900, 0.5, 900); const h = env(t + 0.16, 0.24 * k, 0.12, 0.9, 0.5); hiss(t + 0.16, h, 1, "lowpass", 420, 0.6, 220, brown); for (let i = 0; i < 12; i++) { const a = t + 0.4 + Math.random() * 1.6, c = env(a, 0.05 * k * Math.random(), 0.001, 0.02, 0.4); hiss(a, c, 0.02, "highpass", 3000); } },
  /** 22,000 small mirrors turn over */
  tiles: (t, k) => {
    const c = ctx!, n = Math.floor(c.sampleRate * 5.2), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < 2600; i++) { const u = Math.random() ** 0.8, at = Math.floor(u * (n - 900)), v = (0.25 + 0.75 * Math.random()) * Math.sin(u * Math.PI) ** 0.7, f = 0.35 + Math.random() * 0.5; for (let j = 0; j < 260; j++) d[at + j] += Math.sin(j * f) * Math.exp(-j / 34) * v * 0.16; } }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.42 * k; s.connect(g); g.connect(out); const w = c.createGain(); w.gain.value = 0.9; g.connect(w).connect(hall); s.start(t);
    [75, 77, 79, 82, 84, 87, 89, 91].forEach((m, i) => bell(t + 0.4 + i * 0.5, midi(m), 0.045 * k, 1.8, 1.3));
  },
  crack: (t, k) => { for (const [d, f] of [[0, 3200], [0.03, 5200], [0.055, 4100], [0.12, 6800]]) { const g = env(t + d, 0.34 * k, 0.001, 0.035, 0.5); hiss(t + d, g, 0.05, "bandpass", f, 1.6); } bell(t, 2900, 0.05 * k, 0.5, 0.6); },
  glass: (t, k) => { const g = env(t, 0.55 * k, 0.001, 0.16, 0.8); hiss(t, g, 0.2, "highpass", 2100, 0.6); const h = env(t, 0.4 * k, 0.002, 0.14, 0.6); tone(t, 240, h, 0.12, "triangle", 90); for (let i = 0; i < 46; i++) { const u = Math.random(), a = t + 0.03 + u * u * 1.5, f = 2200 + Math.random() * 5200, q = env(a, 0.055 * k * (1 - u * 0.6), 0.001, 0.05 + Math.random() * 0.18, 0.9); tone(a, f, q, 0.2, "sine"); tone(a, f * 1.62, q, 0.1, "sine"); } },
  key: (t, k) => { const g = env(t, 0.13 * k, 0.002, 0.10, 0.12); tone(t, 697, g, 0.1); tone(t, 1336, g, 0.1); },
  shutter: (t, k) => { const g = env(t, 0.4 * k, 0.001, 0.03, 0.4); hiss(t, g, 0.04, "bandpass", 2600, 0.8); const h = env(t + 0.09, 0.32 * k, 0.001, 0.045, 0.4); hiss(t + 0.09, h, 0.05, "bandpass", 1500, 0.8); },
  tick: (t, k) => bell(t, 1180, 0.16 * k, 0.22, 0.3),
  hammer: (t, k) => { for (const d of [0, 0.27, 0.52]) { const g = env(t + d, 0.4 * k, 0.001, 0.07, 0.8); tone(t + d, 420, g, 0.06, "triangle", 210); const h = env(t + d, 0.22 * k, 0.001, 0.02, 0.6); hiss(t + d, h, 0.03, "highpass", 2800); } },
  blow: (t, k) => { const g = env(t, 0.22 * k, 0.05, 0.34, 0.4); hiss(t, g, 0.4, "bandpass", 900, 0.6, 420); },
  water: (t, k) => { const g = env(t, 0.20 * k, 1.8, 6, 0.4); hiss(t, g, 7.5, "lowpass", 460, 0.6, 300, brown); for (let i = 0; i < 9; i++) { const a = t + 0.6 + Math.random() * 6, f = 420 + Math.random() * 700, d = env(a, 0.045 * k, 0.004, 0.11, 1); tone(a, f, d, 0.1, "sine", f * 1.9); } },
  rise: (t, k) => { [39, 51, 58, 63, 67, 70, 75, 79, 82].forEach((m, i) => { const g = env(t + i * 0.55, 0.042 * k, 2.4, 6.5 - i * 0.2, 1.2, 0.5); tone(t + i * 0.55, midi(m), g, 9, "sine"); tone(t + i * 0.55, midi(m), g, 9, "triangle", midi(m), 7); }); const h = env(t, 0.12 * k, 4, 5, 0.8); hiss(t, h, 9, "bandpass", 300, 0.5, 2400); },
  heart: (t, k) => beat(t, 0.85 * k),
  // what lives in the pictures
  bulbs: (t) => { for (let i = 0; i < 9; i++) bell(t + i * 0.17 + Math.random() * 0.1, midi(87 + [0, 2, 4, 7, 9][i % 5]), 0.028, 1.2, 1.2); },
  spangles: (t) => { for (let i = 0; i < 22; i++) { const a = t + i * 0.09 + Math.random() * 0.06, g = env(a, 0.026, 0.001, 0.09, 0.9); tone(a, 5200 + Math.random() * 3200, g, 0.09, "triangle"); } },
  flash: (t) => { const g = env(t, 0.24, 0.001, 0.03, 0.5); hiss(t, g, 0.04, "bandpass", 3200, 0.7); const h = env(t + 0.075, 0.20, 0.001, 0.035, 0.5); hiss(t + 0.075, h, 0.04, "bandpass", 2100, 0.7); const w = env(t + 0.1, 0.018, 0.05, 1.5, 0.4); tone(t + 0.1, 5200, w, 1.5, "sine", 9800); },
  snow: (t) => { const g = env(t, 0.085, 1.4, 3.6, 1); hiss(t, g, 5, "bandpass", 520, 2.2, 900); bell(t + 0.8, midi(63), 0.10, 5, 1.5); },
  feathers: (t) => flute(t + 0.2, [[75, 0.55], [77, 0.28], [79, 0.75], [81, 0.3], [79, 0.35], [77, 0.35], [74, 0.6], [75, 1.1]], 0.12),
  streaks: (t) => { for (const [d, p] of [[0, 1], [1.5, 0.8]]) { const g = env(t + d, 0.15 * p, 0.7, 0.9, 0.7); hiss(t + d, g, 0.75, "bandpass", 260, 0.7, 760); hiss(t + d + 0.72, g, 0.95, "bandpass", 700, 0.7, 180); } },
  hearts: (t) => { for (let i = 0; i < 3; i++) beat(t + i * 0.98, 0.42 - i * 0.09); },
  none: () => {},
};

export function play(name: string, k = 1, after = 0) {
  if (!ctx || muted || ctx.state !== "running") return;
  try { S[name]?.(ctx.currentTime + 0.012 + after, k); } catch { /* then it is quiet */ }
}
