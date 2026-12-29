/* Everything one hears in this garden is made on the spot, the way water makes it. A drop hardly has a sound of its own: it is
   the tiny bubble it leaves behind that sings, higher the smaller it is, and rising while it comes up. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false; const LOUD = .85, rnd = (a = 0, b = 1) => a + (b - a) * Math.random();

/** open air with leaves in it: short, soft, a little darker with every moment */
function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 2.6), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, dark = .06 + .72 * Math.exp(-t * 2.6); l += (Math.random() * 2 - 1 - l) * dark; d[i] = l * Math.exp(-t * 2.3) * Math.min(1, t / .024); } } return b;
}
/** call inside a tap */
export function unlock() {
  try {
    const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 4; press.release.value = .3; press.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(press); const e = ctx.createConvolver(); e.buffer = echo(ctx); far = ctx.createGain(); far.gain.value = .42; far.connect(e).connect(out);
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

/** a gain that rises in a seconds and falls in r seconds. side: -1 left, 1 right */
function env(t: number, k: number, a: number, r: number, wet = .6, dry = 1, side = 0) {
  const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, k), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r); let from: AudioNode = g; if (side && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = side; g.connect(p); from = p; }
  if (dry) { const d = c.createGain(); d.gain.value = dry; from.connect(d).connect(out); } if (wet) { const w = c.createGain(); w.gain.value = wet; from.connect(w).connect(far); } return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, detune = 0) { const o = ctx!.createOscillator(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(to); o.start(t); o.stop(t + len + .05); return o; }
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = .8, f2 = f, src = noise) { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + .05); return b; }
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** the bubble behind a drop. f: its tone; up: how much higher it is in the end */
const bub = (t: number, f: number, k: number, len = .10, up = 1.5, wet = .6, side = 0) => { const g = env(t, k, .003, len, wet, 1, side); tone(t, f, g, len, "sine", f * up); };
/** a drop that falls into water: the tiny knock, and right after it the bubble */
const plop = (t: number, f: number, k: number, len = .12, up = 1.65, wet = .8, side = 0) => { const g = env(t, k * .22, .001, .012, wet * .5, 1, side); hiss(t, g, .014, "bandpass", Math.min(9000, f * 3.2), .8); bub(t + .013, f, k, len, up, wet, side); bub(t + .016, f * 2.03, k * .16, len * .5, up, wet, side); };
/** a small glass bell */
const glass = (t: number, f: number, k: number, len = 2.2, wet = 1, side = 0) => { const g = env(t, k, .005, len, wet, .7, side); tone(t, f, g, len); for (const [m, v, l] of [[2, .16, .5], [3.01, .07, .3], [5.2, .03, .16]]) { if (f * m > 13000) break; const h = env(t, k * v, .004, len * l, wet, .7, side); tone(t, f * m, h, len * l); } };
/** a thread of the web, or the string of a small harp */
const pluck = (t: number, m: number, k: number, len = 1.7, wet = .9, side = 0) => { const f = midi(m); for (const [n, v, l] of [[1, 1, 1], [2, .42, .52], [3, .20, .34], [4.01, .09, .22], [5.02, .05, .14]]) { if (f * n > 13000) break; const g = env(t, k * v, .003, len * l, wet, .9, side); tone(t, f * n, g, len * l); } const s = env(t, k * .30, .001, .014, .4, .8, side); hiss(t, s, .016, "bandpass", f * 4, 1); };
/** warm voices far away, one after the other */
const pad = (t: number, notes: number[], k: number, a: number, r: number, step = .07) => notes.forEach((m, i) => { const g = env(t + i * step, k, a, r, 1.1, .6); tone(t + i * step, midi(m), g, a + r); tone(t + i * step, midi(m), g, a + r * .7, "triangle", midi(m), 6); });
const gust = (t: number, k: number, a: number, r: number, f: number, f2: number, f3 = f, q = .8) => { const g = env(t, k, a, r, .8); hiss(t, g, a, "bandpass", f, q, f2); hiss(t + a, g, r, "bandpass", f2, q, f3); };
/** many fine drops at once */
const spray = (t: number, k: number, len: number, many = 24) => { const g = env(t, k * .5, .01, len, .7); hiss(t, g, len, "bandpass", 5200, .6, 2600); for (let i = 0; i < many; i++) bub(t + .04 + rnd() ** 1.6 * len, rnd(1300, 3600), k * rnd(.12, .34), rnd(.02, .05), 1.4, .8, rnd(-.7, .7)); };
const SCALE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93], from = (l: number[]) => l[Math.floor(Math.random() * l.length)];
let wiped = -9, turn = 0;

