/* Everything one hears in this world is made on the spot, and nearly all of it is wood: bars that are struck, pegs that click
   into their holes, a ball that rolls over paper. Every tone belongs to one scale (D, E, F sharp, A, B), so nothing can be wrong. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false; const LOUD = 1.05, rnd = (a = 0, b = 1) => a + (b - a) * Math.random();

/** a room with wooden walls and a window: short, warm, a few early answers */
function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 1.5), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; l += (Math.random() * 2 - 1 - l) * (.07 + .5 * Math.exp(-t * 5)); d[i] = l * Math.exp(-t * 4.4) * Math.min(1, t / .006); } for (const [t, k] of [[.007, .5], [.012, -.36], [.019, .3], [.027, -.2], [.041, .13]]) d[Math.floor(c.sampleRate * (t + ch * .0017))] += k; } return b;
}
/** nothing is ever louder than a phone can bear: what is too much gets round shoulders instead of a cut */
function round(c: AudioContext) { const less = c.createGain(), w = c.createWaveShaper(), n = 1025, y = new Float32Array(n); less.gain.value = .25; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); y[i] = Math.sign(x) * (a < .55 ? a : .55 + .40 * Math.tanh((a - .55) / .40)); } w.curve = y; less.connect(w).connect(c.destination); return less; }
/** call inside a tap */
export function unlock() {
  try {
    const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -13; press.ratio.value = 3.5; press.release.value = .22; press.connect(round(ctx));
      out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(press); const e = ctx.createConvolver(); e.buffer = echo(ctx); far = ctx.createGain(); far.gain.value = .55; far.connect(e).connect(out);
      const len = ctx.sampleRate * 3; noise = ctx.createBuffer(1, len, ctx.sampleRate); brown = ctx.createBuffer(1, len, ctx.sampleRate); const a = noise.getChannelData(0), b = brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { a[i] = Math.random() * 2 - 1; l = (l + .022 * a[i]) / 1.022; b[i] = l * 3.4; }
      always();
    }
    void ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
let nap = 0;
/** nobody is looking: the sounds fall asleep a moment later, and wake up together with her */
export function sleep(gone: boolean) { clearTimeout(nap); if (!ctx) return; if (gone) nap = window.setTimeout(() => { if (document.hidden) void ctx?.suspend().catch(() => {}); }, 900); else void ctx.resume().catch(() => {}); }
/** as soon as something can be heard */
export const heard = (f: () => void) => { if (!ctx) return; if (ctx.state === "running") f(); else void ctx.resume().then(f).catch(() => {}); };
export function mute(on: boolean) { muted = on; if (ctx) out.gain.setTargetAtTime(on ? 0 : LOUD, ctx.currentTime, .08); }
/** the clock of everything that plays by itself, or null while nothing can be heard */
export const clock = () => (ctx && ctx.state === "running" ? ctx.currentTime : null);

/** a gain that rises in a seconds and falls in r seconds. side: -1 left, 1 right */
function env(t: number, k: number, a: number, r: number, wet = .4, dry = 1, side = 0, to: GainNode | null = null) {
  const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, k), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r); let from: AudioNode = g; if (side && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, side)); g.connect(p); from = p; }
  if (to) { from.connect(to); return g; } if (dry) { if (dry === 1) from.connect(out); else { const d = c.createGain(); d.gain.value = dry; from.connect(d).connect(out); } } if (wet) { const w = c.createGain(); w.gain.value = wet; from.connect(w).connect(far); } return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, slide = len) { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + slide); o.connect(to); o.start(t); o.stop(t + len + .04); return o; }
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = .8, f2 = f, src = noise) { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + .04); return b; }
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** a bar of wood that is struck by a soft stick, with a pipe below it: a marimba */
export function bar(t: number, m: number, k: number, side = 0, wet = .45, to: GainNode | null = null) { if (!ctx) return; const f = midi(m), len = Math.min(1.5, .16 + 105 / f); tone(t, f, env(t, k, .002, len, wet, 1, side, to), len); if (f * 3.93 < 9000) tone(t, f * 3.93, env(t, k * .26, .001, len * .22, wet, 1, side, to), len * .24); if (f < 700) tone(t, f * 9.2, env(t, k * .05, .001, .03, wet, 1, side, to), .04); hiss(t, env(t, k * .24, .001, .009, wet, 1, side, to), .012, "bandpass", Math.min(5200, f * 4), .9); }
/** a hollow block */
const block = (t: number, f: number, k: number, side = 0, wet = .35) => { tone(t, f * 1.06, env(t, k, .001, .055, wet, 1, side), .06, "sine", f, .02); tone(t, f * 1.51, env(t, k * .46, .001, .032, wet, 1, side), .035); hiss(t, env(t, k * .55, .001, .008, wet, 1, side), .01, "bandpass", f * 2.4, 1.1); };
/** a heavy piece of wood on a table */
const thud = (t: number, k: number, f = 120, side = 0) => { tone(t, f * 1.5, env(t, k, .002, .10, .3, 1, side), .11, "sine", f, .05); hiss(t, env(t, k * .55, .001, .03, .3, 1, side), .035, "lowpass", 900, .7, 300); };
/** a small bell of brass */
const bell = (t: number, m: number, k: number, len = 1.4, side = 0) => { const f = midi(m); for (const [n, v, l] of [[1, 1, 1], [2.76, .34, .45], [5.4, .12, .2]]) if (f * n < 13000) tone(t, f * n, env(t, k * v, .001, len * l, .8, .8, side), len * l); };
/** warm and far away, for big moments */
const pad = (t: number, notes: number[], k: number, a: number, r: number) => notes.forEach((m, i) => { const g = env(t + i * .05, k, a, r, 1, .7); tone(t + i * .05, midi(m), g, a + r, "triangle"); tone(t + i * .05, midi(m) * 1.003, g, a + r); });
/** a heart, far down: once, and once more a little later */
export const dhak = (t: number, later: number, k: number) => { if (!ctx) return; thud(t, .30 * k, 60); thud(t + later, .19 * k, 53); };
const swish = (t: number, k: number, a: number, r: number, f: number, f2: number, q = .7) => { const g = env(t, k, a, r, .4); hiss(t, g, a + r, "bandpass", f, q, f2); };
/** a drum: a skin over a wooden barrel */
const drum = (t: number, k: number, f = 92, side = 0) => { tone(t, f * 1.7, env(t, k * .9, .002, .20, .35, 1, side), .2, "sine", f, .08); hiss(t, env(t, k * .30, .001, .03, .3, 1, side), .035, "lowpass", 1400, .8, 300); };
const PENTA = [0, 2, 4, 7, 9], /** n steps up the scale from D */ up = (n: number, from = 62) => from + 12 * Math.floor(n / 5) + PENTA[((n % 5) + 5) % 5];
let keyed = 0, clacks = 0, rubbed = 0;

