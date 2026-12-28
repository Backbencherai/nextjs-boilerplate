/* Every sound of this desert is made on the spot: no recordings, only noise, sines and a wide sky to ring in. A tile sounds
   the way its size sounds: the smallest one ticks, the tallest one can only be felt. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false; const LOUD = .85;

function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 2.8), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, dark = .05 + .7 * Math.exp(-t * 2.4); l += (Math.random() * 2 - 1 - l) * dark; d[i] = l * Math.exp(-t * 2.1) * Math.min(1, t / .03); } }
  return b;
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

/** a gain that rises in a seconds and falls in r seconds */
function env(t: number, k: number, a: number, r: number, wet = .6, dry = 1) {
  const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, k), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r);
  if (dry) { const d = c.createGain(); d.gain.value = dry; g.connect(d).connect(out); } if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(far); } return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, detune = 0) { const o = ctx!.createOscillator(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(to); o.start(t); o.stop(t + len + .05); return o; }
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = .8, f2 = f, src = noise) { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + .05); return b; }
/** a small glass bell */
const glass = (t: number, f: number, k: number, len = 2.2, wet = 1) => { const g = env(t, k, .005, len, wet, .7); tone(t, f, g, len); for (const [m, v, l] of [[2, .16, .5], [3.01, .07, .3], [5.2, .03, .16]]) { if (f * m > 15000) break; const h = env(t, k * v, .004, len * l, wet, .7); tone(t, f * m, h, len * l); } };
/** a tile that is hit by another one. size: 0 the smallest, 12 the tallest */
const FACE = (q: number) => 2300 * Math.exp(-q * .355);
const clack = (t: number, q: number, k: number, wet = .5) => {
  const f = FACE(q) * (.97 + .06 * Math.random()), len = .026 + .035 * q ** 1.12, hard = Math.min(9000, 3000 + f * 2.2) * Math.exp(-q * .10), g = env(t, k * .62, .0012, len, wet); tone(t, f, g, len, "sine", f * .82);
  const h = env(t, k * .30, .001, len * .55, wet); tone(t, f * 2.41, h, len * .55, "sine", f * 2.2); const w = env(t, k * .16, .001, len * .3, wet); tone(t, f * 4.3, w, len * .3); const n = env(t, k * .58, .0008, .010 + .008 * q, wet); hiss(t, n, .03 + .012 * q, "bandpass", hard, .7, hard * .5);
  if (q > 5) { const b = env(t, k * .05 * (q - 4), .004, .12 + .06 * (q - 5), .7); hiss(t, b, .2 + .08 * (q - 5), "lowpass", 340, .7, 70, brown); }
};
/** salt that rains down again */
const spray = (t: number, k: number, len: number, f = 5200) => { const g = env(t, k, len * .12, len * .88, .8); hiss(t, g, len, "bandpass", f, .5, f * .45); };
/** a tower that begins to lean: a slow row of tiny jerks */
const creaky = (t: number, k: number, f: number, len: number, up = 1.3) => { const c = ctx!, g = env(t, k, len * .35, len * .65, .8), b = c.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 4; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(520, t + len); b.connect(g); const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * up, t + len * .6); o.frequency.linearRampToValueAtTime(f * .8, t + len); o.connect(b); o.start(t); o.stop(t + len + .05); };
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
const SCALE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93];
const pad = (t: number, notes: number[], k: number, a: number, r: number, step = .07) => notes.forEach((m, i) => { const g = env(t + i * step, k, a, r, 1.1, .6); tone(t + i * step, midi(m), g, a + r); tone(t + i * step, midi(m), g, a + r * .7, "triangle", midi(m), 6); });
const gust = (t: number, k: number, a: number, r: number, f: number, f2: number, f3 = f, q = .8) => { const g = env(t, k, a, r, .8); hiss(t, g, a, "bandpass", f, q, f2); hiss(t + a, g, r, "bandpass", f2, q, f3); };
let step = 0, note = 0;

