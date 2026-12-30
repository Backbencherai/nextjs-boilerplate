import { ANGLES, P, POSE } from "./athlete";

const DEG = Math.PI / 180, TAU = Math.PI * 2;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How a figure holds itself between actions. */
export type Hold = "relaxed" | "ready" | "racket" | "wide" | "stick" | "bat" | "chain" | "cheer" | "wings" | "keeper";
type Arms = { [k in "lx" | "ly" | "lz" | "le" | "rx" | "ry" | "rz" | "re" | "tx" | "ty" | "tz" | "two"]?: number };
const holds: Record<Hold, Arms> = {
  relaxed: { lx: 0.09, ly: -0.52, lz: 0.05, le: 0.1, rx: 0.09, ry: -0.52, rz: 0.05, re: 0.1 },
  ready: { lx: 0.08, ly: -0.33, lz: 0.29, le: 0.25, rx: 0.08, ry: -0.33, rz: 0.29, re: 0.25 },
  racket: { lx: -0.1, ly: -0.2, lz: 0.36, le: 0.3, rx: -0.1, ry: -0.27, rz: 0.33, re: 0.3, tx: -0.35, ty: 0.62, tz: 0.7 },
  wide: { lx: 0.34, ly: -0.16, lz: 0.26, le: 0.5, rx: 0.34, ry: -0.16, rz: 0.26, re: 0.5 },
  stick: { lx: -0.1, ly: -0.2, lz: 0.3, le: 0.8, rx: -0.05, ry: -0.36, rz: 0.38, re: 0.35, tx: 0.2, ty: -0.8, tz: 0.55, two: 0.24 },
  bat: { lx: -0.2, ly: -0.3, lz: 0.32, le: 0.5, rx: -0.17, ry: -0.36, rz: 0.29, re: 0.4, tx: 0.2, ty: -0.95, tz: -0.06, two: 0.11 },
  chain: { lx: 0.4, ly: -0.34, lz: 0.08, le: 0.2, rx: 0.4, ry: -0.34, rz: 0.08, re: 0.2 },
  cheer: { lx: 0.16, ly: 0.46, lz: 0.06, le: 0.8, rx: 0.16, ry: 0.46, rz: 0.06, re: 0.8 },
  wings: { lx: 0.52, ly: 0.05, lz: 0.02, le: 0.6, rx: 0.52, ry: 0.05, rz: 0.02, re: 0.6 },
  keeper: { lx: 0.3, ly: -0.2, lz: 0.28, le: 0.4, rx: 0.3, ry: -0.2, rz: 0.28, re: 0.4 },
};

/** Strides per second at a given speed in metres per second. */
export const cadence = (v: number) => (v < 0.12 ? 0 : 0.8 + 0.18 * v);

/**
 * Standing, walking, running, sidestepping and backpedalling from one rule: a planted foot travels
 * backwards under the body at exactly the body's speed, so it never slides on the ground.
 */
export function locomote(p: Float32Array, vx: number, vz: number, phase: number, crouch: number, hold: Hold, t: number, seed: number) {
  p.fill(0);
  const v = Math.hypot(vx, vz), m = smooth(v / 0.7), r = smooth((v - 1.8) / 1.5), fz = v > 0.05 ? vz / v : 0, ahead = Math.max(0, fz);
  const T = 1 / Math.max(0.8, cadence(v)), D = lerp(0.62, 0.36, r) - 0.12 * clamp01((v - 3) / 5);
  const width = lerp(0.115 + crouch * 0.17, 0.085, r);
  const lift = lerp(0.07, lerp(0.2, 0.5, clamp01((v - 2) / 6)), r) * lerp(0.45, 1, ahead) * m;
  for (const [o, i, s] of [[0, P.ax, 1], [0.5, P.bx, -1]] as const) {
    const q = (((phase + o) % 1) + 1) % 1;
    let k: number, y = 0, pitch = 0;
    if (q < D) {
      const u = q / D;
      k = 0.5 - u;
      const e = clamp01((u - 0.5) / 0.5);
      pitch = e * e * lerp(12, lerp(36, 52, r), ahead) * m;
      const strike = (1 - r) * ahead * m * 14 * clamp01(1 - u / 0.16);
      pitch -= strike;
      y = Math.sin(strike * DEG) * 0.14;
    } else {
      const u = (q - D) / (1 - D);
      k = -0.5 + smooth(u) * (1 + 0.14 * r * Math.sin(Math.PI * u) * u);
      y = lift * Math.sin(Math.PI * Math.pow(u, 0.78)) ** 1.25;
      pitch = (lerp(12, lerp(36, 52, r), ahead) * (1 - smooth(u / 0.8)) + 42 * r * ahead * Math.sin(Math.PI * clamp01(u / 0.62)) - 9 * ahead * smooth((u - 0.55) / 0.3)) * m;
    }
    p[i] = width + s * vx * T * D * k;
    p[i + 1] = y;
    p[i + 2] = vz * T * D * k - 0.05 * r + (s > 0 ? 0.03 : -0.03) * (1 - m);
    p[i + 3] = pitch * DEG;
  }
  const mid = phase - D / 2, bob = Math.cos(2 * TAU * mid), sway = Math.cos(TAU * mid), step = Math.cos(TAU * phase);
  const idle = 1 - m;
  p[P.px] = 0.02 * sway * (1 - r) * m + 0.018 * Math.sin(t * 0.8 + seed) * idle;
  p[P.py] = -0.012 - crouch * 0.2 - 0.045 * r + bob * (0.014 * (1 - r) - 0.036 * r) * m - 0.006 * Math.sin(t * 1.9 + seed) * idle;
  p[P.pp] = (2 + Math.max(-6, Math.min(13, vz * 1.55)) + crouch * 14) * DEG;
  p[P.pr] = (-vx * 1.3 + 3 * sway * m) * DEG;
  p[P.pw] = -step * lerp(5, 9, r) * m * fz * DEG;
  p[P.st] = step * lerp(9, 21, r) * m * fz * DEG;
  p[P.sb] = (2 + crouch * 16 + 2 * r + 0.8 * Math.sin(t * 1.7 + seed) * idle) * DEG;
  // Arms: a swing against the legs, blended with whatever the hands are holding.
  const h = holds[hold], fixed = hold === "cheer" || hold === "wings" || hold === "chain" || hold === "stick" ? 1 : hold === "relaxed" ? 1 - m : lerp(1, 0.25, r) * (hold === "racket" || hold === "bat" ? 1 : lerp(1, 0.7, m));
  for (const [s, i, g] of [[1, P.lx, "l"], [-1, P.rx, "r"]] as const) {
    const w = -s * step * (fz < 0 ? 0.5 : 1);
    const th = (-10 * r + w * lerp(20, lerp(38, 58, clamp01((v - 2.5) / 5)), r)) * DEG, el = (lerp(16, 92, r) + w * 14) * DEG, L = 0.275;
    const x = lerp(0.07, 0.05 - 0.09 * clamp01(w), r), y = -L * Math.cos(th) - L * Math.cos(th + el), z = L * Math.sin(th) + L * Math.sin(th + el);
    p[i] = lerp(x, h[`${g}x`]!, fixed); p[i + 1] = lerp(y, h[`${g}y`]!, fixed); p[i + 2] = lerp(z, h[`${g}z`]!, fixed); p[i + 3] = lerp(0.12, h[`${g}e`]!, fixed);
  }
  p[P.tx] = lerp(0.12, h.tx ?? 0.1, fixed); p[P.ty] = lerp(0.35, h.ty ?? 0.2, fixed); p[P.tz] = lerp(0.9, h.tz ?? 0.9, fixed);
  p[P.two] = h.two ?? 0;
  if (hold === "cheer") { p[P.ly] += 0.05 * Math.sin(t * 9 + seed); p[P.ry] += 0.05 * Math.sin(t * 9 + seed + 1); p[P.up] = Math.abs(Math.sin(t * 4.2 + seed)) * 0.22 * (1 - r); }
}

