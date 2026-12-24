import { Vector3 } from "three";
import type { Shot } from "../engine/stage";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, soft in between */
export const soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); };
export const outCubic = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

/** one moment of a camera move. rest: the camera comes to a stop here */
export type Key = { t: number; at: [number, number, number]; to: [number, number, number]; fov?: number; roll?: number; sx?: number; sy?: number; rest?: boolean };

const FIELDS = 10;
/** a camera move through all keys, without corners */
export function track(keys: Key[], fov = 58) {
  const v = keys.map((k) => [...k.at, ...k.to, k.fov ?? fov, k.roll ?? 0, k.sx ?? 0, k.sy ?? 0]);
  const m = keys.map((k, i) => {
    if (k.rest || i === 0 || i === keys.length - 1) return new Array(FIELDS).fill(0);
    const dt = keys[i + 1].t - keys[i - 1].t, a = k.t - keys[i - 1].t, b = keys[i + 1].t - k.t;
    // slope that respects how long both sides last, and never overshoots
    return v[i].map((x, j) => {
      const l = (x - v[i - 1][j]) / a, r = (v[i + 1][j] - x) / b;
      if (l * r <= 0) return 0;
      const s = (l * b + r * a) / dt, cap = 3 * Math.min(Math.abs(l), Math.abs(r));
      return Math.sign(s) * Math.min(Math.abs(s), cap);
    });
  });
  const shot: Shot = { at: new Vector3(), to: new Vector3(), fov };
  return (t: number): Shot => {
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
    const h = keys[i + 1].t - keys[i].t, u = clamp((t - keys[i].t) / h), u2 = u * u, u3 = u2 * u;
    const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2;
    const o = v[i].map((x, j) => a * x + b * h * m[i][j] + c * v[i + 1][j] + d * h * m[i + 1][j]);
    shot.at.set(o[0], o[1], o[2]); shot.to.set(o[3], o[4], o[5]);
    shot.fov = o[6]; shot.roll = o[7]; shot.shiftX = o[8]; shot.shiftY = o[9];
    return shot;
  };
}

/** how far away the camera must be to see something w wide and h high */
export function far(w: number, h: number, fov: number, aspect: number) {
  const t = Math.tan((fov * Math.PI) / 360);
  return Math.max(h / 2 / t, w / 2 / (t * aspect));
}

/** a value that moves softly from one time to the next and rests where two values are the same */
export const line = (keys: [number, number][]) => (t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], soft(keys[i - 1][0], keys[i][0], t));
  return keys[keys.length - 1][1];
};

/** while the show is between from and to, this text hangs next to the picture */
export type Mark = { from: number; to: number; id: string };
/** a sound at this moment */
export type Cue = { t: number; sound: string; k?: number };
/** here the show waits for her for a while */
export type Hold = { t: number; id: string; wait: number };
/** a part of the evening: everything in it follows from its time */
export interface Part {
  readonly id: string;
  readonly length: number;
  readonly marks: Mark[];
  readonly holds: Hold[];
  readonly cues: Cue[];
  /** draws nothing, only puts everything in its place for second t */
  tick(t: number, dt: number): void;
  /** true while something that is needed at second t has not arrived yet */
  stuck?(t: number): boolean;
  /** false while this part has not arrived at all */
  ready?(): boolean;
  /** the screen has another shape */
  plan(): void;
  enter?(): void;
  leave?(): void;
}
