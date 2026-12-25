/* Every sound of this heart is made on the spot: no recordings, only noise, sines and a room of gold to ring in. */
declare global { interface Window { __audio?: AudioContext | null } }

let ctx: AudioContext | null = null, out: GainNode, far: GainNode, noise: AudioBuffer, brown: AudioBuffer;
let muted = false;

function echo(c: AudioContext) {
  const n = Math.floor(c.sampleRate * 3.6), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, dark = .06 + .6 * Math.exp(-t * 2); l += (Math.random() * 2 - 1 - l) * dark; d[i] = l * Math.exp(-t * 1.7) * Math.min(1, t / .02) * 1.2; } }
  return b;
}
/** call inside a tap */
export function unlock() {
  try {
    const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback";
    if (!ctx) {
      ctx = window.__audio ?? new AudioContext(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -12; press.ratio.value = 4; press.release.value = .3; press.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = muted ? 0 : .9; out.connect(press); const e = ctx.createConvolver(); e.buffer = echo(ctx); far = ctx.createGain(); far.gain.value = .5; far.connect(e).connect(out);
      const len = ctx.sampleRate * 3; noise = ctx.createBuffer(1, len, ctx.sampleRate); brown = ctx.createBuffer(1, len, ctx.sampleRate); const a = noise.getChannelData(0), b = brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { a[i] = Math.random() * 2 - 1; l = (l + .022 * a[i]) / 1.022; b[i] = l * 3.4; }
    }
    void ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
let nap = 0;
/** nobody is looking: the sounds fall asleep a moment later, and wake up together with her */
export function sleep(gone: boolean) { clearTimeout(nap); if (!ctx) return; if (gone) nap = window.setTimeout(() => { if (document.hidden) void ctx?.suspend().catch(() => {}); }, 900); else void ctx.resume().catch(() => {}); }
/** as soon as something can be heard */
export const heard = (f: () => void) => { if (!ctx) return; if (ctx.state === "running") f(); else void ctx.resume().then(f).catch(() => {}); };
export function mute(on: boolean) { muted = on; if (ctx) out.gain.setTargetAtTime(on ? 0 : .9, ctx.currentTime, .08); }

/** a gain that rises in a seconds and falls in r seconds */
function env(t: number, k: number, a: number, r: number, wet = .6, dry = 1) {
  const c = ctx!, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, k), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r);
  if (dry) { const d = c.createGain(); d.gain.value = dry; g.connect(d).connect(out); } if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(far); } return g;
}
function tone(t: number, f: number, to: AudioNode, len: number, type: OscillatorType = "sine", f2 = f, detune = 0) { const o = ctx!.createOscillator(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(to); o.start(t); o.stop(t + len + .05); }
function hiss(t: number, to: AudioNode, len: number, type: BiquadFilterType, f: number, q = .8, f2 = f, src = noise) { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = src; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b).connect(to); s.start(t, Math.random() * 2); s.stop(t + len + .05); return b; }
/** a small bar of metal */
const bell = (t: number, f: number, k: number, len = 2.6, wet = 1) => { const g = env(t, k, .004, len, wet, .7); tone(t, f, g, len); for (const [m, v, l] of [[2.76, .3, .4], [5.4, .12, .18]]) { if (f * m > 16000) break; const h = env(t, k * v, .003, len * l, wet, .7); tone(t, f * m, h, len * l); } };
/** a gold wheel that touches another one */
const ping = (t: number, k: number, f = 2600 + Math.random() * 4200) => { const g = env(t, k, .001, .10 + Math.random() * .22, 1, .7); tone(t, f, g, .3); tone(t, f * 1.51, g, .2); };
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
const SCALE = [63, 65, 67, 70, 72, 75, 77, 79, 82, 84, 87];
const pad = (t: number, notes: number[], k: number, a: number, r: number) => notes.forEach((m, i) => { const g = env(t + i * .09, k, a, r, 1.2, .5); tone(t + i * .09, midi(m), g, a + r); tone(t + i * .09, midi(m) * 2.003, g, a + r * .5, "sine", midi(m) * 2.003, 5); });
/** one sound of a heart: the skin of a drum, very close */
const thump = (t: number, f: number, k: number, len = .24) => { const g = env(t, k, .008, len, .3); tone(t, f * 1.7, g, len, "sine", f * .72); const h = env(t, k * .35, .004, .05, .2); hiss(t, h, .06, "lowpass", 520, .6); };
/** our own little tune, for the drum in chamber one: which note comes next */
const TUNE = [79, 77, 75, 72, 75, 74, 75, 79, 77, 75, 72, 70, 74, 75, 77, 79, 82, 80, 79, 77, 75, 72, 75, 77, 79, 75]; let note = 0;

