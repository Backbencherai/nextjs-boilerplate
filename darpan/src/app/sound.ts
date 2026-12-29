/* Everything one hears in this hall is made on the spot: glass and silver, a flame, and a large room that answers. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false; const LOUD = 1.15, rnd = (a = 0, b = 1) => a + (b - a) * Math.random();

/** a hall of stone and glass: long, clear, a few hard walls at the beginning */
function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 3.6), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, dark = .10 + .80 * Math.exp(-t * 1.5); l += (Math.random() * 2 - 1 - l) * dark; d[i] = l * Math.exp(-t * 1.75) * Math.min(1, t / .016) * .8; } for (const [t, k] of [[.013, .5], [.021, -.4], [.034, .34], [.047, -.26], [.071, .2]]) d[Math.floor(c.sampleRate * (t + ch * .0031))] += k; } return b;
}
/** nothing is ever louder than a phone can bear: what is too much gets round shoulders instead of a cut */
function round(c: AudioContext) { const less = c.createGain(), w = c.createWaveShaper(), n = 1025, y = new Float32Array(n); less.gain.value = .25; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); y[i] = Math.sign(x) * (a < .55 ? a : .55 + .40 * Math.tanh((a - .55) / .40)); } w.curve = y; less.connect(w).connect(c.destination); return less; }
/** call inside a tap */
export function unlock() {
  try {
    const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 4; press.release.value = .3; press.connect(round(ctx));
      out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(press); const e = ctx.createConvolver(); e.buffer = echo(ctx); far = ctx.createGain(); far.gain.value = .46; far.connect(e).connect(out);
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
/** a small piece of glass that is touched: high, clear, and none of its tones fit together quite */
const chip = (t: number, f: number, k: number, len = .5, wet = .9, side = 0) => { const g = env(t, k, .001, len, wet, .9, side); tone(t, f, g, len); if (f * 1.504 < 14000) tone(t, f * 1.504, env(t, k * .5, .001, len * .55, wet, .9, side), len * .55); if (f * 2.71 < 14000) tone(t, f * 2.71, env(t, k * .22, .001, len * .3, wet, .8, side), len * .3); };
/** a singing glass */
const glass = (t: number, f: number, k: number, len = 2.2, wet = 1, side = 0) => { const g = env(t, k, .005, len, wet, .7, side); tone(t, f, g, len); for (const [m, v, l] of [[2, .16, .5], [3.01, .07, .3], [5.2, .03, .16]]) { if (f * m > 13000) break; const h = env(t, k * v, .004, len * l, wet, .7, side); tone(t, f * m, h, len * l); } };
/** a string that is struck with a little hammer, two at a time, never quite in tune: a santoor */
const pluck = (t: number, m: number, k: number, len = 1.7, wet = .9, side = 0) => { const f = midi(m); for (const [n, v, l] of [[1, 1, 1], [1.0035, .7, .9], [2, .46, .5], [3, .25, .34], [4.02, .12, .22], [5.04, .07, .14]]) { if (f * n > 13000) break; const g = env(t, k * v, .002, len * l, wet, .9, side); tone(t, f * n, g, len * l); } const s = env(t, k * .30, .001, .010, .4, .8, side); hiss(t, s, .012, "bandpass", f * 4, 1); };
/** silver: a bowl, a rim, a bell */
const bell = (t: number, f: number, k: number, len = 3, wet = 1, side = 0) => { for (const [m, v, l] of [[1, 1, 1], [2.756, .42, .55], [5.404, .20, .28], [8.93, .08, .14]]) { if (f * m > 13000) break; tone(t, f * m, env(t, k * v, .002, len * l, wet, .8, side), len * l); } tone(t, f * 1.004, env(t, k * .5, .004, len * .9, wet, .7, side), len * .9); };
/** warm voices far away, one after the other */
const pad = (t: number, notes: number[], k: number, a: number, r: number, step = .07) => notes.forEach((m, i) => { const g = env(t + i * step, k, a, r, 1.1, .6); tone(t + i * step, midi(m), g, a + r); tone(t + i * step, midi(m), g, a + r * .7, "triangle", midi(m), 6); });
const gust = (t: number, k: number, a: number, r: number, f: number, f2: number, f3 = f, q = .8) => { const g = env(t, k, a, r, .8); hiss(t, g, a, "bandpass", f, q, f2); hiss(t + a, g, r, "bandpass", f2, q, f3); };
/** a drum: a skin that is struck. up: how hard */
const drum = (t: number, k: number, f = 92, side = 0) => { tone(t, f * 1.7, env(t, k * .9, .002, .20, .35, 1, side), .2, "sine", f); tone(t, f * 4.3, env(t, k * .30, .001, .07, .35, 1, side), .08, "triangle", f * 2.6); hiss(t, env(t, k * .30, .001, .03, .3, 1, side), .035, "lowpass", 1400, .8, 300); };
/** two painted sticks meet */
const stick = (t: number, k: number, side = 0) => { hiss(t, env(t, k * .7, .001, .018, .5, 1, side), .02, "bandpass", 2300, 2.2); tone(t, 1180, env(t, k * .35, .001, .045, .5, 1, side), .05, "sine", 1090); tone(t, 1790, env(t, k * .20, .001, .03, .5, 1, side), .04); };
/** a raga of the evening, all in one scale: D, E, F sharp, A, B */
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93], from = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
let wiped = -9, turn = 0;

const S: Record<string, (t: number, k: number) => void> = {
  // hands: everything one can press is a small mirror
  tap: (t, k) => { chip(t, rnd(2050, 2250), .16 * k, .11, .35); hiss(t, env(t, .20 * k, .001, .010, .2), .012, "bandpass", 3600, 1.2); }, switch: (t, k) => { chip(t, 1760, .12 * k, .10, .35); chip(t + .06, 2350, .11 * k, .14, .4); }, no: (t, k) => { chip(t, 880, .07 * k, .14, .3); chip(t + .12, 740, .07 * k, .18, .3); },
  /** a finger or a cloth on glass */
  wipe: (t, k) => { if (t - wiped < .075) return; wiped = t; const f = rnd(1700, 2500), g = env(t, .38 * k, .035, .11, .25); hiss(t, g, .16, "bandpass", f, 2.4, f * rnd(1.15, 1.5)); },
  breath: (t, k) => { const g = env(t, .20 * k, .24, .52, .3); hiss(t, g, .78, "bandpass", 520, .55, 1150); const h = env(t, .10 * k, .26, .40, .3); hiss(t, h, .7, "lowpass", 420, .6, 260, brown); },
  page: (t, k) => gust(t, .14 * k, .12, .28, 460, 2100, 1300, .7), paper: (t, k) => { for (let i = 0; i < 3; i++) { const a = t + i * .07 + rnd(0, .02), g = env(a, .34 * k, .006, .05, .3); hiss(a, g, .06, "bandpass", rnd(1400, 2600), .9); } }, pen: (t, k) => { const g = env(t, .42 * k, .03, .09, .3); hiss(t, g, .13, "bandpass", rnd(3300, 5000), 1.6); },
  stamp: (t, k) => { const g = env(t, .42 * k, .002, .09, .4); hiss(t, g, .10, "lowpass", 700, .8, 160, brown); tone(t, 150, env(t, .30 * k, .002, .07, .3), .07, "sine", 80); }, shutter: (t, k) => { hiss(t, env(t, .80 * k, .001, .03, .4), .04, "bandpass", 2600); tone(t, 420, env(t, .16 * k, .001, .03, .3), .04, "sine", 210); hiss(t + .09, env(t + .09, .62 * k, .001, .045, .4), .05, "bandpass", 1500); },
  /** counting down */
  tick: (t, k) => glass(t, 1174.7, .19 * k, .7, .8), chime: (t, k) => { const m = SCALE[Math.max(0, Math.round(k)) % SCALE.length]; glass(t, midi(m), .14, 2.6); glass(t + .13, midi(m + 7), .06, 2); },
  /** one mirror, struck by a fingernail; the hall repeats it until nobody can hear it any more */
  ting: (t, k) => { const f = midi(from([86, 88, 90, 93])); for (let i = 0; i < 6; i++) chip(t + i * .19, f, .10 * k * .58 ** i, .5, 1.2, i % 2 ? .5 : -.5); },
  /** into a mirror, and out of it again */
  in: (t, k) => { gust(t, .10 * k, .18, .4, 500, 2800, 900, .8); glass(t + .03, 740, .07 * k, 1.4, 1.1); glass(t + .10, 1109, .05 * k, 1.4, 1.1); }, up: (t, k) => { [74, 78, 81, 86, 90].forEach((m, i) => glass(t + i * .05, midi(m), .07 * k * (1 - i * .12), 1.2, 1, -.5 + i * .25)); },

  // the start
  /** a very large room that nobody has seen yet */
  dark: (t, k) => { pad(t, [38, 45, 50, 57, 62], .028 * k, 2.4, 8, .4); tone(t, 36.7, env(t, .10 * k, 2.2, 7, .4), 9); },
  first: (t, k) => { for (let i = 0; i < 9; i++) chip(t + i * .27, 1864.7, .13 * k * .60 ** i, .9, 1.3, i % 2 ? .55 : -.55); glass(t, 932.3, .05 * k, 3, 1.4); },
  /** thousands of small mirrors come out of the dark, more and more of them */
  rise: (t, k) => { for (let i = 0; i < 150; i++) { const u = i / 150, a = t + 6.6 * u ** .52 + rnd(0, .05), m = from(SCALE) + (Math.random() < .5 ? 12 : 24); chip(a, midi(m) * rnd(.997, 1.003), rnd(.010, .030) * k * (.5 + u * .7), rnd(.25, .8), 1.2, rnd(-.2 - u * .7, .2 + u * .7)); } gust(t, .10 * k, 5.6, 2, 240, 1900, 500, .6); pad(t + .6, [38, 50, 57, 62, 66], .024 * k, 4.6, 5, .3); tone(t, 55, env(t, .12 * k, 6, 2, .5), 8, "sine", 73.4); },
  /** nine small lamps, from the middle outwards */
  lamps: (t, k) => { for (let i = 0; i < 5; i++) for (const s of i ? [-1, 1] : [0]) { const a = t + i * .34 + (s > 0 ? .03 : 0); gust(a, .10 * k, .035, .22, 380, 900, 260, .7); glass(a + .03, midi([62, 66, 69, 74, 78][i]), .045 * k, 2.4, 1.1, s * i * .2); } },
  hall: (t, k) => { bell(t, midi(50), .10 * k, 6, 1.1); pad(t, [38, 50, 57, 62, 66, 69], .026 * k, 1, 7, .06); },
  /** each of them turns to look at her */
  turn: (t, k) => { for (let i = 0; i < 130; i++) { const u = i / 130, a = t + 3.4 * u + rnd(0, .1); chip(a, rnd(3000, 6800), rnd(.006, .017) * k, rnd(.04, .12), .7, rnd(-.8, .8)); } for (let i = 0; i < 14; i++) glass(t + .3 + i * .23, midi(SCALE[i] + 5), .022 * k, 1.8, 1.2, -.6 + i * .09); gust(t, .06 * k, 1.8, 2, 900, 3600, 1600, .7); },
  whole: (t, k) => { bell(t + .5, midi(62), .15 * k, 5, 1); pad(t + .45, [50, 57, 62, 66, 69, 74], .036 * k, .35, 6, .03); [86, 90, 93, 98].forEach((m, i) => glass(t + .55 + i * .12, midi(m), .042 * k, 3.2, 1.4, -.4 + i * .27)); },

  // the hand mirror
  swing: (t, k) => { gust(t, .10 * k, .5, .7, 300, 1500, 500, .8); bell(t + .55, 1318, .018 * k, 1.6, 1.2); },
  glow: (t, k) => { [69, 74, 78, 81, 86, 90].forEach((m, i) => glass(t + i * .13, midi(m), .046 * k, 2.6, 1.3, -.5 + i * .2)); pad(t, [50, 57, 62, 66], .022 * k, .9, 4); },
  face: (t, k) => { pad(t, [50, 57, 62, 66, 69], .032 * k, .4, 3.6, .05); [81, 86, 90].forEach((m, i) => glass(t + .08 + i * .16, midi(m), .055 * k, 2.8, 1.3)); }, heart: (t, k) => { for (const [a, v] of [[0, 1], [.20, .62], [.95, .9], [1.15, .55]]) { tone(t + a, 66, env(t + a, .36 * v * k, .008, .26, .5), .26, "sine", 40); tone(t + a, 190, env(t + a, .20 * v * k, .006, .13, .5), .14, "triangle", 92); hiss(t + a, env(t + a, .16 * v * k, .003, .05, .4), .06, "lowpass", 620, .8, 220); } },
  /** a beam of light has no sound. But if it had one */
  beam: (t, k) => { pad(t, [57, 64, 69, 76], .024 * k, 1.6, 4, .1); tone(t, 2637, env(t, .010 * k, 1.4, 2.6, 1.3, .5), 4); gust(t, .035 * k, 1.4, 2, 2400, 5200, 3000, 1.2); },
  find: (t, k) => { pad(t, [45, 52, 57, 61, 64, 69], .032 * k, 1.2, 5, .06); [76, 81, 85, 88, 93].forEach((m, i) => glass(t + .5 + i * .17, midi(m), .036 * k, 2.8, 1.4, -.4 + i * .2)); },

  // broken bangles between three mirrors
  beads: (t, k) => { for (let i = 0; i < 16; i++) chip(t + rnd(0, .5) ** 1.2, rnd(1700, 5200), rnd(.02, .085) * k, rnd(.04, .14), .7, rnd(-.5, .5)); hiss(t, env(t, .05 * k, .05, .3, .4), .36, "bandpass", 4200, .8, 2400); },
  star: (t, k) => { const m = from([[62, 69, 74, 78], [59, 66, 71, 74], [57, 64, 69, 73], [55, 62, 67, 71]]); m.forEach((n, i) => pluck(t + i * .055, n, .075 * k, 2.4, 1, -.5 + i * .33)); glass(t + .2, midi(m[3] + 12), .03 * k, 2.4, 1.4); },

  // the night of nine nights
  garba: (t, k) => { const beat = .235; for (let b = 0; b < 24; b++) { const a = t + b * beat, p = b % 6, fade = b < 18 ? 1 : 1 - (b - 18) / 7; if (p === 0) drum(a, .34 * k * fade, 88); if (p === 3) drum(a, .24 * k * fade, 104, .1); if (p === 2 || p === 5) drum(a, .10 * k * fade, 170, -.2); if (p === 0 || p === 3 || p === 4) { stick(a, .17 * k * fade, -.45); stick(a + .012, .14 * k * fade, .5); } if (p === 0 || p === 2 || p === 3) for (let i = 0; i < 4; i++) chip(a + rnd(0, .03), rnd(5200, 8200), .012 * k * fade, .05, .5, rnd(-.8, .8)); } },
  catch: (t, k) => { bell(t, midi(74), .10 * k, 3, 1.1); [81, 86, 90, 93].forEach((m, i) => glass(t + .06 + i * .09, midi(m), .045 * k, 2.6, 1.3, -.3 + i * .2)); },

  // it breaks
  crack: (t, k) => { hiss(t, env(t, 1.5 * k, .001, .07, .8), .08, "highpass", 2200, .7); hiss(t, env(t, 1.7 * k, .001, .19, .7), .22, "bandpass", 1100, .6, 280); tone(t, 520, env(t, .30 * k, .001, .09, .6), .1, "triangle", 170); tone(t, 180, env(t, .55 * k, .001, .22, .5), .22, "sine", 58); for (let i = 0; i < 70; i++) { const u = rnd() ** 1.8; chip(t + .01 + u * 2.6, rnd(1500, 7600), rnd(.03, .16) * k * (1 - u * .75), rnd(.06, .5), 1.1, rnd(-.9, .9)); } },
  /** and time stands nearly still */
  slow: (t, k) => { tone(t, 98, env(t, .20 * k, .02, 4.5, .7), 4.5, "sine", 46); for (const [m, v] of [[74, .018], [81, .014], [86, .010], [93, .005]]) { const h = env(t + .2, v * k, .8, 6, 1.4, .5); tone(t + .2, midi(m), h, 6.8); tone(t + .2, midi(m), h, 6.8, "sine", midi(m), 7); } for (let i = 0; i < 22; i++) chip(t + rnd(.3, 5), rnd(1200, 3600), rnd(.008, .03) * k, rnd(.5, 1.4), 1.4, rnd(-.9, .9)); },
  shard: (t, k) => { const m = from([74, 76, 78, 81, 83, 86]); chip(t, midi(m + 12), .15 * k, .9, 1.3, rnd(-.4, .4)); glass(t + .02, midi(m), .05 * k, 2.2, 1.3); },
  /** all pieces go home, and gold runs into the gaps */
  mend: (t, k) => { for (let i = 0; i < 40; i++) { const u = i / 40; chip(t + 2.2 * u ** .7, rnd(1600, 5200), .022 * k * (.4 + u), .12, 1, rnd(-.9, .9) * (1 - u)); } gust(t, .12 * k, 1.9, .6, 300, 2600, 700, .7); pad(t + 1.6, [50, 57, 62, 66, 69, 74], .034 * k, .8, 5, .05); [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => glass(t + 2.2 + i * .11, midi(m), .040 * k, 3, 1.4, -.5 + i * .16)); },

  // without a light
  puff: (t, k) => { gust(t, .42 * k, .14, .55, 260, 760, 180, .55); hiss(t, env(t, .30 * k, .12, .5, .4), .7, "lowpass", 260, .7, 120, brown); chip(t + .7, 1480, .02 * k, 1.4, 1.5); },
  moon: (t, k) => { pad(t, [42, 49, 54, 61, 66], .030 * k, 2, 8, .3); [78, 85, 90].forEach((m, i) => glass(t + 1.4 + i * .8, midi(m), .024 * k, 4, 1.5, -.3 + i * .3)); },
  /** here, and there */
  answer: (t, k) => { glass(t, midi(78), .09 * k, 2, 1.2, -.8); glass(t + .16, midi(85), .05 * k, 2, 1.2, -.8); glass(t + 1.0, midi(85), .07 * k, 2.2, 1.3, .8); glass(t + 1.16, midi(90), .045 * k, 2.4, 1.3, .8); }, splash: (t, k) => { for (let i = 0; i < 7; i++) { const f = rnd(420, 1100); tone(t + i * .05, f, env(t + i * .05, .11 * k, .004, .08, .8, 1, rnd(-.5, .5)), .09, "sine", f * 1.6); } },

  // two mirrors face to face
  tunnel: (t, k) => { for (let i = 0; i < 26; i++) { const v = .13 * k * .86 ** i; chip(t + i * .30, 1244.5 * (1 - i * .004), v, .9, 1 + i * .04, i % 2 ? .75 : -.75); if (i < 12) glass(t + i * .30, 622.3, v * .3, 1.4, 1.4, i % 2 ? .6 : -.6); } pad(t, [39, 51, 58, 63], .024 * k, 2.6, 7, .3); },
  pass: (t, k) => { const i = Math.max(0, Math.round(k)) % 10, m = [63, 65, 67, 70, 72, 75, 72, 77, 79, 82][i]; pluck(t, m, .080, 2.6, 1, i % 2 ? .5 : -.5); pluck(t + .10, m + 7, .045, 2.2, 1.1, i % 2 ? .2 : -.2); chip(t + .02, midi(m + 24), .014, .8, 1.4); },
  // and then it is day
  sun: (t, k) => { pad(t, [38, 50, 57, 62, 66, 69, 74], .036 * k, 1.8, 7, .07); gust(t, .05 * k, 1.8, 2.4, 700, 3400, 1200, .7); [74, 78, 81, 86, 90, 93].forEach((m, i) => pluck(t + .7 + i * .22, m, .05 * k, 2.8, 1.2, -.5 + i * .2)); },
  harp: (t, k) => { const i = Math.max(0, Math.min(SCALE.length - 1, Math.round(k))); pluck(t, SCALE[i], .13, 2.2, 1, -.5 + i * .08); pluck(t + .05, SCALE[i] + 12, .025, 1.6, 1.2, .4); }, plink: (t, k) => { const m = midi([74, 78, 81, 86, 83, 78, 90, 81][turn++ % 8]); chip(t, m * 2, .13 * k, .6, 1.2, rnd(-.3, .3)); glass(t + .02, m, .085 * k, 1.8, 1.3); }, flare: (t, k) => { gust(t, .24 * k, .06, .4, 300, 1100, 300, .7); [81, 86, 90].forEach((m, i) => glass(t + .04 + i * .06, midi(m), .035 * k, 1.8, 1.2)); },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
export const SOUNDS = Object.keys(S);

/* What never stops: the air of a large room, the flame in her hand, wind, crickets, a lake. And birds, who only sing when they want to. */
let wind: GainNode | null = null, windy: BiquadFilterNode, night: GainNode, large: GainNode, lap: GainNode, burn: GainNode, burnF: BiquadFilterNode, sings = -1, rings = -1, snap = -1, then = -1;
function always() {
  const c = ctx!, loop = (b: AudioBuffer, to: AudioNode) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; }, g = (to: AudioNode = out) => { const q = c.createGain(); q.gain.value = 0; q.connect(to); return q; };
  wind = g(); windy = c.createBiquadFilter(); windy.type = "bandpass"; windy.frequency.value = 340; windy.Q.value = .6; windy.connect(wind); loop(noise, windy); const slow = c.createOscillator(), deep = c.createGain(); slow.frequency.value = .11; deep.gain.value = 130; slow.connect(deep).connect(windy.frequency); slow.start();
  large = g(); const low = c.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 210; low.connect(large); loop(brown, low); for (const [f, v] of [[73.4, .05], [110, .022], [146.8, .012]]) { const o = c.createOscillator(), q = c.createGain(), l = c.createOscillator(), d = c.createGain(); o.frequency.value = f; q.gain.value = v; l.frequency.value = .07 + v; d.gain.value = v * .6; l.connect(d).connect(q.gain); o.connect(q).connect(large); o.start(); l.start(); }
  burn = g(); burnF = c.createBiquadFilter(); burnF.type = "lowpass"; burnF.frequency.value = 520; burnF.connect(burn); loop(brown, burnF);
  lap = g(); const lp = c.createBiquadFilter(), sway = c.createGain(), o1 = c.createOscillator(), d1 = c.createGain(); lp.type = "lowpass"; lp.frequency.value = 420; sway.gain.value = .5; o1.frequency.value = .21; d1.gain.value = .45; o1.connect(d1).connect(sway.gain); o1.start(); lp.connect(sway).connect(lap); loop(brown, lp);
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
];
/** all from 0 to 1. speed: how fast the flame is moved, in screens a second */
export function air(n: { hall: number; wind: number; birds: number; night: number; water: number; flame: number; speed: number }) {
  if (!ctx || !wind || ctx.state !== "running") return; const t = ctx.currentTime; if (t - then < .06 && t >= then) return; then = t;
  wind.gain.setTargetAtTime(n.wind * .11, t, .4); windy.frequency.setTargetAtTime(240 + 330 * n.wind, t, .8); night.gain.setTargetAtTime(n.night * .0070, t, .8); lap.gain.setTargetAtTime(n.water * .16, t, .8); large.gain.setTargetAtTime(n.hall * .10, t, .9);
  const go = Math.min(1, n.speed * .55); burn.gain.setTargetAtTime(n.flame * (.035 + .34 * go), t, .05); burnF.frequency.setTargetAtTime(420 + 1100 * go, t, .05); if (muted) return;
  // a wick crackles now and then
  if (n.flame > .3 && t > snap) { snap = t + rnd(.5, 3.4); hiss(t + .02, env(t + .02, rnd(.012, .05) * n.flame, .001, .006, .5, 1, rnd(-.2, .2)), .008, "bandpass", rnd(1800, 4200), 1); }
  if (n.hall > .3 && t > rings) { rings = t + rnd(2.5, 8); chip(t + .05, midi(from(SCALE) + 24), .012 * n.hall, 1.2, 1.6, rnd(-.9, .9)); }
  if (n.birds > .04 && t > sings) { sings = t + rnd(1.1, 4.2) / (.30 + n.birds); from(BIRDS)(t + .05, (.05 + .10 * n.birds) * rnd(.5, 1), rnd(-.85, .85)); }
}
/** everything that still sounds goes away softly */
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : LOUD, ctx.currentTime, .05); }, 900); }