/* ---- key poses ---- */
type Slot = keyof typeof P;
type Key = { t: number } & { [k in Slot]?: number };
type Clip = { from: number; to: number; fadeIn: number; fadeOut: number; tracks: { i: number; t: number[]; v: number[] }[] };

const clip = (fadeIn: number, fadeOut: number, keys: Key[]): Clip => {
  const tracks = new Map<number, { i: number; t: number[]; v: number[] }>();
  for (const k of keys) for (const [n, v] of Object.entries(k)) {
    if (n === "t") continue;
    const i = P[n as Slot], tr = tracks.get(i) ?? { i, t: [], v: [] };
    tr.t.push(k.t);
    tr.v.push(ANGLES.has(i) ? (v as number) * DEG : (v as number));
    tracks.set(i, tr);
  }
  return { from: keys[0].t, to: keys[keys.length - 1].t, fadeIn, fadeOut, tracks: [...tracks.values()] };
};
const ready: Omit<Key, "t"> = { pw: 0, st: 0, sb: 8, rx: -0.1, ry: -0.27, rz: 0.33, re: 0.3, lx: -0.1, ly: -0.2, lz: 0.36, le: 0.3, tx: -0.35, ty: 0.62, tz: 0.7 };

/** Every action, timed from the instant the ball is met. Right-handed. Angles in degrees, distances in metres. */
export const clips = {
  kick: clip(0.16, 0.3, [
    { t: -0.42, ax: 0.12, ay: 0.12, az: -0.05, ap: 30, bx: 0.1, by: 0, bz: -0.18, bp: 35, pp: 4, pw: -10, pz: 0, py: -0.05, sb: 4, st: 14, lx: 0.2, ly: -0.3, lz: 0.25, le: 0.3, rx: 0.14, ry: -0.36, rz: -0.1, re: 0.2 },
    { t: -0.22, ax: 0.15, ay: 0.02, az: 0.3, ap: -4, bx: 0.12, by: 0.34, bz: -0.44, bp: 72, pp: -4, pw: -28, pz: 0.02, py: -0.06, sb: 0, st: 24, lx: 0.36, ly: -0.08, lz: 0.26, le: 0.5, rx: 0.2, ry: -0.36, rz: -0.26, re: 0.2 },
    { t: -0.1, ax: 0.15, ay: 0, az: 0.3, ap: 0, bx: 0.16, by: 0.3, bz: -0.3, bp: 76, bk: 0.35, pp: -6, pw: -22, pz: 0.1, py: -0.09, sb: 3, st: 18 },
    { t: 0, ax: 0.15, ay: 0, az: 0.3, ap: 0, bx: 0.09, by: 0.035, bz: 0.42, bp: 42, bk: 0.2, pp: -5, pw: 4, pz: 0.12, py: -0.08, sb: 12, st: 0, lx: 0.42, ly: -0.1, lz: 0.08, rx: 0.26, ry: -0.28, rz: -0.3 },
    { t: 0.14, ax: 0.15, az: 0.3, ap: 10, bx: 0.0, by: 0.58, bz: 0.76, bp: 36, bk: 0, pp: -10, pw: 18, pz: 0.18, py: -0.05, sb: 20, st: -14, lx: 0.4, ly: 0, lz: -0.14, le: 0.5, rx: 0.22, ry: -0.18, rz: 0.24, re: 0.3 },
    { t: 0.28, ax: 0.15, ay: 0, az: 0.28, ap: 26, bx: -0.02, by: 0.6, bz: 0.72, bp: 22, pp: -6, pw: 20, pz: 0.22, py: -0.04, sb: 18, st: -16 },
    { t: 0.52, ax: 0.13, ay: 0.02, az: 0.1, ap: 30, bx: 0.09, by: 0.08, bz: 0.4, bp: -4, pp: 4, pw: 4, pz: 0.12, py: -0.04, sb: 6, st: 0, lx: 0.2, ly: -0.3, lz: 0.15, rx: 0.16, ry: -0.32, rz: 0.15 },
  ]),
  pass: clip(0.14, 0.22, [
    { t: -0.26, ax: 0.14, ay: 0.02, az: 0.24, ap: 0, bx: 0.13, by: 0.16, bz: -0.3, bp: 48, bk: 0.4, pw: -14, st: 14, pz: 0.02, py: -0.05, lx: 0.26, ly: -0.24, lz: 0.2 },
    { t: 0, ax: 0.14, ay: 0, az: 0.26, ap: 0, bx: 0.08, by: 0.04, bz: 0.4, bp: 6, bk: 0.8, pw: 4, st: -2, pz: 0.1, py: -0.07, lx: 0.32, ly: -0.2, lz: 0.05 },
    { t: 0.16, ax: 0.14, ay: 0, az: 0.24, ap: 8, bx: 0.02, by: 0.26, bz: 0.62, bp: 6, bk: 0.6, pw: 12, st: -10, pz: 0.14, py: -0.05 },
    { t: 0.36, ax: 0.12, ay: 0, az: 0.1, ap: 22, bx: 0.09, by: 0.05, bz: 0.32, bp: 0, bk: 0, pw: 2, st: 0, pz: 0.08, py: -0.04 },
  ]),
  forehand: clip(0.22, 0.3, [
    { t: -0.62, pw: -25, st: -25, sb: 8, py: -0.1, rx: 0.25, ry: -0.12, rz: -0.02, re: 0.5, lx: -0.05, ly: -0.18, lz: 0.38, le: 0.3, tx: 0.35, ty: 0.85, tz: -0.1 },
    { t: -0.3, pw: -42, st: -42, sb: 8, py: -0.14, ax: 0.18, ay: 0, az: 0.36, ap: 0, bx: 0.26, by: 0, bz: -0.2, bp: 10, rx: 0.34, ry: -0.2, rz: -0.3, re: 0.35, lx: 0.05, ly: -0.15, lz: 0.42, tx: 0.6, ty: 0.1, tz: -0.8 },
    { t: -0.1, pw: -20, st: -28, sb: 9, py: -0.14, ax: 0.18, ay: 0, az: 0.36, bx: 0.26, by: 0, bz: -0.2, bp: 22, rx: 0.38, ry: -0.32, rz: -0.1, tx: 0.75, ty: -0.25, tz: -0.55 },
    { t: 0, pw: -2, st: -4, sb: 9, py: -0.12, ax: 0.18, az: 0.36, bx: 0.25, by: 0, bz: -0.18, bp: 34, rx: 0.32, ry: -0.24, rz: 0.34, re: 0.3, lx: 0.22, ly: -0.2, lz: 0.2, tx: 0.92, ty: 0.02, tz: 0.3 },
    { t: 0.14, pw: 16, st: 22, sb: 7, py: -0.1, ax: 0.18, az: 0.36, bx: 0.22, by: 0, bz: -0.14, bp: 50, rx: -0.02, ry: 0.06, rz: 0.42, tx: 0.1, ty: 0.7, tz: 0.65 },
    { t: 0.32, pw: 26, st: 34, sb: 6, py: -0.09, ax: 0.18, ay: 0, az: 0.32, ap: 0, bx: 0.18, by: 0.03, bz: 0.0, bp: 48, rx: -0.26, ry: 0.12, rz: 0.22, re: 0.9, lx: 0.12, ly: -0.2, lz: 0.2, tx: -0.55, ty: 0.5, tz: -0.6 },
    { t: 0.72, ...ready, py: -0.09, ax: 0.22, ay: 0, az: 0.04, ap: 0, bx: 0.22, by: 0, bz: 0.02, bp: 0 },
  ]),
  backhand: clip(0.22, 0.3, [
    { t: -0.62, pw: 22, st: 26, sb: 8, py: -0.1, rx: -0.3, ry: -0.14, rz: 0.24, re: 0.4, lx: 0.1, ly: -0.12, lz: 0.22, le: 0.3, tx: -0.4, ty: 0.85, tz: -0.1 },
    { t: -0.3, pw: 40, st: 42, sb: 9, py: -0.14, ax: 0.25, ay: 0, az: -0.2, ap: 10, bx: 0.12, by: 0, bz: 0.36, bp: 0, rx: -0.34, ry: -0.24, rz: 0.12, tx: -0.55, ty: 0.15, tz: -0.8, lx: 0.05, ly: -0.2, lz: 0.1 },
    { t: -0.1, pw: 28, st: 26, py: -0.14, ax: 0.25, ay: 0, az: -0.2, ap: 22, bx: 0.12, by: 0, bz: 0.36, rx: -0.28, ry: -0.34, rz: 0.22, tx: -0.8, ty: -0.3, tz: -0.4 },
    { t: 0, pw: 18, st: 12, sb: 8, py: -0.12, ax: 0.25, az: -0.18, ap: 32, bx: 0.12, bz: 0.36, rx: -0.02, ry: -0.22, rz: 0.46, re: 0.3, tx: -0.93, ty: 0, tz: 0.3, lx: 0.2, ly: -0.25, lz: -0.05 },
    { t: 0.15, pw: 4, st: -6, sb: 6, py: -0.1, ax: 0.22, az: -0.14, ap: 44, bx: 0.12, bz: 0.36, rx: 0.26, ry: 0.02, rz: 0.4, tx: 0.1, ty: 0.75, tz: 0.6, lx: 0.32, ly: -0.2, lz: -0.22 },
    { t: 0.35, pw: -6, st: -12, sb: 5, py: -0.09, ax: 0.18, ay: 0.03, az: 0.0, ap: 40, bx: 0.14, by: 0, bz: 0.3, rx: 0.42, ry: 0.16, rz: 0.12, tx: 0.7, ty: 0.7, tz: -0.1, lx: 0.36, ly: -0.22, lz: -0.26 },
    { t: 0.75, ...ready, py: -0.09, ax: 0.22, ay: 0, az: 0.02, ap: 0, bx: 0.22, by: 0, bz: 0.04, bp: 0 },
  ]),
  /** Soft hands at the net. */
  dink: clip(0.16, 0.24, [
    { t: -0.3, sb: 16, st: -14, py: -0.14, rx: 0.16, ry: -0.34, rz: 0.26, re: 0.35, tx: 0.55, ty: -0.1, tz: 0.7 },
    { t: 0, sb: 18, st: -4, py: -0.15, rx: 0.1, ry: -0.3, rz: 0.46, re: 0.3, tx: 0.5, ty: -0.35, tz: 0.8 },
    { t: 0.2, sb: 14, st: 4, py: -0.13, rx: 0.02, ry: -0.16, rz: 0.5, tx: 0.2, ty: 0.3, tz: 0.9 },
    { t: 0.45, ...ready, sb: 12, py: -0.12 },
  ]),
  smash: clip(0.2, 0.3, [
    { t: -0.5, pw: -34, st: -22, sb: -6, py: -0.12, lx: 0.1, ly: 0.36, lz: 0.28, le: 0.3, rx: 0.34, ry: -0.02, rz: -0.22, re: 0.8, tx: 0.2, ty: 0.95, tz: -0.2, hp: -28, ax: 0.18, ay: 0, az: 0.22, bx: 0.2, by: 0, bz: -0.24, bp: 0 },
    { t: -0.28, pw: -40, st: -30, sb: -14, py: -0.15, lx: 0.08, ly: 0.5, lz: 0.16, rx: 0.32, ry: 0.1, rz: -0.16, re: 0.95, tx: -0.1, ty: 0.5, tz: -0.85, hp: -34, ax: 0.18, az: 0.22, bx: 0.2, bz: -0.24, bp: 14 },
    { t: -0.12, pw: -18, st: -12, sb: -8, py: -0.03, lx: 0.2, ly: 0.14, lz: 0.3, rx: 0.24, ry: 0.24, rz: -0.14, re: 1, tx: -0.2, ty: -0.75, tz: -0.6, ap: 30, bp: 40, up: 0.06 },
    { t: 0, pw: 5, st: 8, sb: 6, py: 0, lx: 0.12, ly: -0.2, lz: 0.2, rx: 0.1, ry: 0.5, rz: 0.16, re: 0.8, tx: 0.05, ty: 0.97, tz: 0.22, hp: -20, ap: 46, bp: 46, up: 0.13, az: 0.16, bz: -0.16 },
    { t: 0.14, pw: 18, st: 26, sb: 26, py: -0.04, rx: -0.1, ry: 0.14, rz: 0.46, re: 0.5, tx: -0.15, ty: -0.25, tz: 0.95, hp: 0, up: 0.06, ap: 20, bp: 40, bz: 0.02 },
    { t: 0.32, pw: 26, st: 30, sb: 26, py: -0.13, lx: 0.1, ly: -0.24, lz: 0.22, rx: -0.3, ry: -0.28, rz: 0.28, tx: -0.5, ty: -0.7, tz: 0.1, up: 0, ax: 0.18, az: -0.05, ap: 26, bx: 0.14, by: 0, bz: 0.34, bp: 0 },
    { t: 0.75, ...ready, py: -0.1, ax: 0.22, ay: 0, az: 0.04, ap: 0, bx: 0.22, by: 0, bz: 0.06, bp: 0 },
  ]),
  serve: clip(0.4, 0.3, [
    { t: -1.3, pw: -36, st: -12, sb: 6, py: -0.03, lx: -0.05, ly: -0.24, lz: 0.36, le: 0.2, rx: -0.08, ry: -0.32, rz: 0.3, re: 0.25, tx: -0.1, ty: 0.3, tz: 0.95, ax: 0.14, ay: 0, az: 0.22, ap: 0, bx: 0.2, by: 0, bz: -0.2, bp: 0, hp: 6 },
    { t: -0.85, pw: -38, st: -18, sb: -2, py: -0.06, lx: 0.08, ly: 0.2, lz: 0.42, rx: 0.3, ry: -0.3, rz: -0.18, re: 0.4, tx: 0.4, ty: -0.5, tz: -0.7, hp: -20 },
    { t: -0.42, pw: -44, st: -30, sb: -18, py: -0.17, lx: 0.08, ly: 0.52, lz: 0.16, rx: 0.32, ry: 0.06, rz: -0.18, re: 0.95, tx: 0, ty: 0.75, tz: -0.65, hp: -38, bp: 14, ap: 8 },
    { t: -0.14, pw: -18, st: -14, sb: -10, py: -0.03, lx: 0.2, ly: 0.2, lz: 0.3, rx: 0.24, ry: 0.24, rz: -0.14, re: 1, tx: -0.2, ty: -0.75, tz: -0.6, hp: -36, ap: 36, bp: 42, up: 0.05 },
    { t: 0, pw: 6, st: 8, sb: 8, py: 0, lx: 0.1, ly: -0.2, lz: 0.2, rx: 0.1, ry: 0.51, rz: 0.15, re: 0.8, tx: 0.05, ty: 0.97, tz: 0.2, hp: -24, ap: 46, bp: 46, up: 0.16 },
    { t: 0.14, pw: 18, st: 26, sb: 28, py: -0.04, rx: -0.1, ry: 0.14, rz: 0.46, re: 0.5, tx: -0.15, ty: -0.25, tz: 0.95, hp: 0, up: 0.06, az: 0.3, ap: 10, bz: -0.3, by: 0.2, bp: 70 },
    { t: 0.36, pw: 24, st: 30, sb: 28, py: -0.12, rx: -0.3, ry: -0.3, rz: 0.26, tx: -0.5, ty: -0.7, tz: 0.1, up: 0, ax: 0.14, ay: 0, az: 0.24, ap: 0, bx: 0.16, by: 0.1, bz: 0.1, bp: 30 },
    { t: 0.9, ...ready, py: -0.09, ax: 0.22, ay: 0, az: 0.04, ap: 0, bx: 0.22, by: 0, bz: 0.02, bp: 0 },
  ]),
  dig: clip(0.2, 0.3, [
    { t: -0.35, py: -0.24, sb: 20, pp: 14, lx: 0.02, ly: -0.34, lz: 0.32, le: 0.1, rx: 0.02, ry: -0.34, rz: 0.32, re: 0.1, ax: 0.26, ay: 0, az: 0.14, bx: 0.26, by: 0, bz: -0.08, bp: 14, hp: 0 },
    { t: 0, py: -0.24, sb: 16, pp: 12, lx: -0.18, ly: -0.34, lz: 0.42, le: 0.05, rx: -0.18, ry: -0.34, rz: 0.42, re: 0.05, ax: 0.26, az: 0.14, bx: 0.26, bz: -0.08, bp: 20, hp: -10 },
    { t: 0.22, py: -0.1, sb: 8, pp: 5, lx: -0.17, ly: -0.12, lz: 0.5, rx: -0.17, ry: -0.12, rz: 0.5, bp: 26, hp: -26 },
    { t: 0.5, py: -0.08, sb: 6, pp: 4, lx: 0.05, ly: -0.3, lz: 0.3, rx: 0.05, ry: -0.3, rz: 0.3, bp: 0, hp: -20 },
  ]),
  setball: clip(0.2, 0.3, [
    { t: -0.35, py: -0.14, sb: 2, lx: -0.06, ly: 0.18, lz: 0.26, le: 0.75, rx: -0.06, ry: 0.18, rz: 0.26, re: 0.75, hp: -34 },
    { t: 0, py: -0.08, sb: -2, lx: -0.1, ly: 0.34, lz: 0.2, le: 0.75, rx: -0.1, ry: 0.34, rz: 0.2, re: 0.75, hp: -38, ap: 12, bp: 12 },
    { t: 0.18, py: 0, sb: -3, lx: -0.05, ly: 0.5, lz: 0.22, rx: -0.05, ry: 0.5, rz: 0.22, up: 0.05, ap: 36, bp: 36, hp: -36 },
    { t: 0.5, py: -0.05, sb: 3, lx: 0.1, ly: -0.1, lz: 0.32, rx: 0.1, ry: -0.1, rz: 0.32, up: 0, ap: 0, bp: 0, hp: -10 },
  ]),
  spike: clip(0.16, 0.3, [
    { t: -0.6, py: -0.24, sb: 26, pp: 12, lx: 0.14, ly: -0.38, lz: -0.32, le: 0.1, rx: 0.14, ry: -0.38, rz: -0.32, re: 0.1, up: 0, ax: 0.16, ay: 0, az: 0.16, bx: 0.16, by: 0, bz: -0.06, ap: 0, bp: 10, hp: -20 },
    { t: -0.36, py: 0, sb: 0, pp: 0, lx: 0.1, ly: 0.42, lz: 0.26, le: 0.3, rx: 0.24, ry: 0.36, rz: 0.06, re: 0.7, up: 0.16, ap: 54, bp: 54, hp: -30, st: -10 },
    { t: -0.13, sb: -16, st: -30, pw: -14, lx: 0.12, ly: 0.48, lz: 0.2, rx: 0.32, ry: 0.2, rz: -0.24, re: 1, up: 0.6, ay: 0.12, az: -0.16, ap: 50, by: 0.26, bz: -0.34, bp: 70, hp: -30 },
    { t: 0, sb: 6, st: 8, pw: 4, lx: 0.16, ly: 0.02, lz: 0.3, rx: 0.06, ry: 0.53, rz: 0.14, re: 0.8, up: 0.7, ay: 0.06, az: 0.02, ap: 46, by: 0.12, bz: -0.18, bp: 60, hp: -12 },
    { t: 0.14, sb: 28, st: 26, pw: 10, lx: 0.14, ly: -0.26, lz: 0.18, rx: -0.1, ry: 0.02, rz: 0.46, re: 0.4, up: 0.52, ay: 0, az: 0.12, by: 0.02, bz: 0.04, ap: 36, bp: 40, hp: 6 },
    { t: 0.42, sb: 24, st: 14, pw: 4, py: -0.2, pp: 10, rx: -0.16, ry: -0.34, rz: 0.26, lx: 0.2, ly: -0.3, lz: 0.2, up: 0, ax: 0.2, az: 0.08, bx: 0.2, bz: 0, ap: 0, bp: 0, hp: 0 },
    { t: 0.85, sb: 8, st: 0, pw: 0, py: -0.06, pp: 4, rx: 0.08, ry: -0.33, rz: 0.29, lx: 0.08, ly: -0.33, lz: 0.29 },
  ]),
  block: clip(0.18, 0.3, [
    { t: -0.45, py: -0.2, sb: 10, lx: 0.08, ly: 0.0, lz: 0.28, le: 0.6, rx: 0.08, ry: 0.0, rz: 0.28, re: 0.6, up: 0 },
    { t: 0, py: 0, sb: 4, lx: 0.02, ly: 0.52, lz: 0.16, le: 0.8, rx: 0.02, ry: 0.52, rz: 0.16, re: 0.8, up: 0.5, ap: 50, bp: 50, hp: -8 },
    { t: 0.4, py: -0.18, sb: 12, lx: 0.12, ly: 0.05, lz: 0.32, rx: 0.12, ry: 0.05, rz: 0.32, up: 0, ap: 0, bp: 0 },
  ]),
  jumpshot: clip(0.22, 0.4, [
    { t: -0.62, py: -0.22, pp: 10, sb: 14, lx: -0.1, ly: -0.28, lz: 0.32, le: 0.3, rx: -0.12, ry: -0.3, rz: 0.32, re: 0.3, up: 0, ax: 0.17, ay: 0, az: 0.02, ap: 0, bx: 0.17, by: 0, bz: 0.08, bp: 0, hp: -12, pw: 0, st: 0 },
    { t: -0.32, py: -0.18, pp: 6, sb: 6, lx: -0.1, ly: 0.06, lz: 0.32, le: 0.5, rx: -0.12, ry: 0.06, rz: 0.28, re: 0.6, hp: -16, ap: 14, bp: 14 },
    { t: -0.1, py: 0, pp: 0, sb: -2, lx: -0.08, ly: 0.32, lz: 0.24, rx: -0.09, ry: 0.32, rz: 0.17, re: 0.65, up: 0.24, ap: 48, bp: 48 },
    { t: 0, sb: 0, lx: 0.02, ly: 0.36, lz: 0.22, rx: -0.03, ry: 0.5, rz: 0.24, re: 0.6, up: 0.34, ap: 50, bp: 50, hp: -14 },
    { t: 0.2, sb: 2, lx: 0.08, ly: 0.2, lz: 0.22, rx: -0.02, ry: 0.5, rz: 0.3, up: 0.28, ap: 44, bp: 44 },
    { t: 0.46, py: -0.14, sb: 6, pp: 6, lx: 0.12, ly: -0.16, lz: 0.26, rx: 0, ry: 0.44, rz: 0.34, up: 0, ap: 0, bp: 0 },
    { t: 1.1, py: -0.04, sb: 3, pp: 2, lx: 0.09, ly: -0.5, lz: 0.08, rx: 0.02, ry: 0.36, rz: 0.36, hp: -10 },
  ]),
  chestpass: clip(0.18, 0.25, [
    { t: -0.3, sb: 6, py: -0.1, lx: -0.08, ly: -0.16, lz: 0.22, le: 0.6, rx: -0.08, ry: -0.16, rz: 0.22, re: 0.6 },
    { t: 0, sb: 12, py: -0.08, lx: -0.08, ly: -0.05, lz: 0.5, le: 0.4, rx: -0.08, ry: -0.05, rz: 0.5, re: 0.4, az: 0.3, ay: 0 },
    { t: 0.25, sb: 10, py: -0.06, lx: 0, ly: -0.06, lz: 0.5, rx: 0, ry: -0.06, rz: 0.5, az: 0.26 },
    { t: 0.5, sb: 6, lx: 0.08, ly: -0.33, lz: 0.29, rx: 0.08, ry: -0.33, rz: 0.29 },
  ]),
  receive: clip(0.18, 0.25, [
    { t: -0.25, sb: 6, py: -0.1, lx: -0.04, ly: -0.08, lz: 0.44, le: 0.4, rx: -0.04, ry: -0.08, rz: 0.44, re: 0.4 },
    { t: 0, sb: 8, py: -0.1, lx: -0.08, ly: -0.1, lz: 0.36, rx: -0.08, ry: -0.1, rz: 0.36 },
    { t: 0.25, sb: 10, py: -0.12, lx: -0.1, ly: -0.24, lz: 0.3, rx: -0.1, ry: -0.24, rz: 0.3 },
  ]),
  throwball: clip(0.18, 0.3, [
    { t: -0.4, pw: -22, st: -34, sb: -4, py: -0.08, lx: 0.12, ly: 0.02, lz: 0.42, le: 0.4, rx: 0.36, ry: 0.14, rz: -0.28, re: 0.85, ax: 0.14, ay: 0.02, az: 0.36, bx: 0.16, by: 0, bz: -0.26, bp: 14 },
    { t: -0.14, pw: -8, st: -16, sb: 0, rx: 0.32, ry: 0.3, rz: -0.1, re: 0.9, lx: 0.2, ly: -0.1, lz: 0.26, bp: 36 },
    { t: 0, pw: 8, st: 10, sb: 12, rx: 0.12, ry: 0.42, rz: 0.3, re: 0.7, ay: 0, az: 0.36, bp: 48 },
    { t: 0.18, pw: 16, st: 26, sb: 24, rx: -0.12, ry: -0.05, rz: 0.46, re: 0.4, lx: 0.18, ly: -0.3, lz: 0.05, by: 0.06, bz: -0.05, bp: 50 },
    { t: 0.5, pw: 2, st: 4, sb: 8, rx: 0.08, ry: -0.36, rz: 0.24, lx: 0.1, ly: -0.36, lz: 0.2, ax: 0.14, ay: 0, az: 0.14, bx: 0.14, by: 0, bz: 0.06, bp: 0 },
  ]),
  jumpthrow: clip(0.16, 0.3, [
    { t: -0.5, py: -0.16, sb: 10, up: 0, lx: 0.12, ly: -0.2, lz: 0.34, le: 0.3, rx: 0.2, ry: -0.24, rz: 0.1, re: 0.5, ax: 0.12, ay: 0, az: 0.1, ap: 10, bx: 0.14, by: 0.12, bz: -0.2, bp: 40 },
    { t: -0.2, py: 0, pw: -24, st: -36, sb: -8, up: 0.42, lx: 0.14, ly: 0.12, lz: 0.42, rx: 0.36, ry: 0.2, rz: -0.28, re: 0.9, ay: 0, az: -0.12, ap: 56, bx: 0.16, by: 0.5, bz: 0.26, bp: 40 },
    { t: 0, pw: 8, st: 12, sb: 12, up: 0.52, lx: 0.2, ly: -0.12, lz: 0.2, rx: 0.12, ry: 0.42, rz: 0.3, re: 0.7, ay: 0.08, az: -0.16, ap: 56, by: 0.3, bz: -0.08, bp: 60 },
    { t: 0.18, pw: 16, st: 28, sb: 26, up: 0.36, rx: -0.12, ry: -0.05, rz: 0.46, ay: 0.02, az: 0.12, ap: 30, by: 0.2, bz: -0.24, bp: 62 },
    { t: 0.42, py: -0.18, pw: 6, st: 8, sb: 18, up: 0, rx: 0, ry: -0.36, rz: 0.3, lx: 0.2, ly: -0.3, lz: 0.15, az: 0.16, ap: 0, by: 0.1, bz: -0.2, bp: 44 },
    { t: 0.75, py: -0.06, pw: 0, st: 0, sb: 6, rx: 0.08, ry: -0.36, rz: 0.24, lx: 0.1, ly: -0.36, lz: 0.2 },
  ]),
  /** The batter stands side-on: the bowler is to the left. */
  drive: clip(0.3, 0.5, [
    { t: -1.1, py: -0.13, pp: 8, sb: 20, hy: 78, hp: 4, ax: 0.2, ay: 0, az: 0.02, bx: 0.2, by: 0, bz: 0.02, rx: -0.17, ry: -0.34, rz: 0.3, re: 0.4, le: 0.5, tx: 0.2, ty: -0.95, tz: -0.06, two: 0.11 },
    { t: -0.46, py: -0.12, pp: 8, sb: 16, st: -12, hy: 80, rx: -0.02, ry: -0.16, rz: 0.26, re: 0.5, le: 0.6, tx: 0.55, ty: 0.75, tz: -0.2, ax: 0.22, az: 0.02 },
    { t: -0.2, py: -0.15, px: 0.12, st: -14, hy: 76, rx: 0.02, ry: -0.13, rz: 0.24, tx: 0.62, ty: 0.62, tz: -0.3, ax: 0.56, ay: 0.02, az: 0.1, ap: -4, bp: 10 },
    { t: -0.08, py: -0.17, px: 0.2, st: 0, rx: -0.1, ry: -0.36, rz: 0.26, tx: 0.78, ty: -0.6, tz: -0.06, ax: 0.58, ay: 0, ap: 0, bp: 24 },
    { t: 0, py: -0.15, px: 0.26, st: 14, pp: 10, sb: 18, hy: 60, hp: 16, rx: -0.3, ry: -0.34, rz: 0.26, re: 0.4, le: 0.9, tx: -0.16, ty: -0.97, tz: 0.06, ax: 0.58, az: 0.1, bx: 0.2, bp: 34 },
    { t: 0.12, py: -0.13, px: 0.28, st: 30, pp: 5, sb: 12, hy: 56, hp: 0, rx: -0.4, ry: -0.12, rz: 0.36, tx: -0.96, ty: -0.05, tz: 0.2, bp: 46 },
    { t: 0.34, py: -0.1, px: 0.27, st: 42, pp: 0, sb: 4, hy: 62, hp: -14, rx: -0.34, ry: 0.22, rz: 0.26, re: 0.9, le: 0.9, tx: -0.4, ty: 0.6, tz: -0.7, bp: 52 },
    { t: 1.3, py: -0.08, px: 0.23, st: 40, sb: 2, hy: 58, hp: -18, rx: -0.32, ry: 0.2, rz: 0.26, re: 0.9, le: 0.9, tx: -0.34, ty: 0.55, tz: -0.75, ax: 0.5, ay: 0, az: 0.08, bx: 0.2, by: 0, bz: 0.02, bp: 46, two: 0.11 },
    { t: 1.8, py: -0.04, px: 0, st: 0, sb: 4, hy: 50, hp: -6, rx: -0.04, ry: -0.3, rz: 0.32, re: 0.3, le: 0.4, tx: 0.1, ty: 0.3, tz: 0.9, ax: 0.14, az: 0, bx: 0.14, bz: 0, bp: 0 },
  ]),
  bowl: clip(0.18, 0.4, [
    { t: -0.46, up: 0.16, pw: -40, st: -16, sb: -4, lx: 0.02, ly: 0.16, lz: 0.28, le: 0.6, rx: -0.02, ry: -0.02, rz: 0.26, re: 0.5, ax: 0.12, ay: 0.32, az: 0.2, ap: 20, bx: 0.12, by: 0.02, bz: 0.02, bp: 30, py: 0 },
    { t: -0.26, up: 0, py: -0.08, pw: -56, st: -20, sb: -10, ss: 6, lx: 0.12, ly: 0.52, lz: 0.16, le: 0.6, rx: 0.12, ry: -0.5, rz: -0.12, re: 0.1, ay: 0.36, az: 0.42, ap: 6, bx: 0.12, by: 0, bz: -0.08, bp: 0 },
    { t: -0.15, py: -0.1, pw: -42, st: -20, sb: -10, lx: 0.16, ly: 0.32, lz: 0.4, rx: 0.16, ry: -0.18, rz: -0.48, ay: 0.08, az: 0.62, ap: -10, bz: -0.24, bp: 26 },
    { t: -0.07, py: -0.1, pw: -26, st: -10, sb: -4, rx: 0.14, ry: 0.32, rz: -0.4, re: 0.6, lx: 0.18, ly: 0.0, lz: 0.42, ay: 0, az: 0.62, ap: 0, bz: -0.36, bp: 44 },
    { t: 0, py: -0.08, pw: -6, st: 6, sb: 8, ss: -8, rx: 0.06, ry: 0.54, rz: 0.06, re: 0.7, lx: 0.14, ly: -0.24, lz: 0.3, ax: 0.12, az: 0.56, bx: 0.12, bz: -0.42, bp: 56 },
    { t: 0.12, py: -0.1, pw: 14, st: 24, sb: 34, rx: -0.08, ry: 0.0, rz: 0.52, re: 0.3, lx: 0.16, ly: -0.42, lz: -0.02, az: 0.44, by: 0.16, bz: -0.4, bp: 74 },
    { t: 0.32, py: -0.12, pw: 26, st: 34, sb: 38, pp: 10, rx: -0.3, ry: -0.44, rz: 0.12, lx: 0.24, ly: -0.3, lz: -0.32, ax: 0.12, ay: 0, az: 0.12, ap: 16, bx: 0.12, by: 0.16, bz: 0.16, bp: 30 },
    { t: 0.7, py: -0.08, pw: 4, st: 6, sb: 16, ss: 0, pp: 6, rx: 0.08, ry: -0.36, rz: 0.22, lx: 0.1, ly: -0.36, lz: 0.2, ax: 0.12, az: 0, bx: 0.12, by: 0, bz: 0.14, ap: 10, bp: 0 },
  ]),
  /** Two hands on the stick, ball low in front. */
  hit: clip(0.2, 0.3, [
    { t: -0.34, py: -0.16, pp: 16, sb: 22, pw: -20, st: -34, rx: 0.2, ry: -0.22, rz: 0.12, re: 0.6, le: 0.8, tx: 0.7, ty: 0.3, tz: -0.62, two: 0.2, ax: 0.16, ay: 0, az: 0.42, bx: 0.18, by: 0, bz: -0.2, bp: 16 },
    { t: -0.1, py: -0.2, pp: 18, sb: 24, pw: -8, st: -14, rx: 0.1, ry: -0.42, rz: 0.24, tx: 0.62, ty: -0.7, tz: -0.2, bp: 30 },
    { t: 0, py: -0.2, pp: 18, sb: 24, pw: 2, st: 2, rx: -0.02, ry: -0.42, rz: 0.33, tx: 0.16, ty: -0.88, tz: 0.44, two: 0.2, az: 0.42, bp: 40 },
    { t: 0.16, py: -0.16, sb: 20, pw: 14, st: 22, rx: -0.2, ry: -0.26, rz: 0.44, tx: -0.42, ty: 0.05, tz: 0.9, bp: 50 },
    { t: 0.5, py: -0.12, pp: 14, sb: 18, pw: 0, st: 0, rx: -0.05, ry: -0.36, rz: 0.38, tx: 0.2, ty: -0.8, tz: 0.55, two: 0.24, ax: 0.18, az: 0.08, bx: 0.18, by: 0, bz: 0, bp: 0 },
  ]),
  /** Full-length save to the keeper's left. Mirrored in code for the right. */
  dive: clip(0.14, 0.5, [
    { t: -0.45, py: -0.22, sb: 20, lx: 0.3, ly: -0.2, lz: 0.28, rx: 0.3, ry: -0.2, rz: 0.28, ax: 0.3, ay: 0, az: 0, bx: 0.26, by: 0, bz: 0 },
    { t: -0.18, py: -0.24, px: 0.35, pr: -34, ss: -12, sb: 10, lx: 0.24, ly: 0.3, lz: 0.24, le: 0.7, rx: 0.02, ry: 0.32, rz: 0.26, re: 0.7, ax: 0.42, ay: 0, az: 0.05, ap: 30, bx: 0.1, by: 0.12, bz: -0.05, bp: 40 },
    { t: 0.02, py: -0.18, px: 1.05, pr: -74, ss: -8, sb: 2, lx: 0.12, ly: 0.54, lz: 0.08, rx: 0.02, ry: 0.54, rz: 0.1, ax: 0.2, ay: 0.5, az: -0.1, ap: 40, bx: -0.12, by: 0.9, bz: -0.1, bp: 40 },
    { t: 0.32, py: -0.82, px: 1.7, pr: -86, ss: 0, lx: 0.12, ly: 0.52, lz: 0.12, rx: 0.02, ry: 0.5, rz: 0.2, ax: 0.86, ay: 0.1, az: -0.1, bx: -0.84, by: 0.32, bz: -0.05 },
    { t: 1.5, py: -0.84, px: 1.8, pr: -84, sb: 10, lx: 0.2, ly: 0.4, lz: 0.2, rx: 0.05, ry: 0.3, rz: 0.36, ax: 0.98, ay: 0.08, az: 0.1, bx: -0.95, by: 0.3, bz: 0.1 },
    { t: 2.4, py: -0.45, px: 1.8, pr: -10, sb: 34, pp: 20, lx: 0.1, ly: -0.44, lz: 0.2, rx: 0.1, ry: -0.44, rz: 0.2, ax: -1.6, ay: 0, az: 0.2, ap: 0, bx: 1.95, by: 0, bz: -0.2, bp: 50, hp: 30 },
  ]),
  tag: clip(0.16, 0.3, [
    { t: -0.22, sb: 24, rx: 0.2, ry: -0.1, rz: 0.24, re: 0.5 },
    { t: 0, sb: 36, pp: 22, py: -0.3, st: 24, rx: 0.06, ry: -0.05, rz: 0.55, re: 0.3, ax: 0.2, ay: 0, az: 0.5, bx: 0.24, by: 0, bz: -0.34, bp: 44, lx: 0.34, ly: -0.2, lz: -0.2 },
    { t: 0.3, sb: 24, py: -0.2, st: 0, rx: 0.32, ry: -0.16, rz: 0.26, ax: 0.26, az: 0.1, bx: 0.26, bz: -0.06, bp: 10 },
  ]),
  pump: clip(0.2, 0.3, [
    { t: -0.3, sb: 6, rx: 0.12, ry: -0.36, rz: 0.24, re: 0.3, lx: 0.12, ly: -0.36, lz: 0.2 },
    { t: 0, sb: 18, py: -0.13, hp: 8, rx: 0.02, ry: -0.08, rz: 0.3, re: 0.2, lx: 0.1, ly: -0.12, lz: 0.28 },
    { t: 0.2, sb: 16, py: -0.12, rx: 0.02, ry: -0.18, rz: 0.3 },
    { t: 0.4, sb: 16, py: -0.12, rx: 0.02, ry: -0.05, rz: 0.32, lx: 0.1, ly: -0.1, lz: 0.28 },
    { t: 0.8, sb: 2, py: -0.02, hp: -12, rx: 0.2, ry: 0.4, rz: 0.12, re: 0.7, lx: 0.12, ly: -0.4, lz: 0.14 },
    { t: 1.5, sb: 2, py: -0.02, hp: -12, rx: 0.2, ry: 0.44, rz: 0.1, re: 0.7, lx: 0.1, ly: -0.45, lz: 0.1 },
  ]),
} satisfies Record<string, Clip>;
export type ClipName = keyof typeof clips;

