/* Every sound of this universe is made on the spot: no recordings, only noise, sines and a very big echo. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false;

/** the echo of something without walls: it comes slowly and goes slowly, and loses its bright part first */
function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 4.6), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, dark = .05 + .5 * Math.exp(-t * 1.7); l += (Math.random() * 2 - 1 - l) * dark; d[i] = l * Math.exp(-t * 1.35) * Math.min(1, t / .05) * 1.25; } }
  return b;
}
/** call inside a tap */
export function unlock() {
  try {
    const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -13; press.ratio.value = 4; press.release.value = .3; press.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : .9; out.connect(press); const e = ctx.createConvolver(); e.buffer = echo(ctx); far = ctx.createGain(); far.gain.value = .55; far.connect(e).connect(out);
      const len = ctx.sampleRate * 3; noise = ctx.createBuffer(1, len, ctx.sampleRate); brown = ctx.createBuffer(1, len, ctx.sampleRate); const a = noise.getChannelData(0), b = brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { a[i] = Math.random() * 2 - 1; l = (l + .022 * a[i]) / 1.022; b[i] = l * 3.4; }
    }
    void ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
/** as soon as something can be heard */
/** nobody is looking: the sounds fall asleep a moment later, and wake up together with her */
let nap = 0;
export function sleep(gone: boolean) { clearTimeout(nap); if (!ctx) return; if (gone) nap = window.setTimeout(() => { if (document.hidden) void ctx?.suspend().catch(() => {}); }, 900); else void ctx.resume().catch(() => {}); }
export const heard = (f: () => void) => { if (!ctx) return; if (ctx.state === "running") f(); else void ctx.resume().then(f).catch(() => {}); };
export function mute(on: boolean) { muted = on; if (ctx) out.gain.setTargetAtTime(on ? 0 : .9, ctx.currentTime, .08); }

/** a gain that rises in a seconds and falls in r seconds */
function env(t: number, k: number, a: number, r: number, wet = .6, dry = 1) {
  const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, k), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r);
  if (dry) { const d = c.createGain(); d.gain.value = dry; g.connect(d).connect(out); } if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(far); } return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, detune = 0) { const o = ctx!.createOscillator(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(to); o.start(t); o.stop(t + len + .05); }
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = .8, f2 = f, src = noise) { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + .05); return b; }
const bell = (t: number, f: number, k: number, len = 2.6, wet = 1) => { const g = env(t, k, .005, len, wet, .7); tone(t, f, g, len); for (const [m, v, l] of [[2.76, .3, .4], [5.4, .12, .18]]) { if (f * m > 16000) break; const h = env(t, k * v, .003, len * l, wet, .7); tone(t, f * m, h, len * l); } };
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
const YAMAN = [63, 65, 67, 69, 70, 72, 74, 75, 77, 79, 81, 82, 84];
const beat = (t: number, k: number) => { for (const [d, f, v] of [[0, 62, 1], [.21, 54, .75]]) { const g = env(t + d, k * v, .012, .26, .35); tone(t + d, f * 1.5, g, .28, "sine", f * .7); } };
const pad = (t: number, notes: number[], k: number, a: number, r: number) => notes.forEach((m, i) => { const g = env(t + i * .09, k, a, r, 1.2, .5); tone(t + i * .09, midi(m), g, a + r); tone(t + i * .09, midi(m) * 2.003, g, a + r * .5, "sine", midi(m) * 2.003, 5); });

