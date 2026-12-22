// The ringtone, and the soft purr she hears when she calls. Both are made on the spot.

type W = { webkitAudioContext?: typeof AudioContext };
let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as W).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function note(c: AudioContext, out: AudioNode, at: number, f: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
// a little marimba phrase that sounds like a heart hurrying
const TUNE: [number, number][] = [
  [0, 75], [0.14, 79], [0.28, 82], [0.56, 87], [0.7, 86], [0.98, 82],
  [1.26, 80], [1.4, 84], [1.54, 87], [1.82, 91], [1.96, 87], [2.24, 82],
];

/** start ringing; returns how to stop */
export function ring(kind: "in" | "out"): () => void {
  const c = audio();
  if (!c) return () => {};
  const out = c.createGain();
  out.gain.value = kind === "in" ? 0.5 : 0.32;
  out.connect(c.destination);
  const round = () => {
    const t = c.currentTime + 0.04;
    if (kind === "in") {
      for (const [at, m] of TUNE) {
        note(c, out, t + at, hz(m), 0.42, 0.24);
        note(c, out, t + at, hz(m) * 3.98, 0.09, 0.07);
      }
      note(c, out, t, hz(51), 0.9, 0.16, "triangle");
      note(c, out, t + 1.26, hz(56), 0.9, 0.16, "triangle");
    } else
      for (const at of [0, 0.38]) {
        note(c, out, t + at, 400, 0.3, 0.16);
        note(c, out, t + at, 425, 0.3, 0.12);
      }
  };
  round();
  const id = window.setInterval(round, kind === "in" ? 2900 : 2100);
  return () => {
    clearInterval(id);
    const t = c.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0, t, 0.05);
    window.setTimeout(() => out.disconnect(), 400);
  };
}