const S: Record<string, (t: number, k: number) => void> = {
  // hands: everything one can press is a drop
  tap: (t, k) => plop(t, rnd(1120, 1260), .24 * k, .05, 1.5, .25), switch: (t, k) => { plop(t, 880, .19 * k, .045, 1.45, .25); plop(t + .055, 1320, .16 * k, .045, 1.45, .25); }, no: (t, k) => { bub(t, 500, .20 * k, .09, .78, .3); bub(t + .12, 410, .19 * k, .11, .76, .3); },
  /** a finger on wet glass */
  wipe: (t, k) => { if (t - wiped < .075) return; wiped = t; const f = rnd(1500, 2300), g = env(t, .34 * k, .035, .12, .25); hiss(t, g, .16, "bandpass", f, 2.4, f * rnd(1.15, 1.5)); if (Math.random() < .35) { const s = env(t + .02, .020 * k, .03, .07, .3); tone(t + .02, f * .62, s, .10, "triangle", f * .74); } },
  breath: (t, k) => { const g = env(t, .20 * k, .24, .52, .3); hiss(t, g, .78, "bandpass", 520, .55, 1150); const h = env(t, .10 * k, .26, .40, .3); hiss(t, h, .7, "lowpass", 420, .6, 260, brown); },
  page: (t, k) => gust(t, .10 * k, .14, .30, 420, 2100, 1300, .7), paper: (t, k) => { for (let i = 0; i < 3; i++) { const a = t + i * .07 + rnd(0, .02), g = env(a, .19 * k, .006, .05, .3); hiss(a, g, .06, "bandpass", rnd(1400, 2600), .9); } }, pen: (t, k) => { const g = env(t, .22 * k, .03, .09, .3); hiss(t, g, .13, "bandpass", rnd(3300, 5000), 1.6); },
  stamp: (t, k) => { const g = env(t, .42 * k, .002, .09, .4); hiss(t, g, .10, "lowpass", 700, .8, 160, brown); tone(t, 150, env(t, .30 * k, .002, .07, .3), .07, "sine", 80); }, shutter: (t, k) => { hiss(t, env(t, .36 * k, .001, .03, .4), .04, "bandpass", 2600); hiss(t + .09, env(t + .09, .28 * k, .001, .045, .4), .05, "bandpass", 1500); },
  /** three drops count down */
  tick: (t, k) => plop(t, 988, .40 * k, .11, 1.6, .9), chime: (t, k) => { const m = SCALE[Math.max(0, Math.round(k)) % SCALE.length]; glass(t, midi(m), .14, 2.6); glass(t + .13, midi(m + 7), .06, 2); },
  /** into a drop: everything gets round and dull. And out of it again */
  in: (t, k) => { plop(t, 300, .34 * k, .20, 1.9, .9); const g = env(t, .24 * k, .10, .60, .5); hiss(t, g, .7, "lowpass", 2600, .9, 210); for (let i = 0; i < 9; i++) bub(t + .16 + i * .055 + rnd(0, .03), rnd(380, 980), .055 * k, .06, 1.5, .9, rnd(-.6, .6)); },
  up: (t, k) => { gust(t, .10 * k, .55, .6, 340, 1900, 900, .7); [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => bub(t + .05 + i * .075, midi(m), .060 * k * (1 - i * .08), .10, 1.35, 1, -.6 + i * .2)); },

  // the night
  night: (t, k) => { pad(t, [43, 50, 55, 62], .030 * k, 1.8, 6.5, .2); gust(t + .3, .05 * k, 2, 3, 220, 420, 240, .7); },
  /** out of thin air: at first one hears nothing, and then very many very small things */
  dew: (t, k) => { for (let i = 0; i < 54; i++) { const u = (i + rnd()) / 54, a = t + .2 + 5.4 * u ** .8, m = midi(from(SCALE) + 24); if (i % 3) bub(a, m * rnd(.99, 1.01), rnd(.020, .060) * k, .035, 1.25, 1.4, rnd(-.8, .8)); else glass(a, m, rnd(.010, .024) * k, .9, 1.5, rnd(-.8, .8)); } },
  /** it writes a name: one drop after the other */
  name: (t, k) => { [67, 74, 71, 76, 79, 83, 81, 86, 91].forEach((m, i) => { const a = t + i * .25 + rnd(0, .03); glass(a, midi(m), .055 * k, 2.4, 1.3, -.5 + i * .12); bub(a, midi(m), .045 * k, .08, 1.3, .9, -.5 + i * .12); }); pad(t + .3, [55, 62, 67], .020 * k, 1.4, 4); },
  run: (t, k) => { for (let i = 0; i < 34; i++) { const u = i / 34; bub(t + 1.75 * u ** .75 + rnd(0, .03), 1900 * (1 - u * .72) * rnd(.9, 1.1), rnd(.03, .07) * k, .06, 1.3, .8, rnd(-.5, .5) * (1 - u)); } gust(t, .07 * k, 1.2, .8, 300, 900, 260, .7); },
  /** all of them become one */
  swell: (t, k) => { pad(t, [50, 57, 62], .034 * k, 1.5, 2.6, .12); tone(t, 74, env(t, .13 * k, 1.3, 1.1, .4), 2.4, "sine", 104); for (let i = 0; i < 5; i++) plop(t + .2 + i * .32, 420 - i * 42, .11 * k, .15, 1.7, .8, rnd(-.3, .3)); },
  sun: (t, k) => { pad(t, [43, 55, 62, 67, 71, 74, 79], .036 * k, 1.3, 6.5, .06); gust(t, .06 * k, 1.4, 2.2, 700, 3400, 1200, .7); [79, 83, 86, 91, 95].forEach((m, i) => glass(t + .5 + i * .20, midi(m), .034 * k, 3, 1.4, -.4 + i * .2)); },
  face: (t, k) => { pad(t, [55, 62, 67, 71, 74], .032 * k, .4, 3.6, .05); [79, 86, 91].forEach((m, i) => glass(t + .08 + i * .16, midi(m), .055 * k, 2.8, 1.3)); },

  // the way of the drop
  air: (t, k) => gust(t, .15 * k, .8, 1.6, 260, 950, 300, .7), heart: (t, k) => { for (const [a, v] of [[0, 1], [.20, .62], [.95, .9], [1.15, .55]]) tone(t + a, 66, env(t + a, .60 * v * k, .008, .26, .5), .26, "sine", 40); },
  /** the neck gets thin, and it lets go */
  let: (t, k) => { tone(t, 210, env(t, .20 * k, .05, .10, .5), .15, "sine", 560); plop(t + .10, 640, .24 * k, .10, 1.7, .9); gust(t + .1, .12 * k, .4, .5, 300, 1100, 500, .8); },
  fall: (t, k) => { gust(t, .30 * k, 1.5, 1.0, 260, 1650, 420, .55); tone(t, 980, env(t, .016 * k, 1.0, 1.3, 1.1, .6), 2.3, "sine", 240); hiss(t, env(t, .26 * k, 1.5, .9, .4), 2.4, "lowpass", 160, .7, 520, brown); },
  turn: (t, k) => { const g = env(t, .15 * k, 1.0, 1.1, 1); hiss(t, g, 1, "bandpass", 200, 1.2, 1700); hiss(t + 1, g, 1.1, "bandpass", 1700, 1.2, 240); [91, 86, 83, 79, 74, 71, 67].forEach((m, i) => glass(t + i * .14, midi(m), .030 * k, 1.8, 1.4, .7 - i * .22)); pad(t + .9, [48, 55, 64, 67], .028 * k, .7, 3.2); },
  /** it lands in the web, and all threads sing */
  web: (t, k) => { tone(t, 118, env(t, .42 * k, .004, .30, .6), .3, "sine", 62); plop(t + .02, 360, .26 * k, .16, 1.8, .9); [55, 62, 67, 71, 74, 79, 83, 86, 91].forEach((m, i) => { pluck(t + .03 + i * .034, m, .085 * k, 2.2, 1, -.7 + i * .17); pluck(t + .62 + i * .05, m + (i % 2 ? 0 : 12), .028 * k, 1.8, 1.2, .7 - i * .17); }); },
  look: (t, k) => { const i = Math.max(0, Math.round(k)) % 6, a = [67, 69, 71, 74, 76, 79][i]; pluck(t, a - 12, .10, 2.2, .9, -.3); pluck(t + .09, a, .08, 2, 1, .1); pluck(t + .18, a + 7, .05, 1.8, 1.1, .4); glass(t + .22, midi(a + 12), .034, 2.6, 1.4); },
  roll: (t, k) => { for (let i = 0; i < 26; i++) { const u = i / 26, s = i % 2 ? 1 : -1; bub(t + 1.9 * u ** .8, 300 + 170 * u + rnd(-20, 20), (.09 + .10 * u) * k, .07, 1.25, .5, s * .85 * (1 - u)); } },
  melt: (t, k) => { plop(t, 205, .50 * k, .26, 2.2, .9); plop(t + .13, 470, .16 * k, .12, 1.7, .9); pad(t + .16, [55, 62, 67, 71, 76], .032 * k, .5, 4.4, .05); [79, 83, 88].forEach((m, i) => glass(t + .3 + i * .17, midi(m), .045 * k, 2.8, 1.3, -.3 + i * .3)); },
  crown: (t, k) => { hiss(t, env(t, .75 * k, .003, .16, .6), .18, "lowpass", 900, .8, 130, brown); tone(t, 128, env(t, .5 * k, .003, .26, .6), .26, "sine", 58); plop(t + .05, 176, .46 * k, .34, 2.1, 1); spray(t + .02, .15 * k, .95, 40); },
  /** everything holds its breath */
  stop: (t, k) => { const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 * k, t + .42); g.gain.linearRampToValueAtTime(.0001, t + .45); g.connect(out); g.connect(far); hiss(t, g, .46, "bandpass", 600, 1, 5200); for (const [m, v] of [[79, .018], [86, .014], [91, .010], [98, .005]]) { const h = env(t + .40, v * k, .5, 6, 1.4, .5); tone(t + .40, midi(m), h, 6.5); tone(t + .40, midi(m), h, 6.5, "sine", midi(m), 7); } tone(t + .44, 49, env(t + .44, .26 * k, .02, 2.6, .5), 2.6, "sine", 44); },
  gold: (t, k) => { pad(t, [55, 59, 62, 67, 71, 74], .030 * k, .6, 4.6, .06); for (let i = 0; i < 18; i++) glass(t + .05 + i * .085 + rnd(0, .05), midi(from([79, 81, 83, 86, 88, 91, 93, 95, 98])), rnd(.012, .034) * k, 2.2, 1.5, rnd(-.8, .8)); },
  splash: (t, k) => { hiss(t, env(t, .34 * k, .003, .12, .6), .14, "lowpass", 1100, .8, 220, brown); plop(t + .03, 250, .34 * k, .20, 1.9, .9); spray(t + .03, .09 * k, .6, 18); },
  calm: (t, k) => { pad(t, [43, 55, 62, 67, 74], .030 * k, 1.4, 6, .1); [900, 760, 640, 560].forEach((f, i) => bub(t + .2 + i * .75, f, (.07 - i * .014) * k, .12, 1.4, 1.2, rnd(-.5, .5))); glass(t + 1.6, midi(79), .024 * k, 3.4, 1.5); },
  drop: (t, k) => { plop(t, 505, .46 * k, .15, 1.75, 1); plop(t + .14, 690, .15 * k, .09, 1.6, 1, .2); glass(t + .06, midi(79), .024 * k, 2.2, 1.6); },
  /** seven colours, seven strings */
  bow: (t, k) => [67, 69, 71, 74, 76, 79, 83].forEach((m, i) => { pluck(t + i * .085, m, .075 * k, 2, 1.1, -.6 + i * .2); if (i > 3) glass(t + i * .085, midi(m + 12), .018 * k, 2.2, 1.5); }),
  whole: (t, k) => { [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 95].forEach((m, i) => { const a = (i / 12) * 6.283; pluck(t + i * .092, m, .060 * k, 2.2, 1.1, Math.sin(a) * .8); }); pad(t + .3, [43, 55, 62, 67, 71, 74, 79], .036 * k, .9, 6, .05); [86, 91, 98].forEach((m, i) => glass(t + 1.12 + i * .15, midi(m), .05 * k, 3.6, 1.5)); },
  rainy: (t, k) => { for (let i = 0; i < 90; i++) { const u = i / 90; bub(t + 2.6 * u ** .55 + rnd(0, .04), rnd(700, 2600), rnd(.012, .045) * k * (.4 + u), rnd(.03, .07), 1.45, .8, rnd(-.8, .8)); } hiss(t, env(t, .045 * k, 1.6, 1.6, .5), 3.2, "bandpass", 3600, .5, 2600); pad(t + .2, [52, 59, 64, 67], .022 * k, 1.4, 4.5, .1); },
  plink: (t, k) => { const m = midi([84, 86, 88, 91, 93, 86, 95, 88][turn++ % 8]); plop(t, m * .72, .40 * k, .13, 1.75, 1, rnd(-.2, .2)); glass(t + .03, m, .030 * k, 1.6, 1.4); }, harp: (t, k) => { const i = Math.max(0, Math.min(SCALE.length - 1, Math.round(k))); pluck(t, SCALE[i], .15, 2.2, 1, -.5 + i * .09); pluck(t + .05, SCALE[i] + 12, .025, 1.6, 1.2, .4); },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