const S: Record<string, (t: number, k: number) => void> = {
  tap: (t, k) => { const g = env(t, .09 * k, .002, .06, .5); tone(t, 980, g, .06, "sine", 1480); },
  page: (t, k) => { const g = env(t, .11 * k, .16, .34, .6); hiss(t, g, .5, "bandpass", 420, .7, 2100); },
  stamp: (t, k) => { const g = env(t, .8 * k, .003, .22, .5); tone(t, 130, g, .2, "sine", 52); const h = env(t, .25 * k, .002, .05, .4); hiss(t, h, .06, "lowpass", 1400); },
  pop: (t, k) => { const g = env(t, .22 * k, .004, .10, .5); tone(t, 320, g, .1, "sine", 760); },
  no: (t, k) => { const g = env(t, .14 * k, .01, .2, .3); tone(t, 220, g, .2, "triangle", 170); },
  key: (t, k) => { const g = env(t, .07 * k, .002, .10, .6); tone(t, midi(YAMAN[Math.floor(Math.random() * 13)] + 12), g, .1); },
  tick: (t, k) => bell(t, 1180, .16 * k, .22, .3),
  /** something very light touches the ground of the Moon, heard through a suit */
  land: (t, k) => { for (const [d, f, v] of [[0, 92, .5], [.62, 78, .24], [.98, 70, .10]]) { const g = env(t + d, v * k, .012, .20, .35); tone(t + d, f, g, .22, "sine", f * .55); const h = env(t + d, v * .22 * k, .02, .16, .3); hiss(t + d, h, .2, "lowpass", 420, .5); } },
  shutter: (t, k) => { const g = env(t, .4 * k, .001, .03, .4); hiss(t, g, .04, "bandpass", 2600, .8); const h = env(t + .09, .32 * k, .001, .045, .4); hiss(t + .09, h, .05, "bandpass", 1500, .8); },
  chime: (t, k) => { const i = Math.max(0, Math.round(k)) % YAMAN.length; bell(t, midi(YAMAN[i]), .18, 3.2); bell(t + .16, midi(YAMAN[i] + 7), .08, 2.6); },
  heart: (t, k) => beat(t, .85 * k),
  /** flying from one world to the next */
  fly: (t, k) => { const g = env(t, .15 * k, .9, 1.5, .9); hiss(t, g, 1, "bandpass", 170, .8, 900); hiss(t + .95, g, 1.4, "bandpass", 900, .8, 210); const h = env(t, .14 * k, .8, 1.4, .5); tone(t, 52, h, 2.2, "sine", 38); },
  // the beginning. k: how much of it is still to come, for a finger that is heard late
  hold: (t, k) => { const L = Math.max(.12, 1.6 * k), g = env(t, .34, L * .95, .22, .7); tone(t, 150 - 112 * k, g, L + .2, "sine", 150); tone(t, 151 - 112.4 * k, g, L + .2, "triangle", 151); const h = env(t, .10, L * .95, .2, 1); hiss(t, h, L + .2, "bandpass", 3400 - 3140 * k, 1.4, 3400); [51, 58, 63, 67, 70, 75].forEach((m, i) => { const q = env(t + i * .2 * k, .028, Math.max(.05, L - i * .2 * k), .3, 1.3, .4); tone(t + i * .2 * k, midi(m), q, Math.max(.05, L - i * .2 * k) + .2, "sine", midi(m) * 1.06); }); },
  fall: (t, k) => { const L = Math.max(.1, 1.86 * k), g = env(t, .40, L * .96, .05, .5); tone(t, 90 + 550 * (1 - k), g, L, "sine", 640); tone(t, 45, g, L, "sawtooth", 200); const h = env(t, .26, L * .97, .04, .8); hiss(t, h, L, "bandpass", 400, 1.2, 7200); const q = env(t, .05, L * .97, .04, 1); tone(t, 700, q, L, "sine", 4200); },
  bang: (t, k) => {
    const g = env(t, 1.15 * k, .012, 3.8, .7); tone(t, 118, g, 3.6, "sine", 24); const a = env(t, .85 * k, .008, 2.4, .9); hiss(t, a, 2.4, "lowpass", 7200, .5, 130); const b = env(t, .9 * k, .05, 7.5, .6); hiss(t, b, 7.4, "lowpass", 190, .7, 60, brown); const c = env(t + .02, .20 * k, .6, 4.6, 1.2, .5); hiss(t + .02, c, 5, "highpass", 2600, .5, 900);
    for (let i = 0; i < 40; i++) { const u = Math.random(), at = t + .3 + u * u * 4.5, q = env(at, .035 * k * (1 - u * .6), .002, .09, 1); tone(at, 1800 + Math.random() * 5200, q, .1); }
  },
  /** the name comes together */
  name: (t, k) => { pad(t, [39, 51, 58, 63, 67, 70, 75], .055 * k, 1.9, 5.5); for (let i = 0; i < 26; i++) bell(t + .3 + Math.random() * 2.2, midi(YAMAN[Math.floor(Math.random() * 13)] + 12), .016 * k, 1.5, 1.4); },
  stars: (t, k) => { for (let i = 0; i < 34; i++) bell(t + Math.random() * 3, midi(YAMAN[Math.floor(Math.random() * 13)] + (Math.random() < .5 ? 12 : 24)), .014 * k, 1.3, 1.5); },
  meet: (t, k) => { const g = env(t, .30 * k, 2.6, 4, .8); hiss(t, g, 6.4, "lowpass", 120, .7, 260, brown); pad(t + .8, [46, 53, 58, 62, 65], .034 * k, 2.4, 4); },
  // the black hole
  hole: (t, k) => { const g = env(t, .55 * k, 3, 6, .7); tone(t, 41, g, 9, "sine", 27); tone(t, 41.7, g, 9, "sine", 27.3); const h = env(t + 4.4, .5 * k, 4.2, .5, .9); hiss(t + 4.4, h, 4.6, "bandpass", 120, 1.1, 1500, brown); const q = env(t + 4.4, .10 * k, 4.2, .5, 1); tone(t + 4.4, 180, q, 4.6, "sine", 1300); },
  pass: (t, k) => { const g = env(t, .24 * k, .30, .55, .9); hiss(t, g, .32, "bandpass", 260, .9, 2600); hiss(t + .3, g, .6, "bandpass", 2600, .8, 300); bell(t + .3, midi(YAMAN[Math.floor(Math.random() * 13)]), .06 * k, 2.4, 1.3); },
  // the sun and its worlds
  dust: (t, k) => { const g = env(t, .4 * k, 2.4, 1, .6); hiss(t, g, 3.4, "lowpass", 90, .8, 420, brown); const h = env(t + 1, .16 * k, 2, .2, 1); tone(t + 1, 110, h, 2.2, "sine", 330); },
  ignite: (t, k) => { const g = env(t, .8 * k, .02, 2.6, .8); tone(t, 96, g, 2.4, "sine", 36); const h = env(t, .34 * k, .03, 1.7, 1); hiss(t, h, 1.8, "lowpass", 3800, .5, 240); pad(t + .1, [51, 58, 63, 67, 72], .05 * k, .5, 5); },
  worlds: (t, k) => { for (let i = 0; i < 7; i++) { const a = t + i * .42, g = env(a, .24 * k, .05, .8, .7); tone(a, 150 - i * 9, g, .8, "sine", 50); bell(a + .2, midi(YAMAN[i + 2]), .06 * k, 2.4, 1.2); } },
  words: (t, k) => { const g = env(t, .13 * k, 1.4, 3.4, 1); hiss(t, g, 4.8, "bandpass", 900, .7, 2600); for (let i = 0; i < 60; i++) { const at = t + .4 + Math.random() * 5, q = env(at, .016 * k, .004, .12, 1.2); tone(at, midi(YAMAN[Math.floor(Math.random() * 13)] + 12), q, .13, "triangle"); } },
  lights: (t, k) => { bell(t, midi(70), .13 * k, 4, 1.4); bell(t + .7, midi(75), .13 * k, 4.6, 1.4); },
  // the way down
  wind: (t, k) => { const g = env(t, .42 * k, 1.4, 5.2, .5); hiss(t, g, 6.6, "bandpass", 260, .6, 760); hiss(t, g, 6.6, "lowpass", 160, .8, 90, brown); },
  thunder: (t, k) => { const g = env(t, .8 * k, .02, 2.6, .9); hiss(t, g, 2.6, "lowpass", 900, .6, 70, brown); const h = env(t, .22 * k, .004, .25, .9); hiss(t, h, .3, "bandpass", 1500, .6, 300); for (let i = 0; i < 5; i++) { const a = t + .2 + Math.random() * 1.5, q = env(a, .35 * k * Math.random(), .02, .6, .8); hiss(a, q, .6, "lowpass", 220, .7, 90, brown); } },
  /** a warm night over a town: crickets, somebody's scooter far away */
  night: (t, k) => { const g = env(t, .055 * k, 1.5, 15, .3); hiss(t, g, 16, "lowpass", 420, .6, 380, brown); for (let v = 0; v < 3; v++) { const f = 4100 + v * 330, c = ctx!; for (let i = 0; i < 26; i++) { const a = t + .8 + v * .23 + i * (.56 + v * .05) + Math.random() * .04; for (let j = 0; j < 3; j++) { const q = env(a + j * .045, .0085 * k, .006, .026, .2); tone(a + j * .045, f, q, .034); } } void c; } const s = env(t + 5, .05 * k, 2.4, 3, .5); tone(t + 5, 92, s, 5.4, "sawtooth", 74); },
  beep: (t, k) => { const g = env(t, .10 * k, .003, .09, .3); tone(t, 1000, g, .1); const h = env(t, .15 * k, .002, .05, .4); hiss(t, h, .06, "bandpass", 1900, .8); },
  /** the film runs through the projector */
  reel: (t, k) => { const c = ctx!, n = Math.floor(c.sampleRate * 9), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 9 * 21; i++) { const at = Math.floor((i / 21) * c.sampleRate + Math.random() * 90), v = .5 + .5 * Math.random(); for (let j = 0; j < 420 && at + j < n; j++) d[at + j] += (Math.random() * 2 - 1) * Math.exp(-j / 60) * v * .5; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 1700; f.Q.value = .6; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.075 * k, t + .3); g.gain.setValueAtTime(.075 * k, t + 6); g.gain.exponentialRampToValueAtTime(.0001, t + 9); s.connect(f).connect(g); g.connect(out); s.start(t); },
  /** the clock stands still */
  still: (t, k) => { bell(t, midi(63), .16 * k, 5, 1.4); bell(t + .05, midi(70), .10 * k, 5, 1.4); beat(t + .9, .6 * k); beat(t + 1.9, .5 * k); },
  rise: (t, k) => { [39, 51, 58, 63, 67, 70, 75, 79, 82].forEach((m, i) => { const g = env(t + i * .4, .040 * k, 2, 5.5 - i * .2, 1.2, .5); tone(t + i * .4, midi(m), g, 7.6); tone(t + i * .4, midi(m), g, 7.6, "triangle", midi(m), 7); }); const h = env(t, .12 * k, 3, 4, .8); hiss(t, h, 7, "bandpass", 260, .5, 2400); },
  /** two wooden sticks of the dance */
  stick: (t, k) => { const f = 900 + Math.random() * 240, g = env(t, .30 * k, .001, .07, .6); tone(t, f, g, .06, "triangle", f * .8); const h = env(t, .10 * k, .001, .02, .5); hiss(t, h, .03, "highpass", 2600); },
  flare: (t, k) => { const g = env(t, .3 * k, .08, 1.3, .9); hiss(t, g, 1.4, "lowpass", 900, .7, 160, brown); const i = Math.floor(Math.random() * 9); bell(t + .05, midi(YAMAN[i]), .12 * k, 2.8, 1.2); bell(t + .2, midi(YAMAN[i + 2]), .07 * k, 2.6, 1.2); },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
/** everything that still sounds goes away softly */
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : .9, ctx.currentTime, .05); }, 700); }