const S: Record<string, (t: number, k: number) => void> = {
  // hands: everything one can press is a small tile
  tap: (t, k) => clack(t, .6, .20 * k, .2), topple: (t, k) => { clack(t, 1.5, .24 * k, .25); clack(t + .15, 2.4, .20 * k, .3); }, rise: (t, k) => { gust(t, .035 * k, .05, .09, 900, 2100, 1500); clack(t + .10, 1.1, .12 * k, .2); },
  page: (t, k) => gust(t, .10 * k, .14, .30, 420, 2100, 1300, .7), no: (t, k) => { clack(t, 4.2, .20 * k, .2); clack(t + .11, 4.8, .18 * k, .2); }, switch: (t, k) => { clack(t, 1.2, .22 * k, .2); clack(t + .035, .4, .12 * k, .2); },
  shutter: (t, k) => { const g = env(t, .4 * k, .001, .03, .4); hiss(t, g, .04, "bandpass", 2600, .8); const h = env(t + .09, .32 * k, .001, .045, .4); hiss(t + .09, h, .05, "bandpass", 1500, .8); },
  tick: (t, k) => clack(t, .2, .24 * k, .3), chime: (t, k) => { const m = SCALE[Math.max(0, Math.round(k)) % SCALE.length]; glass(t, midi(m), .14, 2.6); glass(t + .13, midi(m + 7), .06, 2); }, pen: (t, k) => { const g = env(t, .05 * k, .03, .09, .3); hiss(t, g, .13, "bandpass", 3400 + Math.random() * 1800, 1.6); },
  paper: (t, k) => { for (let i = 0; i < 3; i++) { const a = t + i * .07 + Math.random() * .02, g = env(a, .10 * k, .006, .05, .3); hiss(a, g, .06, "bandpass", 1400 + Math.random() * 1200, .9); } }, stamp: (t, k) => { clack(t, 6, .5 * k, .3); const g = env(t, .3 * k, .001, .06, .4); hiss(t, g, .07, "lowpass", 900); },
  // one tile. k: 0 to 12, the smallest to the tallest
  hit: (t, k) => clack(t, k, .30 + .055 * k, .35 + .05 * k), rock: (t, k) => clack(t, 1.6, .13 * k, .3), slide: (t, k) => gust(t, .03 * k, .02, .06, 2400, 1600), drop: (t, k) => { clack(t, 3.4, .30 * k, .4); clack(t + .09, 3.6, .13 * k, .4); clack(t + .15, 3.7, .06 * k, .4); }, up: (t, k) => { gust(t, .10 * k, .30, .25, 500, 2600, 1500, .7); for (let i = 0; i < 16; i++) clack(t + .04 + i * .028 + Math.random() * .02, .6 + Math.random(), .035 * k, .4); },
  // the start
  yes: (t, k) => { glass(t, midi(79), .11 * k, 2.4, 1.2); glass(t + .11, midi(86), .09 * k, 2.6, 1.2); },
  lean: (t, k) => { creaky(t, .16 * k, 31, 1.5, 1.4); creaky(t + .9, .20 * k, 38, 1.7, 1.7); gust(t + 1.2, .22 * k, 1.5, .5, 110, 900, 300, .7); },
  slam: (t, k) => { const g = env(t, 1.15 * k, .006, 3.4, .9); hiss(t, g, 3.4, "lowpass", 460, .8, 46, brown); const d = env(t, .75 * k, .004, 1.5, .6); tone(t, 62, d, 1.5, "sine", 24); clack(t, 11.5, .55 * k, .9); spray(t + .12, .24 * k, 3.6); for (let i = 0; i < 26; i++) { const a = t + .2 + Math.random() ** 1.5 * 2.4, h = env(a, .08 * k * Math.random(), .001, .03, .6); hiss(a, h, .04, "bandpass", 1600 + Math.random() * 3800, 1.1); } },
  rain: (t, k) => { for (let i = 0; i < 150; i++) { const u = i / 150, a = t + .12 + 1.75 * u ** .8 + Math.random() * .05; clack(a, .5 + 1.6 * Math.random(), (.05 + .05 * Math.random()) * k * (1 - .4 * u), .35); } spray(t + .1, .07 * k, 2.1, 7000); },
  title: (t, k) => { pad(t, [55, 62, 67, 71, 74, 79], .040 * k, .4, 5.2, .05); [79, 83, 86, 91].forEach((m, i) => glass(t + .1 + i * .13, midi(m), .055 * k, 2.8, 1.2)); },
  // the way
  gust: (t, k) => gust(t, .22 * k, .8, 1.5, 260, 1100, 300, .7), place: (t, k) => { const i = note++ % 6; pad(t, [[55, 62, 67], [57, 64, 69], [59, 62, 67], [60, 64, 71], [62, 67, 71], [55, 67, 74]][i], .026 * k, .25, 2.6, .04); glass(t + .05, midi([79, 81, 83, 84, 86, 91][i]), .05 * k, 2.4, 1.2); },
  light: (t, k) => { gust(t, .05 * k, 1.1, 1.4, 1800, 5200, 2600, 1.2); [74, 79, 83, 86, 91].forEach((m, i) => glass(t + .1 + i * .17, midi(m), .032 * k, 2.6, 1.4)); }, flame: (t, k) => { const g = env(t, .16 * k, .12, .7, .4); hiss(t, g, .8, "lowpass", 260, .8, 900, brown); glass(t + .2, midi(79), .030 * k, 2.4, 1.3); },
  heart: (t, k) => { for (const [a, v] of [[0, 1], [.20, .62], [.95, .9], [1.15, .55]]) { const g = env(t + a, .60 * v * k, .008, .26, .5); tone(t + a, 66, g, .26, "sine", 40); } },
  /** the last tile falls: everything holds its breath, then it lies */
  last: (t, k) => { clack(t + .60, 1.8, .55 * k, 1.1); const g = env(t + .62, .5 * k, .01, 1.8, .8); tone(t + .62, 58, g, 1.8, "sine", 34); pad(t + .72, [43, 55, 62, 67, 71, 74, 79], .044 * k, .5, 6, .06); [79, 86, 83, 91].forEach((m, i) => glass(t + .85 + i * .2, midi(m), .065 * k, 3.4, 1.4)); },
  hold: (t, k) => { clack(t, 7.4, .62 * k, .9); clack(t + .03, 8.6, .5 * k, .9); const g = env(t, .6 * k, .006, 1.2, .8); tone(t, 74, g, 1.2, "sine", 41); pad(t + .10, [50, 57, 62, 66, 69, 74], .050 * k, .35, 6.5, .06); [81, 86, 90, 93].forEach((m, i) => glass(t + .2 + i * .18, midi(m), .06 * k, 3.2, 1.4)); },
  groan: (t, k) => { creaky(t, .13 * k, 44, .7, 1.5); gust(t + .1, .13 * k, .55, .3, 160, 700, 300, .7); },
  // what a finger wakes up
  knock: (t, k) => { clack(t, 6.6, .46 * k, .5); clack(t + .11, 7.2, .20 * k, .6); }, rocket: (t, k) => { const b = env(t, .5 * k, .004, 1.3, 1, .7); hiss(t, b, 1.3, "lowpass", 700, .7, 90, brown); for (let i = 0; i < 26; i++) { const a = t + .2 + Math.random() * 1.3, h = env(a, .045 * k, .001, .02, .9, .5); hiss(a, h, .03, "bandpass", 3000 + Math.random() * 3000, 1.2); } },
  /** two sticks that meet, far away, and the drum: ONE two three ONE two three four five */
  dance: (t, k) => { const i = step++ % 8, a = [1, .35, .5, .9, .35, .5, .8, .4][i]; if (a > .7) { const g = env(t, .42 * k * a, .003, .16, .9, .6); tone(t, 104, g, .17, "sine", 62); } const f = 1180 + (i % 3) * 90, g = env(t, .14 * k * a, .001, .05, 1, .6); tone(t, f, g, .05, "triangle", f * .8); if (i % 2) { const h = env(t, .035 * k, .001, .03, 1, .4); hiss(t, h, .04, "highpass", 5200); } },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
export const SOUNDS = Object.keys(S);

/* What never stops: the wind, crickets at night, and the rattle of thousands of tiles while a wave runs through them. */
let wind: GainNode | null = null, windy: BiquadFilterNode, night: GainNode, thin: GainNode, thick: GainNode, fast: AudioBufferSourceNode[] = [];
/** so many clicks in a second, in a ring that never ends */
function clicks(c: AudioContext, many: number, len: number) {
  const r = c.sampleRate, n = Math.floor(r * len), b = c.createBuffer(2, n, r), L = b.getChannelData(0), R = b.getChannelData(1), all = Math.floor(many * len);
  for (let i = 0; i < all; i++) { const at = Math.floor(((i + Math.random()) / all) * n), f = 1500 + 2100 * Math.random(), g = f * (2.3 + .4 * Math.random()), k = .10 + .32 * Math.random() ** 2, w = Math.random(), m = Math.floor(r * .016); for (let j = 0; j < m; j++) { const t = j / r, v = k * (Math.sin(6.2832 * f * t) * Math.exp(-t * 330) + .5 * Math.sin(6.2832 * g * t) * Math.exp(-t * 620) + .55 * (Math.random() * 2 - 1) * Math.exp(-t * 1500)), q = (at + j) % n; L[q] += v * (1 - .7 * w); R[q] += v * (.3 + .7 * w); } } return b;
}
function always() {
  const c = ctx!, loop = (b: AudioBuffer, to: AudioNode) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; }, g = (to: AudioNode = out) => { const q = c.createGain(); q.gain.value = 0; q.connect(to); return q; };
  wind = g(); windy = c.createBiquadFilter(); windy.type = "bandpass"; windy.frequency.value = 340; windy.Q.value = .6; windy.connect(wind); loop(noise, windy); const slow = c.createOscillator(), deep = c.createGain(); slow.frequency.value = .11; deep.gain.value = 130; slow.connect(deep).connect(windy.frequency); slow.start();
  const room = c.createGain(); room.gain.value = 1; room.connect(out); const send = c.createGain(); send.gain.value = .5; room.connect(send).connect(far); thin = g(room); thick = g(room); fast = [loop(clicks(c, 17, 2.9), thin), loop(clicks(c, 120, 3.1), thick)];
  night = g(); const o = c.createOscillator(), am = c.createGain(), l = c.createOscillator(), d = c.createGain(), l2 = c.createOscillator(), d2 = c.createGain(), gate = c.createGain(); o.frequency.value = 4300; am.gain.value = .5; l.frequency.value = 27; l.type = "square"; d.gain.value = .5; gate.gain.value = .5; l2.frequency.value = .8; l2.type = "square"; d2.gain.value = .5; l.connect(d).connect(am.gain); l2.connect(d2).connect(gate.gain); o.connect(am).connect(gate).connect(night); for (const x of [o, l, l2]) x.start();
}
/** all from 0 to 1; rattle: how many tiles are falling right now */
export function air(n: { wind: number; night: number; rattle: number }) {
  if (!ctx || !wind || ctx.state !== "running") return; const t = ctx.currentTime, r = Math.max(0, Math.min(1, n.rattle)); wind.gain.setTargetAtTime(n.wind * .11, t, .5); windy.frequency.setTargetAtTime(240 + 330 * n.wind, t, .8); night.gain.setTargetAtTime(n.night * .003, t, .8);
  thin.gain.setTargetAtTime(r < .02 ? 0 : .62 * Math.min(1, r * 5) * (1 - .6 * r), t, r < .02 ? .05 : .03); thick.gain.setTargetAtTime(.80 * Math.max(0, r - .10) ** .8, t, .05); for (const s of fast) s.playbackRate.setTargetAtTime(.86 + .30 * r, t, .1);
}
/** everything that still sounds goes away softly */
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : LOUD, ctx.currentTime, .05); }, 900); }