/** Lays a clip over a pose. `t` is the time from contact; `mirror` swaps left and right. */
export function overlay(p: Float32Array, name: ClipName, t: number, mirror = false, amount = 1) {
  const c: Clip = clips[name];
  const w = amount * Math.min(smooth((t - c.from + c.fadeIn) / c.fadeIn), smooth((c.to + c.fadeOut - t) / c.fadeOut));
  if (w <= 0) return;
  for (const { i, t: ts, v } of c.tracks) {
    const n = ts.length;
    let x: number;
    if (t <= ts[0]) x = v[0];
    else if (t >= ts[n - 1]) x = v[n - 1];
    else {
      let k = 0;
      while (t > ts[k + 1]) k++;
      const h = ts[k + 1] - ts[k], u = (t - ts[k]) / h, u2 = u * u, u3 = u2 * u;
      const slope = (a: number) => (a <= 0 || a >= n - 1 ? 0 : (v[a + 1] - v[a - 1]) / (ts[a + 1] - ts[a - 1]));
      x = (2 * u3 - 3 * u2 + 1) * v[k] + (u3 - 2 * u2 + u) * h * slope(k) + (3 * u2 - 2 * u3) * v[k + 1] + (u3 - u2) * h * slope(k + 1);
    }
    let j = i;
    if (mirror) {
      if (i >= P.lx && i <= P.le) j = i + 4; else if (i >= P.rx && i <= P.re) j = i - 4;
      else if (i >= P.ax && i <= P.ak) j = i + 5; else if (i >= P.bx && i <= P.bk) j = i - 5;
      else if (i === P.px || i === P.pw || i === P.pr || i === P.st || i === P.ss || i === P.hy || i === P.tx || i === P.two) x = -x;
    }
    p[j] = lerp(p[j], x, w);
  }
}