const S: Record<string, (t: number, k: number, x: number) => void> = {
  // hands
  tap: (t, k) => block(t, rnd(880, 940), .30 * k), switch: (t, k) => { block(t, 700, .24 * k); block(t + .055, 1040, .26 * k); }, no: (t, k) => { block(t, 420, .30 * k); block(t + .12, 350, .30 * k); },
  page: (t, k) => swish(t, .15 * k, .10, .26, 480, 2200), paper: (t, k) => { for (let i = 0; i < 3; i++) hiss(t + i * .07, env(t + i * .07, .30 * k, .006, .05, .2), .06, "bandpass", rnd(1400, 2600), .9); }, pen: (t, k) => hiss(t, env(t, .30 * k, .03, .09, .2), .13, "bandpass", rnd(3300, 5000), 1.6),
  stamp: (t, k) => { thud(t, .5 * k, 105); hiss(t, env(t, .2 * k, .002, .07, .2), .08, "lowpass", 700, .8, 160, brown); }, shutter: (t, k) => { hiss(t, env(t, .62 * k, .001, .03, .3), .04, "bandpass", 2600); block(t, 520, .25 * k); hiss(t + .09, env(t + .09, .48 * k, .001, .045, .3), .05, "bandpass", 1500); },
  tick: (t, k) => block(t, 1180, .30 * k), tock: (t, k, x) => block(t, rnd(520, 900), .22 * k, x), chime: (t, k) => { bar(t, up(5 + Math.round(k)), .30); bell(t + .01, up(10 + Math.round(k)), .05, .8); },
  /** one note, written as a number: the whole part is the key, the rest says how loud */
  note: (t, k, x) => bar(t, Math.floor(k), .46 * (k % 1), x, .5), bass: (t, k) => { const m = Math.floor(k); bar(t, m, .62 * (k % 1), 0, .3); tone(t, midi(m - 12), env(t, .18 * (k % 1), .004, .5, .1), .5); },
  // the dot itself
  hop: (t, k) => tone(t, 330 + k * 14, env(t, .060, .008, .085, .3), .1, "sine", 560 + k * 40, .09), land: (t, k, x) => { if (k > .25) block(t, 250 + 90 / (k + .6), Math.min(.34, .08 + k * .10), x * 0); }, bump: (t, k) => block(t, 360, .25 * k),
  startle: (t) => { block(t, 300, .3); bar(t + .03, 86, .16); bar(t + .10, 81, .12); }, flick: (t, k) => { block(t, 520, .34 * k); swish(t, .09, .05, .28, 600, 2400); tone(t, 420, env(t, .07, .005, .13, .4), .14, "sine", 980, .12); }, leap: (t) => { swish(t, .12, .12, .5, 380, 2600); tone(t, 280, env(t, .09, .02, .5, .6), .55, "sine", 1180, .5); }, pick: (t) => { block(t, 620, .2); bar(t, 81, .12); },
  // places
  whole: (t) => { [38, 50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => bar(t + i * .018, m, i < 2 ? .55 : .34, (i % 3 - 1) * .5, .8)); pad(t, [50, 57, 62, 66], .045, .5, 3.2); bell(t + .05, 90, .05, 2.4); }, alone: (t) => { bar(t, 74, .24, 0, .9); bar(t + .55, 71, .20, 0, .9); bar(t + 1.25, 69, .16, 0, .9); },
  title: (t) => { [62, 66, 69, 74].forEach((m, i) => bar(t + i * .134, m, .36, 0, .8)); bar(t + .70, 78, .34, 0, .9); bell(t + .70, 86, .06, 2); thud(t + .70, .2, 98); pad(t + .6, [50, 57, 66], .035, .5, 2.6); }, meet: (t) => { thud(t, .5, 110); bar(t + .05, 69, .22); bar(t + .17, 74, .22); },
  small: (t) => tone(t, 980, env(t, .06, .01, .22, .4), .24, "sine", 300, .2), big: (t) => { tone(t, 300, env(t, .08, .01, .22, .4), .24, "sine", 980, .2); block(t + .2, 480, .2); }, full: (t) => { thud(t, .5, 95); bar(t, 50, .4, 0, .7); },
  click: (t, k) => { block(t, 1250, .34 * k, 0, .25); block(t + .028, 620, .40 * k, 0, .3); thud(t + .03, .28 * k, 150); }, halt: (t) => { for (let i = 0; i < 6; i++) { const a = t + .05 + i * rnd(.05, .11); block(a, rnd(360, 800), .16, rnd(-.7, .7)); } tone(t, 1900, env(t, .035, .01, .22, .4), .24, "sine", 900, .22); }, onwards: (t) => { for (let i = 0; i < 9; i++) block(t + i * .085, rnd(420, 760), .15, -.8 + i * .2); },
  board: (t, k) => { hiss(t, env(t, .11 * k, .09, .5, .1), .62, "lowpass", 1000, .7, 420); thud(t + .5, .2 * k, 88); block(t + .5, 300, .14 * k); },
  clack: (t, k, x) => { if (t - clacks < .018) return; clacks = t; block(t, rnd(1350, 1750), .10 + .42 * k, x, .25); tone(t, rnd(2500, 2900), env(t, .07 * k, .001, .02, .2), .025); }, pocket: (t) => { block(t, 480, .4); thud(t + .06, .45, 96); for (let i = 0; i < 3; i++) block(t + .13 + i * .05, 330 - i * 30, .16 - i * .04); }, strike: (t, k) => { block(t, 900, .26 * k); hiss(t, env(t, .24 * k, .002, .18, .2), .2, "bandpass", 1800, .8, 700); },
  needle: (t) => { thud(t, .3, 130); for (let i = 0; i < 16; i++) { const a = t + .1 + i * rnd(.05, .11); hiss(a, env(a, rnd(.02, .10), .001, .006, .1), .01, "highpass", 2600); } hiss(t, env(t, .035, .2, 2.0, .1), 2.3, "bandpass", 3200, .4); }, scratch: (t, k) => { if (t - rubbed < .05) return; rubbed = t; hiss(t, env(t, .10 + .25 * k, .012, .07, .2), .09, "bandpass", 700 + 1400 * k, 2.2, 1500 + 900 * k); },
  storey: (t, k) => { thud(t, .5, 90 + 40 * k); const n = Math.round(k * 4); [0, 2, 4].forEach((i) => bar(t + .30 + i * .03, up(n * 2 + i, 50), .3, 0, .6)); }, chimney: (t) => { tone(t, 700, env(t, .07, .01, .55, .9), .6, "sine", 190, .55); }, floor: (t, k) => { thud(t, .5 * k, 135); block(t, 500, .25 * k); }, fall: (t) => tone(t, 620, env(t, .05, .01, .30, .5), .32, "sine", 260, .3),
  key: (t, k, x) => { if (t - keyed < .03) return; keyed = t; bar(t, up(Math.round(k * 12), 69), .17, x * .6, .6); },
  plop: (t) => { tone(t, 190, env(t, .34, .004, .18, .5), .2, "sine", 620, .12); hiss(t, env(t, .30, .01, .5, .5), .55, "bandpass", 900, .6, 2400); hiss(t + .05, env(t + .05, .16, .08, .9, .5), 1, "lowpass", 700, .5, 260, brown); }, sunrise: (t) => { [50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => bar(t + .25 + i * .134, m, .26, 0, .9)); pad(t, [50, 57, 62, 66, 69], .05, 1.3, 3.4); }, rise: (t, k) => { [69, 74, 78].forEach((m, i) => bar(t + i * .07, m, .28 * k, 0, .8)); },
  dance: (t) => { for (let b = 0; b < 2; b++) { const a = t + b * 1.071; drum(a, .5); drum(a + .268, .24, 150, .3); drum(a + .536, .42, 104, -.3); drum(a + .804, .24, 150, .3); drum(a + .938, .18, 170); } }, home: (t) => { for (let i = 0; i < 12; i++) block(t + .1 + i * .19 + rnd(0, .1), rnd(260, 420), .11 * (1 - i / 14), (i % 2 ? 1 : -1) * (.2 + i * .06)); }, ask: (t) => { bar(t, 69, .2, 0, .9); bar(t + .27, 74, .18, 0, .9); }, hold: (t) => { thud(t, .28, 110); pad(t, [50, 57, 62], .028, .9, 1.6); },
  warm: (t) => { pad(t, [50, 57, 62, 66, 69], .055, .9, 3.6); [62, 66, 69, 74, 78].forEach((m, i) => bar(t + .1 + i * .20, m, .22, 0, 1)); }, block: (t) => { thud(t + .25, .6, 88); block(t + .25, 420, .3); }, you: (t) => { bar(t, 62, .34, 0, 1); bar(t, 66, .30, 0, 1); bar(t, 69, .30, 0, 1); bell(t + .02, 86, .07, 2.4); },
  morning: (t) => { const q = [0, .31, .52, 1.3, 1.52]; for (const d of q) { const f = rnd(2700, 3500), a = t + .5 + d; tone(a, f, env(a, .016, .01, .09, 1, .5, rnd(-.8, .8)), .1, "sine", f * rnd(1.08, 1.25), .08); } }, letter: (t, k) => { thud(t, .6, 84 + k * 22); bar(t, [50, 54, 57, 62, 66, 69][Math.round(k * 5)] ?? 62, .36, 0, .7); }, socket: (t) => { block(t, 1000, .22); bell(t + .02, 81, .05, .9); },
  found: (t) => { block(t, 1250, .5, 0, .3); block(t + .03, 600, .5); thud(t + .03, .6, 82); [38, 50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => bar(t + .07 + i * .067, m, i < 2 ? .5 : .32, (i % 3 - 1) * .6, .9)); bell(t + .8, 90, .09, 3); bell(t + .94, 93, .06, 3); pad(t + .2, [50, 57, 62, 66, 69], .055, .7, 4.2); }, stand: (t, k) => { swish(t, .07, .05, .25, 500, 1500); thud(t + .46, .55, 92 + 20 * k); bar(t + .46, up(Math.round(k * 5), 62), .3, 0, .7); },
  wall: (t) => { for (let i = 0; i < 46; i++) { const a = t + .2 + (i / 46) * 2.3 + rnd(0, .05); block(a, rnd(430, 980), rnd(.05, .13), rnd(-.7, .7)); } }, end: (t) => { [50, 57, 62, 66, 69, 74].forEach((m, i) => bar(t + i * .018, m, .34, 0, .9)); bell(t + .3, 86, .07, 3); pad(t, [50, 57, 62, 66], .045, .5, 3.6); },
  // at home and in the rooms
  lift: (t) => { block(t, 560, .28); swish(t + .02, .07, .05, .2, 500, 1500); bar(t + .03, 74, .18); }, back: (t) => { block(t, 760, .22); thud(t + .03, .32, 130); }, cubes: (t, k) => { for (let i = 0; i < 26; i++) { const a = t + .05 + (i / 26) * .8 * k + rnd(0, .03); block(a, rnd(480, 1050), rnd(.05, .14), rnd(-.7, .7)); } },
  bead: (t, k) => { block(t, rnd(1500, 1900), .26, 0, .3); bar(t + .01, up(5 + (Math.round(k) % 10)), .26); }, string: (t) => { swish(t, .10, .03, .22, 1600, 3600, 1.4); }, seal: (t) => { block(t, 380, .3); tone(t, 300, env(t, .08, .01, .2, .4), .22, "sine", 720, .18); }, fold: (t) => { swish(t, .16, .05, .2, 700, 2600); swish(t + .18, .13, .05, .22, 900, 1900); }, print: (t) => { for (let i = 0; i < 7; i++) hiss(t + i * .11, env(t + i * .11, .10, .02, .08, .2), .1, "bandpass", 900 + (i % 2) * 260, 2); thud(t + .8, .3, 130); },
  beat: (t, k) => { thud(t, .34 * k, 62); thud(t + .20, .24 * k, 54); }, cheer: (t) => { [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => bar(t + i * .067, m, .32, (i % 3 - 1) * .5, .8)); bell(t + .5, 90, .07, 2); },
};