export const SOUNDS = Object.keys(S);

/* What never stops: the wind, crickets, the rain, a pond that breathes. And birds, who only sing when they want to. */
let wind: GainNode | null = null, windy: BiquadFilterNode, night: GainNode, wet: GainNode, lap: GainNode, sings = -1, laps = -1, then = -1;
/** a few seconds of rain, in a ring that never ends */
function rainfall(c: AudioContext, len = 3.7, many = 420) {
  const r = c.sampleRate, n = Math.floor(r * len), b = c.createBuffer(2, n, r), L = b.getChannelData(0), R = b.getChannelData(1); let l = 0, q = 0; for (let i = 0; i < n; i++) { const a = Math.random() * 2 - 1, z = Math.random() * 2 - 1; l += (a - l) * .45; q += (z - q) * .45; L[i] = (a - l) * .050; R[i] = (z - q) * .050; }
  for (let i = 0; i < many; i++) { const at = Math.floor(((i + Math.random()) / many) * n), f = 650 * 2 ** (Math.random() * 2.4), k = .03 + .22 * Math.random() ** 3, w = Math.random(), m = Math.floor(r * (.012 + 22 / f)), d = 3.6 / m, up = .5 / m; let ph = 0; for (let j = 0; j < m; j++) { ph += (6.2832 * f * (1 + j * up)) / r; const v = k * Math.sin(ph) * Math.exp(-j * d) * Math.min(1, j / 20), y = (at + j) % n; L[y] += v * (1 - .8 * w); R[y] += v * (.2 + .8 * w); } } return b;
}
function always() {
  const c = ctx!, loop = (b: AudioBuffer, to: AudioNode) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; }, g = (to: AudioNode = out) => { const q = c.createGain(); q.gain.value = 0; q.connect(to); return q; };
  wind = g(); windy = c.createBiquadFilter(); windy.type = "bandpass"; windy.frequency.value = 340; windy.Q.value = .6; windy.connect(wind); loop(noise, windy); const slow = c.createOscillator(), deep = c.createGain(); slow.frequency.value = .11; deep.gain.value = 130; slow.connect(deep).connect(windy.frequency); slow.start();
  lap = g(); const low = c.createBiquadFilter(), sway = c.createGain(), o1 = c.createOscillator(), d1 = c.createGain(); low.type = "lowpass"; low.frequency.value = 420; sway.gain.value = .5; o1.frequency.value = .21; d1.gain.value = .45; o1.connect(d1).connect(sway.gain); o1.start(); low.connect(sway).connect(lap); loop(brown, low);
  wet = g(); const send = c.createGain(); send.gain.value = .35; wet.connect(send).connect(far); setTimeout(() => { if (ctx === c) loop(rainfall(c), wet); }, "startRendering" in c ? 0 : 2600);
  // two crickets who do not listen to each other
  night = g(); for (const [f, beat, rest, v] of [[4350, 27, .83, 1], [3900, 23, .61, .55]]) { const o = c.createOscillator(), am = c.createGain(), l = c.createOscillator(), d = c.createGain(), l2 = c.createOscillator(), d2 = c.createGain(), gate = c.createGain(), k = c.createGain(); o.frequency.value = f; am.gain.value = .5; l.frequency.value = beat; l.type = "square"; d.gain.value = .5; gate.gain.value = .5; l2.frequency.value = rest; l2.type = "square"; d2.gain.value = .5; k.gain.value = v; l.connect(d).connect(am.gain); l2.connect(d2).connect(gate.gain); o.connect(am).connect(gate).connect(k).connect(night); for (const x of [o, l, l2]) x.start(); }
}
/** somebody in the trees */
const BIRDS: ((t: number, k: number, s: number) => void)[] = [
  // a koel, far away: every call a little higher than the one before
  (t, k, s) => { const n = 2 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) { const a = t + i * .92, f = 860 + i * 55; const g = env(a, k * (.5 + .2 * i), .05, .12, 1.3, .35, s); tone(a, f, g, .16, "sine", f * 1.04); const h = env(a + .17, k * (.8 + .25 * i), .09, .26, 1.3, .35, s); tone(a + .17, f * 1.06, h, .34, "sine", f * 1.58); } },
  // quick small notes that come down
  (t, k, s) => { const n = 4 + Math.floor(rnd(0, 5)), f = rnd(3300, 4300), d = rnd(.09, .14); for (let i = 0; i < n; i++) { const a = t + i * d; tone(a, f * (1 - i * .02), env(a, k * .55, .008, .055, 1.2, .4, s), .06, "sine", f * .78); } },
  // two long whistles
  (t, k, s) => { const f = rnd(2000, 2500); tone(t, f, env(t, k * .7, .05, .20, 1.3, .4, s), .25, "sine", f * 1.22); tone(t + .33, f * 1.22, env(t + .33, k * .7, .04, .30, 1.3, .4, s), .34, "sine", f * .88); },
  // a warble
  (t, k, s) => { const f = rnd(2700, 3500), len = rnd(.35, .7), g = env(t, k * .5, .06, len, 1.2, .4, s), o = tone(t, f, g, len, "sine", f * 1.08), l = ctx!.createOscillator(), d = ctx!.createGain(); l.frequency.value = rnd(16, 26); d.gain.value = f * .11; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len + .05); },
];
/** all from 0 to 1 */
export function air(n: { wind: number; birds: number; night: number; rain: number; pond: number }) {
  if (!ctx || !wind || ctx.state !== "running") return; const t = ctx.currentTime; if (t - then < .1 && t >= then) return; then = t;
  wind.gain.setTargetAtTime(n.wind * .11, t, .5); windy.frequency.setTargetAtTime(240 + 330 * n.wind, t, .8); night.gain.setTargetAtTime(n.night * .0070, t, .8); wet.gain.setTargetAtTime(n.rain * .42, t, .6); lap.gain.setTargetAtTime(n.pond * .16, t, .8); if (muted) return;
  if (n.birds > .04 && t > sings) { sings = t + rnd(1.1, 4.2) / (.30 + n.birds); from2(BIRDS)(t + .05, (.020 + .034 * n.birds) * rnd(.5, 1), rnd(-.85, .85)); } if (n.pond > .1 && t > laps) { laps = t + rnd(1.4, 5); plop(t + .05, rnd(330, 760), .05 * n.pond * rnd(.4, 1), .12, 1.6, 1.4, rnd(-.8, .8)); }
}
const from2 = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
/** everything that still sounds goes away softly */
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : LOUD, ctx.currentTime, .05); }, 900); }
