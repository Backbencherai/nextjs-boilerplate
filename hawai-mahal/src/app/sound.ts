/* Every sound of this house is made on the spot: no recordings, only noise, sines and a wide sky to ring in. */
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
      weather();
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
/** a brass bell that hangs at a door */
const brass = (t: number, f: number, k: number, len = 1.8) => { for (const [m, v, l] of [[1, 1, 1], [2.02, .55, .8], [2.74, .40, .6], [3.76, .26, .42], [5.4, .18, .25], [6.8, .10, .18]]) { const g = env(t, k * v, .002, len * l, .8, .8); tone(t, f * m, g, len * l); } const h = env(t, k * .5, .001, .02, .5); hiss(t, h, .03, "highpass", 4000); };
/** rope and wood under load: a slow row of tiny jerks */
const creaky = (t: number, k: number, f: number, len: number, up = 1.3) => { const c = ctx!, g = env(t, k, len * .3, len * .7, .5), b = c.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 5; b.frequency.setValueAtTime(620, t); b.frequency.linearRampToValueAtTime(880, t + len); b.connect(g); const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * up, t + len * .6); o.frequency.linearRampToValueAtTime(f * .8, t + len); o.connect(b); o.start(t); o.stop(t + len + .05); };
/** rubber: something round that touches something round */
const bup = (t: number, k: number, f = 170 + Math.random() * 190) => { const g = env(t, k, .006, .07 + Math.random() * .05, .5); tone(t, f, g, .1, "sine", f * 1.45); };
const wood = (t: number, k: number, f = 260 + Math.random() * 300) => { const g = env(t, k, .001, .055, .5); tone(t, f, g, .06, "triangle", f * .7); const h = env(t, k * .5, .001, .018, .4); hiss(t, h, .02, "bandpass", 1500 + Math.random() * 1400, 1.2); };
const stone = (t: number, k: number) => { const g = env(t, k, .001, .10, .4); tone(t, 118 + Math.random() * 60, g, .1, "sine", 70); const h = env(t, k * .7, .001, .05, .4); hiss(t, h, .06, "bandpass", 640 + Math.random() * 500, 1); };
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
const SCALE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93];
const pad = (t: number, notes: number[], k: number, a: number, r: number, step = .07) => notes.forEach((m, i) => { const g = env(t + i * step, k, a, r, 1.1, .6); tone(t + i * step, midi(m), g, a + r); tone(t + i * step, midi(m), g, a + r * .7, "triangle", midi(m), 6); });
const air2 = (t: number, k: number, a: number, r: number, f: number, f2: number, f3 = f, q = .8) => { const g = env(t, k, a, r, .8); hiss(t, g, a, "bandpass", f, q, f2); hiss(t + a, g, r, "bandpass", f2, q, f3); };
const chirp = (t: number, k: number) => { const f = 2600 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const g = env(t + i * .11, k, .012, .06, .9, .5); tone(t + i * .11, f * (1 + .1 * Math.random()), g, .08, "sine", f * (1.25 + .3 * Math.random())); } };
let step = 0, puff = 0;