const S: Record<string, (t: number, k: number) => void> = {
  tap: (t, k) => { const g = env(t, .09 * k, .002, .06, .5); tone(t, 980, g, .06, "sine", 1480); },
  page: (t, k) => { const g = env(t, .11 * k, .16, .34, .6); hiss(t, g, .5, "bandpass", 420, .7, 2100); },
  pop: (t, k) => { const g = env(t, .22 * k, .004, .10, .5); tone(t, 320, g, .1, "sine", 760); },
  no: (t, k) => { const g = env(t, .14 * k, .01, .2, .3); tone(t, 220, g, .2, "triangle", 170); },
  shutter: (t, k) => { const g = env(t, .4 * k, .001, .03, .4); hiss(t, g, .04, "bandpass", 2600, .8); const h = env(t + .09, .32 * k, .001, .045, .4); hiss(t + .09, h, .05, "bandpass", 1500, .8); },
  tick: (t, k) => bell(t, 1180, .16 * k, .22, .3),
  chime: (t, k) => { const i = Math.max(0, Math.round(k)) % SCALE.length; bell(t, midi(SCALE[i]), .18, 3); bell(t + .14, midi(SCALE[i] + 7), .08, 2.4); },
  // the beginning
  /** the spring is wound by one tooth. k: 0 loose, 1 tight */
  wind: (t, k) => { const g = env(t, .22 + .14 * k, .001, .022, .5); hiss(t, g, .03, "bandpass", 1700 + 2300 * k, 2.2); ping(t, .030, 1500 + 1700 * k); const h = env(t, .10, .002, .05, .2); tone(t, 210 + 90 * k, h, .05); },
  /** one heartbeat, both sounds */
  beat: (t, k) => { thump(t, 62, .9 * k); thump(t + .23, 54, .62 * k); },
  one: (t, k) => thump(t, 58, .95 * k, .3),
  breath: (t, k) => { const g = env(t, .20 * k, .50, .06, .9); hiss(t, g, .58, "bandpass", 300, 1, 5200); tone(t, 90, g, .56, "sine", 380); },
  yes: (t, k) => { bell(t, midi(75), .13 * k, 2.4, 1.3); bell(t + .12, midi(82), .11 * k, 2.6, 1.3); },
  /** the first one. Everything flies apart, slower and slower, until it hangs in the air */
  dhak: (t, k) => {
    const g = env(t, 1.25 * k, .006, 2.6, .5); tone(t, 128, g, 2.6, "sine", 27); const a = env(t, .85 * k, .004, .9, .9); hiss(t, a, 1, "lowpass", 6400, .5, 160); const b = env(t, .75 * k, .04, 4.4, .6); hiss(t, b, 4.4, "lowpass", 210, .7, 60, brown);
    for (let i = 0, at = .02; i < 58; i++) { ping(t + at, .085 * k * Math.exp(-at * .55)); at += .012 + at * .075 * (.6 + .8 * Math.random()); }
    const h = env(t + .05, .20 * k, .5, 3.6, 1.2, .4); hiss(t + .05, h, 4, "highpass", 5200, .6, 1100); pad(t + 1.1, [39, 58, 63, 70, 77], .040 * k, 2.6, 9);
  },
  /** standing time: very high glass, hardly there */
  still: (t, k) => { for (let i = 0; i < 16; i++) bell(t + Math.random() * 8, midi(SCALE[Math.floor(Math.random() * 11)] + 12), .012 * k, 3.2, 1.7); },
  // the way
  fly: (t, k) => { const g = env(t, .22 * k, .55, .9, .9); hiss(t, g, .6, "bandpass", 190, .8, 1500); hiss(t + .55, g, 1, "bandpass", 1500, .8, 240); const h = env(t, .16 * k, .5, 1.1, .5); tone(t, 58, h, 1.6, "sine", 38); },
  lid: (t, k) => { ping(t, .12 * k, 3100); const h = env(t, .22 * k, .001, .03, .5); hiss(t, h, .04, "bandpass", 2400, 1.5); const g = env(t + .05, .05 * k, .14, .3, .9); hiss(t + .05, g, .45, "bandpass", 1500, 4, 2600); bell(t + .1, midi(82), .05 * k, 2.4, 1.4); },
  /** ten blades slide over each other */
  iris: (t, k) => { const g = env(t, .17 * k, .22, .55, .9); hiss(t, g, .8, "bandpass", 3400, 2.2, 1200); for (let i = 0; i < 10; i++) ping(t + .03 + i * .055, .030 * k, 2300 + i * 210); thump(t + .72, 70, .30 * k, .2); },
  vein: (t, k) => { const g = env(t, .42 * k, .7, 3, .6); hiss(t, g, 3.8, "lowpass", 180, .9, 420, brown); for (let i = 0; i < 9; i++) bell(t + .3 + i * .3 + Math.random() * .2, midi(SCALE[(i * 3) % 11] + 12), .020 * k, 2.4, 1.6); },
  pluck: (t, k) => { const m = TUNE[note++ % TUNE.length]; bell(t, midi(m), .15 * k, 2.6, 1); bell(t, midi(m - 12), .05 * k, 1.8, 1); },
  digit: (t, k) => { const g = env(t, .13 * k, .001, .016, .4); hiss(t, g, .02, "bandpass", 2900, 2); },
  ding: (t, k) => { bell(t, midi(87), .20 * k, 3.4, 1.3); bell(t + .02, midi(75), .12 * k, 3.4, 1.3); pad(t, [51, 58, 63, 67], .028 * k, .3, 3.4); },
  flip: (t, k) => { const g = env(t, .30 * k, .002, .045, .35); hiss(t, g, .06, "bandpass", 1900, .8, 900); const h = env(t + .05, .20 * k, .001, .03, .3); hiss(t + .05, h, .04, "lowpass", 900); },
  breathe: (t, k) => { const g = env(t, .20 * k, 1.7, .5, .7); hiss(t, g, 2.3, "bandpass", 420, .9, 1300); },
  sigh: (t, k) => { const g = env(t, .20 * k, .35, 2.1, .7); hiss(t, g, 2.6, "bandpass", 1200, .9, 340); },
  mirrors: (t, k) => { for (let i = 0; i < 46; i++) ping(t + Math.random() * 1.5, .022 * k, 3000 + Math.random() * 6000); [63, 67, 70, 75, 79, 82, 87].forEach((m, i) => bell(t + i * .12, midi(m), .055 * k, 2.4, 1.4)); },
  wave: (t, k) => { for (let i = 0; i < 22; i++) ping(t + i * .028, .020 * k, 2600 + i * 190); const g = env(t, .08 * k, .3, .5, 1); hiss(t, g, .8, "bandpass", 900, .8, 4200); },
  /** two sticks of the dance */
  stick: (t, k) => { const f = 900 + Math.random() * 240, g = env(t, .26 * k, .001, .07, .6); tone(t, f, g, .06, "triangle", f * .8); const h = env(t, .10 * k, .001, .02, .5); hiss(t, h, .03, "highpass", 2600); },
  pen: (t, k) => { const g = env(t, .055 * k, .03, .09, .3); hiss(t, g, .13, "bandpass", 3400 + Math.random() * 1800, 1.6); },
  fold: (t, k) => { for (let i = 0; i < 9; i++) { const h = env(t + i * .07, .10 * k, .001, .02, .4); hiss(t + i * .07, h, .03, "bandpass", 2100 + i * 90, 2.4); } const g = env(t, .05 * k, .2, .5, .4); tone(t, 180, g, .7, "triangle", 320); thump(t + .72, 80, .26 * k, .16); },
  /** every piece comes home, faster and faster */
  gather: (t, k) => { const L = 3.2, g = env(t, .34 * k, L * .96, .08, .8); hiss(t, g, L + .1, "bandpass", 240, .9, 3600); for (let i = 0; i < 44; i++) { const u = 1 - (1 - i / 44) ** 2.2; ping(t + u * L, .02 + .055 * k * u); } },
  lock: (t, k) => { thump(t, 74, .7 * k, .22); const h = env(t, .4 * k, .001, .04, .6); hiss(t, h, .05, "bandpass", 1800, 1.4); ping(t + .02, .10 * k, 2300); },
  // the second one
  dhuk: (t, k) => { const g = env(t, 1.15 * k, .008, 2, .6); tone(t, 104, g, 2, "sine", 30); const a = env(t, .4 * k, .004, .5, .9); hiss(t, a, .6, "lowpass", 2600, .5, 160); pad(t + .06, [39, 51, 58, 63, 67, 70, 75], .055 * k, .35, 6.5); bell(t + .1, midi(87), .06 * k, 4, 1.5); },
  wires: (t, k) => { for (let i = 0; i < 40; i++) bell(t + i * .15 + Math.random() * .08, midi(SCALE[(i * 2 + (i >> 2)) % 11] + (i > 20 ? 12 : 0)), .020 * k, 1.8, 1.5); },
  pour: (t, k) => { pad(t, [51, 58, 63, 67, 70, 75, 79], .050 * k, 2.6, 6); const g = env(t, .12 * k, 2.4, 2.6, .9); hiss(t, g, 5, "bandpass", 340, .7, 1500); },
};
/** says whether something could be heard */
export function play(name: string, k = 1, after = 0) { if (!ctx || muted || ctx.state !== "running") return false; try { S[name]?.(ctx.currentTime + .012 + after, k); return true; } catch { return false; } }
/** everything that still sounds goes away softly */
/** everything that can be heard, for a film that is being recorded */
export function tape() { if (!ctx) return null; const d = ctx.createMediaStreamDestination(); out.connect(d); return { stream: d.stream, off: () => { try { out.disconnect(d); } catch { /* it was off */ } } }; }
export function hushAll() { if (!ctx) return; const o = out, now = ctx.currentTime; o.gain.setTargetAtTime(0, now, .12); setTimeout(() => { if (ctx) o.gain.setTargetAtTime(muted ? 0 : .9, ctx.currentTime, .05); }, 700); }