/** One stroke of a skater: a deep glide on one leg while the other pushes out and back. */
export function skate(p: Float32Array, phase: number, turn: number) {
  p.fill(0);
  const s = Math.sin(TAU * phase);
  p[P.py] = -0.27; p[P.pp] = 34 * DEG; p[P.sb] = 26 * DEG; p[P.hp] = -8 * DEG;
  p[P.px] = 0.1 * s; p[P.pr] = (-turn * 15 - 5 * s) * DEG; p[P.pw] = 9 * s * DEG; p[P.st] = -20 * s * DEG;
  for (const [k, i] of [[s, P.ax], [-s, P.bx]] as const) {
    const push = clamp01(-k);
    p[i] = 0.1 + push * 0.42; p[i + 1] = 0.09 + 0.12 * push * push; p[i + 2] = 0.05 - 0.42 * push; p[i + 3] = 22 * push * DEG;
  }
  p[P.lx] = 0.12; p[P.ly] = -0.36 + 0.1 * Math.abs(s); p[P.lz] = 0.05 + 0.4 * s; p[P.le] = 0.4;
  p[P.rx] = 0.12; p[P.ry] = -0.36 + 0.1 * Math.abs(s); p[P.rz] = 0.05 - 0.4 * s; p[P.re] = 0.4;
}