const S: Record<string, (t: number, k: number) => void> = {
  // hands
  tap: (t, k) => { const g = env(t, .08 * k, .002, .05, .3); tone(t, 760, g, .05, "sine", 1120); },
  page: (t, k) => air2(t, .10 * k, .14, .30, 420, 2100, 1300, .7), no: (t, k) => { const g = env(t, .12 * k, .01, .2, .3); tone(t, 210, g, .2, "triangle", 160); },
  shutter: (t, k) => { const g = env(t, .4 * k, .001, .03, .4); hiss(t, g, .04, "bandpass", 2600, .8); const h = env(t + .09, .32 * k, .001, .045, .4); hiss(t + .09, h, .05, "bandpass", 1500, .8); },
  tick: (t, k) => glass(t, 1180, .12 * k, .22, .3), chime: (t, k) => { const m = SCALE[Math.max(0, Math.round(k)) % SCALE.length]; glass(t, midi(m), .14, 2.6); glass(t + .13, midi(m + 7), .06, 2); }, pen: (t, k) => { const g = env(t, .05 * k, .03, .09, .3); hiss(t, g, .13, "bandpass", 3400 + Math.random() * 1800, 1.6); },
  stamp: (t, k) => { stone(t, .6 * k); const g = env(t, .3 * k, .001, .06, .4); hiss(t, g, .07, "lowpass", 900); },
  /** the button of a doorbell, and what it does inside the house */
  ding: (t, k) => { const g = env(t, .16 * k, .001, .03, .2); hiss(t, g, .04, "bandpass", 1900, 1.4); brass(t + .05, midi(88), .11 * k, 1.5); brass(t + .42, midi(84), .10 * k, 2.1); },
  // the first balloon
  blow: (t, k) => { const f = 420 + 380 * k; air2(t, .16, .09, .26, f, f * 1.7, f, 1.1); const g = env(t + .04, .020 + .022 * k, .05, .16, .3); tone(t + .04, 340 + 260 * k + (puff++ % 3) * 14, g, .2, "triangle", 390 + 330 * k); },
  leak: (t, k) => { const g = env(t, .10 * k, .02, .35, .3); hiss(t, g, .36, "bandpass", 1900, 3, 900); tone(t, 480, g, .3, "triangle", 300); },
  yes: (t, k) => { glass(t, midi(79), .13 * k, 2.4, 1.2); glass(t + .11, midi(86), .11 * k, 2.6, 1.2); }, leave: (t, k) => { bup(t, .16 * k, 210); air2(t + .05, .07 * k, .5, 1.2, 500, 1300, 700); },
  stream: (t, k) => { air2(t, .20 * k, 3.7, 1.5, 260, 2300, 420); for (let i = 0; i < 74; i++) { const u = 1 - (1 - i / 74) ** 1.7; bup(t + .1 + u * 4.5, (.03 + .10 * u) * k); } for (let i = 0; i < 24; i++) { const u = i / 24; glass(t + .15 + (1 - (1 - u) ** 1.4) * 4.0, midi(SCALE[i % 12] + (i > 11 ? 12 : 0)), .028 * k, 1.1, 1); } },
  pass: (t, k) => { const g = env(t, .46 * k, .34, .5, .5); hiss(t, g, .8, "lowpass", 900, .8, 180); bup(t + .30, .3 * k, 96); },
  chalk: (t, k) => { for (let i = 0; i < 8; i++) { const a = t + i * .19 + Math.random() * .04, g = env(a, .07 * k, .02, .11, .3); hiss(a, g, .14, "bandpass", 2700 + Math.random() * 1500, 2.4, 3900); } },
  build: (t, k) => { for (let i = 0; i < 60; i++) { const u = i / 60, a = t + .15 + (1 - (1 - u) ** 1.15) * 6.2 + Math.random() * .07; if (i % 3 === 0) stone(a, (.24 + .10 * Math.random()) * k); else wood(a, (.13 + .10 * Math.random()) * k); if (i % 7 === 5) glass(a, midi(SCALE[(i * 3) % 12]), .04 * k, 1, .8); } pad(t + 1, [43, 55, 62, 67], .026 * k, 3, 4.5); },
  gather: (t, k) => { air2(t, .13 * k, 2.2, 1.6, 300, 1500, 600); for (let i = 0; i < 46; i++) bup(t + Math.random() * 3.4, .055 * k); pad(t + .3, [55, 62, 67, 71, 74], .024 * k, 2.4, 3); },
  rope: (t, k) => { creaky(t, .10 * k, 46, .5); air2(t, .06 * k, .2, .4, 1500, 2600, 1200); }, tight: (t, k) => { for (let i = 0; i < 4; i++) creaky(t + i * .21, (.10 + .05 * i) * k, 44 + i * 9, .36, 1.5); },
  crack: (t, k) => { for (let i = 0; i < 9; i++) { const a = t + i * .055 + Math.random() * .03, g = env(a, .30 * k, .001, .035, .5); hiss(a, g, .04, "bandpass", 500 + Math.random() * 1100, 1.4); } stone(t + .1, .5 * k); },
  tear: (t, k) => { const g = env(t, 1.0 * k, .05, 2.7, .5); hiss(t, g, 2.7, "lowpass", 300, .8, 70, brown); const d = env(t, .55 * k, .01, .7, .3); tone(t, 74, d, .7, "sine", 31); for (let i = 0; i < 34; i++) { const a = t + Math.random() ** 1.6 * 2, h = env(a, .16 * k * Math.random(), .001, .05, .4); hiss(a, h, .06, "bandpass", 300 + Math.random() * 1200, 1.1); } },
  lift: (t, k) => { air2(t, .30 * k, 1.5, 2.2, 190, 1500, 400); pad(t + .2, [43, 50, 55, 59, 62, 67], .046 * k, 1.7, 4.2, .16); }, cloud: (t, k) => air2(t, .26 * k, 1.1, 1.7, 700, 2600, 500, .5),
  blue: (t, k) => { pad(t, [55, 62, 67, 71, 74, 79], .044 * k, .5, 5.4, .05); [79, 83, 86, 91].forEach((m, i) => glass(t + .1 + i * .13, midi(m), .06 * k, 2.8, 1.2)); },
  sign: (t, k) => { const g = env(t, .20 * k, .001, .16, .7); hiss(t, g, .18, "bandpass", 1300, 3); brass(t + .02, 620, .06 * k, .6); creaky(t + .1, .05 * k, 52, .5); glass(t + .35, midi(91), .07 * k, 2.6, 1.2); },
  // the way
  gust: (t, k) => air2(t, .24 * k, .8, 1.5, 260, 1100, 300, .7), bell: (t, k) => { brass(t, 1244, .20 * k, 2); brass(t + .23, 1244, .09 * k, 1.6); }, paper: (t, k) => { for (let i = 0; i < 3; i++) { const a = t + i * .07 + Math.random() * .02, g = env(a, .10 * k, .006, .05, .3); hiss(a, g, .06, "bandpass", 1400 + Math.random() * 1200, .9); } },
  note: (t, k) => { const i = Math.max(0, Math.round(k)); glass(t, midi(SCALE[(i * 2) % 9]), .085, 2.8, 1.2); glass(t + .16, midi(SCALE[(i * 2 + 2) % 11]), .05, 2.4, 1.2); }, creak: (t, k) => { creaky(t, .13 * k, 50, .62); creaky(t + .95, .08 * k, 43, .55); },
  write: (t, k) => { air2(t, .055 * k, .9, 1.4, 1800, 5200, 2600, 1.2); for (let i = 0; i < 9; i++) glass(t + i * .14, midi(SCALE[(i * 5) % 12] + 12), .022 * k, 1.8, 1.4); },
  thunder: (t, k) => { const g = env(t + .10, 1.25 * k, .05, 3.4, .9); hiss(t + .10, g, 3.4, "lowpass", 420, .7, 60, brown); for (let i = 0; i < 6; i++) { const a = t + .1 + i * .22 + Math.random() * .16, h = env(a, .7 * k * Math.random(), .02, .5, .8); hiss(a, h, .6, "lowpass", 520, .8, 90, brown); } const c = env(t + .07, .32 * k, .002, .12, .8); hiss(t + .07, c, .14, "bandpass", 1300, .7, 400); },
  pops: (t, k) => { for (let i = 0; i < 7; i++) { const a = t + i * .15 + Math.random() * .1, g = env(a, .20 * k, .001, .03, .9, .5); hiss(a, g, .04, "bandpass", 1200 + Math.random() * 900, .8); } }, hush: (t, k) => { stone(t, .35 * k); pad(t + .15, [55, 59, 62, 66], .030 * k, .8, 3.4); },
  again: (t, k) => { for (let i = 0; i < 22; i++) { const a = t + i * .10 + Math.random() * .05; bup(a, .09 * k, 200 + i * 9); if (i % 2) glass(a, midi(SCALE[i % 12]), .030 * k, 1.2, 1); } air2(t, .10 * k, 1.6, 1.2, 380, 1700, 700); },
  flame: (t, k) => { const g = env(t, .16 * k, .12, .7, .4); hiss(t, g, .8, "lowpass", 260, .8, 900, brown); glass(t + .2, midi(79), .035 * k, 2.4, 1.3); }, birds: (t, k) => { for (let i = 0; i < 5; i++) chirp(t + i * .55 + Math.random() * .3, .030 * k); },
  whirl: (t, k) => { air2(t, .26 * k, 1.3, 1.6, 300, 1900, 420); for (let i = 0; i < 38; i++) bup(t + .2 + Math.random() * 2.4, .06 * k); pad(t + .4, [48, 55, 60, 64, 67, 72], .030 * k, 1.4, 3.2, .12); },
  door: (t, k) => { wood(t, .30 * k, 190); creaky(t + .12, .10 * k, 58, 1.1, 1.5); creaky(t + .25, .07 * k, 66, 1.0, 1.4); }, always: (t, k) => { pad(t, [43, 55, 62, 67, 71, 74, 79], .056 * k, .9, 7, .08); [79, 86, 83, 91].forEach((m, i) => glass(t + .3 + i * .26, midi(m), .075 * k, 3.4, 1.4)); },
  // what a finger wakes up
  pop: (t, k) => { const g = env(t, .85 * k, .0008, .045, .6); hiss(t, g, .05, "bandpass", 1500, .6, 700); const h = env(t, .5 * k, .001, .07, .3); tone(t, 190, h, .08, "sine", 70); }, inflate: (t, k) => { air2(t, .12 * k, .16, .22, 520, 1200, 800, 1.2); const g = env(t, .03 * k, .1, .24, .3); tone(t, 330, g, .32, "triangle", 620); bup(t + .4, .10 * k, 240); },
  knock: (t, k) => { for (const a of [0, .17, .34]) { wood(t + a, .42 * k, 170); stone(t + a, .2 * k); } }, switch: (t, k) => { const g = env(t, .24 * k, .001, .02, .3); hiss(t, g, .03, "bandpass", 2600, 1.6); wood(t + .02, .12 * k, 520); },
  rocket: (t, k) => { const g = env(t, .055 * k, .05, .22, .8); tone(t, 700, g, .27, "sine", 1900); const b = env(t + .28, .65 * k, .004, 1.3, 1, .7); hiss(t + .28, b, 1.3, "lowpass", 700, .7, 90, brown); for (let i = 0; i < 26; i++) { const a = t + .5 + Math.random() * 1.3, h = env(a, .045 * k, .001, .02, .9, .5); hiss(a, h, .03, "bandpass", 3000 + Math.random() * 3000, 1.2); } },
  /** two sticks that meet, far below, and the drum: ONE two three ONE two three four five */
  dance: (t, k) => { const i = step++ % 8, a = [1, .35, .5, .9, .35, .5, .8, .4][i]; if (a > .7) { const g = env(t, .24 * k * a, .003, .16, .9, .5); tone(t, 104, g, .17, "sine", 62); } const f = 1180 + (i % 3) * 90, g = env(t, .085 * k * a, .001, .05, 1, .5); tone(t, f, g, .05, "triangle", f * .8); if (i % 2) { const h = env(t, .035 * k, .001, .03, 1, .4); hiss(t, h, .04, "highpass", 5200); } },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
export const SOUNDS = Object.keys(S);

/* The air itself: wind, rain, crickets. Always there, only more or less. */
let wind: GainNode | null = null, windy: BiquadFilterNode, rain: GainNode, night: GainNode, nextBird = 0;
function weather() {
  const c = ctx!, loop = (b: AudioBuffer, to: AudioNode) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; }, g = () => { const q = c.createGain(); q.gain.value = 0; q.connect(out); return q; };
  wind = g(); windy = c.createBiquadFilter(); windy.type = "bandpass"; windy.frequency.value = 340; windy.Q.value = .6; windy.connect(wind); loop(noise, windy); const slow = c.createOscillator(), deep = c.createGain(); slow.frequency.value = .11; deep.gain.value = 130; slow.connect(deep).connect(windy.frequency); slow.start();
  rain = g(); const r = c.createBiquadFilter(); r.type = "highpass"; r.frequency.value = 1300; const r2 = c.createBiquadFilter(); r2.type = "lowpass"; r2.frequency.value = 6500; r.connect(r2).connect(rain); loop(noise, r);
  night = g(); const o = c.createOscillator(), am = c.createGain(), l = c.createOscillator(), d = c.createGain(), l2 = c.createOscillator(), d2 = c.createGain(), gate = c.createGain(); o.frequency.value = 4300; am.gain.value = .5; l.frequency.value = 27; l.type = "square"; d.gain.value = .5; gate.gain.value = .5; l2.frequency.value = .8; l2.type = "square"; d2.gain.value = .5; l.connect(d).connect(am.gain); l2.connect(d2).connect(gate.gain); o.connect(am).connect(gate).connect(night); for (const x of [o, l, l2]) x.start();
}
export function air(n: { wind: number; rain: number; birds: number; night: number }) {
  if (!ctx || !wind || ctx.state !== "running") return; const t = ctx.currentTime; wind.gain.setTargetAtTime(n.wind * .11, t, .5); windy.frequency.setTargetAtTime(240 + 330 * n.wind, t, .8); rain.gain.setTargetAtTime(n.rain * .075, t, .4); night.gain.setTargetAtTime(n.night * .0035, t, .8);
  if (n.birds > .05 && t > nextBird) { nextBird = t + .7 + Math.random() * 2.6; if (!muted) chirp(t + .02, .022 * n.birds * (.5 + .7 * Math.random())); }
}
/** everything that still sounds goes away softly */
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : LOUD, ctx.currentTime, .05); }, 900); }