/* ---- what is always there, and only gets louder and softer */
type Run = { g: GainNode; f?: BiquadFilterNode }; let roll: Run, rain: Run, sea: Run;
function loop(src: AudioBuffer, type: BiquadFilterType, f: number, q = .7, wet = 0): Run { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = src; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); if (wet) { const w = ctx!.createGain(); w.gain.value = wet; g.connect(w).connect(far); } s.start(0, Math.random() * 2); return { g, f: b }; }
function always() { roll = loop(brown, "bandpass", 300, .8, .3); rain = loop(noise, "bandpass", 1500, .35, .3); sea = loop(brown, "lowpass", 620, .4, .4); }
let drops = 0, wet = 0, waves = 0;
/** called with every picture: how fast the dot rolls */
export function air(a: { roll: number; x: number }) {
  if (!ctx || ctx.state !== "running") return; const t = ctx.currentTime, v = Math.min(1, a.roll / 46); roll.g.gain.setTargetAtTime(v > .01 ? .05 + .42 * v : 0, t, .05); roll.f!.frequency.setTargetAtTime(210 + 620 * v, t, .06); rain.g.gain.setTargetAtTime(wet * .045, t, .7); sea.g.gain.setTargetAtTime(waves * (.10 + .09 * Math.sin(t * .9) + .04 * Math.sin(t * 2.3)), t, .4);
  if (wet && t > drops) { drops = t + rnd(.03, .16); const f = rnd(900, 2300); tone(t, f, env(t, rnd(.006, .03), .001, .05, .6, .8, rnd(-.9, .9)), .06, "sine", f * 1.5, .04); }
}
/** nothing of the film goes on sounding */
export function hushAll() { wet = waves = 0; }
/** one of the sounds above, now */
export function play(name: string, k = 1, x = 0) {
  if (!ctx || ctx.state !== "running") return; if (name === "rain") { wet = k > .5 ? 1 : 0; return; } if (name === "sunrise") waves = 1; if (name === "night" || name === "flick") { waves = 0; if (name === "night") { if (k < .5) wet = 0; return; } } const f = S[name]; if (f) try { f(ctx.currentTime + .005, k, x); } catch { /* one sound less */ }
}
export const names = () => Object.keys(S);
/** for listening without ears: the same graph on a clock of its own */
export async function rehearse(list: [number, string | ((t: number) => void), number?, number?][], len: number, rate = 44100): Promise<AudioBuffer> {
  const was = [ctx, out, far, noise, brown, roll, rain, sea] as const, c = new OfflineAudioContext(2, len * rate, rate) as unknown as AudioContext; ctx = null; window.__audio = c; const m = muted; muted = false; try { unlock(); for (const [t, n, k = 1, x = 0] of list) if (typeof n === "string") S[n]?.(t, k, x); else n(t); return await (c as unknown as OfflineAudioContext).startRendering(); } finally { [ctx, out, far, noise, brown, roll, rain, sea] = was as unknown as [AudioContext, GainNode, GainNode, AudioBuffer, AudioBuffer, Run, Run, Run]; window.__audio = ctx; muted = m; }
}
