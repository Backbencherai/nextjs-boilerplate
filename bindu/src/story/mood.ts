import { Vector3 } from "three";
import { DAY, type View } from "./view";

/* One day passes on the way: morning at the book, evening at the sea, night when everybody dances, and a new morning. */
export type Mood = { sun: Vector3; fill: Vector3; low: Vector3; high: Vector3; leaf: number };
const m = (sun: number[], fill: number[], low: number[], high: number[], leaf: number): Mood => ({ sun: new Vector3(...sun), fill: new Vector3(...fill), low: new Vector3(...low), high: new Vector3(...high), leaf });
export const MOOD = {
  day: DAY as Mood, golden: m([8.0, 6.1, 3.9], [1.75, 1.7, 1.66], [4.7, 3.95, 2.9], [3.9, 3.6, 3.1], .5),
  sunset: m([7.6, 3.9, 1.7], [1.45, 1.10, 1.14], [7.4, 3.3, 1.25], [2.9, 1.45, 1.75], .22), dusk: m([.55, .40, .75], [.50, .46, .78], [1.25, .62, .86], [.26, .24, .56], .2),
  night: m([.34, .42, .80], [.36, .36, .62], [.115, .100, .25], [.040, .040, .12], .2), rain: m([.42, .56, .92], [.46, .56, .82], [.20, .26, .44], [.060, .080, .17], .35),
  morning: m([8.2, 6.6, 4.6], [2.0, 1.95, 1.95], [5.0, 4.3, 3.5], [4.1, 3.9, 3.5], .55),
} as const;
export function mix2(a: Mood, b: Mood, k: number, out: Mood = m([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 0)) { for (const n of ["sun", "fill", "low", "high"] as const) out[n].lerpVectors(a[n], b[n], k); out.leaf = a.leaf + (b.leaf - a.leaf) * k; return out; }
export function tint(v: View, q: Mood) { for (const n of ["sun", "fill", "low", "high"] as const) v[n].copy(q[n]); v.leaf = q.leaf; }