/** Clearing a hurdle. `u` runs from -1 at take-off to 1 at landing. */
export function hurdle(p: Float32Array, u: number) {
  const w = smooth(1.25 - Math.abs(u) * 1.0);
  const put = (i: number, v: number) => { p[i] = lerp(p[i], v, w); };
  const k = clamp01((u + 1) / 2);
  put(P.up, 0.42 * (1 - u * u)); put(P.pp, 14 * DEG); put(P.sb, 32 * DEG); put(P.st, 22 * DEG); put(P.pw, 0); put(P.hp, 4 * DEG);
  put(P.ax, 0.08); put(P.ay, lerp(0.42, 0.02, k ** 1.6)); put(P.az, lerp(0.72, 0.3, k)); put(P.ap, lerp(-12, 26, k) * DEG); put(P.ak, 0);
  put(P.bx, lerp(0.12, 0.34, Math.sin(Math.PI * k))); put(P.by, lerp(0.1, 0.44, Math.sin(Math.PI * Math.min(1, k * 1.1)))); put(P.bz, lerp(-0.7, 0.3, k ** 1.3)); put(P.bp, lerp(60, 30, k) * DEG); put(P.bk, Math.sin(Math.PI * k));
  put(P.rx, 0.02); put(P.ry, lerp(0.0, -0.3, k)); put(P.rz, lerp(0.52, 0.1, k)); put(P.lx, 0.22); put(P.ly, -0.26); put(P.lz, lerp(-0.22, 0.2, k));
}

/** Down in the blocks. */
export function crouchStart(p: Float32Array, w: number) {
  const set: [number, number][] = [[P.py, -0.42], [P.pz, -0.1], [P.pp, 52 * DEG], [P.sb, 44 * DEG], [P.hp, 34 * DEG], [P.st, 0], [P.pw, 0], [P.lx, 0], [P.ly, -0.54], [P.lz, 0.02], [P.le, 0], [P.rx, 0], [P.ry, -0.54], [P.rz, 0.02], [P.re, 0], [P.ax, 0.1], [P.ay, 0.03], [P.az, -0.2], [P.ap, 50 * DEG], [P.bx, 0.1], [P.by, 0.05], [P.bz, -0.55], [P.bp, 66 * DEG]];
  for (const [i, v] of set) p[i] = lerp(p[i], v, w);
}
export { POSE };
