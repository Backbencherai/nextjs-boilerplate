import { Color, Vector3, type Texture } from "three";

/* The light of a moment: where the sun is, how blue the shadows are, whether the lamps are on. Two moments can melt into
   each other, and everything that is drawn looks into the same numbers. */
type V3 = [number, number, number];
export type Name = "day" | "sunset" | "sunrise" | "night" | "storm" | "dawn" | "first";
export const ROWS: Name[] = ["day", "sunset", "sunrise", "night", "storm", "dawn", "first"];
export type Mood = { sun: [number, number]; /** colour of the sun or moon for round things */ sunC: V3; up: V3; side: V3; down: V3; /** the five kinds of light that were painted onto the palace */ sky: V3; day: V3; set: V3; rise: V3; lamp: V3; /** exposure, colour, contrast */ grade: V3; stars: number; /** below the clouds, as the screen shows it */ low: V3; /** glow around the sun */ glow: V3; /** windows shine */ inside: number };
const k = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], O: V3 = [0, 0, 0];
export const MOODS: Record<Name, Mood> = {
  day: { sun: [-118, 42], sunC: k([1, .93, .80], 2.6), up: k([.36, .58, 1], .85), side: k([.68, .84, 1.05], .85), down: k([1, 1, 1.02], .95), sky: k([.70, .84, 1.08], .92), day: k([1, .92, .78], 2.35), set: O, rise: O, lamp: O, grade: [1.02, 1.42, 1.28], stars: 0, low: [.86, .89, .93], glow: O, inside: 0 },
  sunset: { sun: [56, 4], sunC: k([1, .47, .17], 3.6), up: k([.42, .40, .78], .50), side: k([.98, .58, .50], .62), down: k([.86, .56, .52], .55), sky: k([.80, .58, .70], .62), day: O, set: k([1, .50, .20], 3.0), rise: O, lamp: k([1, .60, .28], .30), grade: [1.18, 1.42, 1.2], stars: 0, low: [.70, .50, .48], glow: [.85, .42, .18], inside: .35 },
  sunrise: { sun: [-26, 8], sunC: k([1, .62, .34], 3.0), up: k([.44, .52, .92], .62), side: k([.98, .74, .66], .74), down: k([.88, .72, .68], .66), sky: k([.86, .74, .84], .72), day: O, set: O, rise: k([1, .64, .38], 2.8), lamp: O, grade: [1.14, 1.4, 1.2], stars: 0, low: [.74, .63, .60], glow: [.80, .52, .32], inside: .05 },
  night: { sun: [-20, 26], sunC: k([.52, .70, 1], .62), up: k([.07, .12, .30], .55), side: k([.13, .20, .42], .55), down: k([.22, .32, .56], .50), sky: k([.16, .25, .52], .50), day: O, set: O, rise: k([.50, .68, 1], .55), lamp: k([1, .60, .27], 1.15), grade: [1.35, 1.35, 1.24], stars: 1, low: [.25, .31, .47], glow: [.10, .14, .24], inside: 1 },
  storm: { sun: [-60, 40], sunC: k([.72, .86, 1], .34), up: k([.16, .20, .26], .75), side: k([.28, .34, .42], .75), down: k([.24, .30, .36], .7), sky: k([.32, .40, .50], .72), day: k([.72, .86, 1], .10), set: O, rise: O, lamp: k([1, .60, .27], .85), grade: [1.2, 1.25, 1.28], stars: 0, low: [.24, .28, .33], glow: O, inside: .9 },
  /** the very first balloon: the sun stands behind it and shines through */
  first: { sun: [-8, 17], sunC: k([1, .86, .68], 2.5), up: k([.74, .84, 1.02], .92), side: k([1, .91, .84], .80), down: k([.46, .47, .34], .62), sky: k([.96, .92, .94], .88), day: O, set: O, rise: O, lamp: O, grade: [1.0, 1.36, 1.24], stars: 0, low: [.93, .89, .86], glow: O, inside: 0 },
  dawn: { sun: [-26, 13], sunC: k([1, .80, .62], 1.15), up: k([.74, .82, .98], .80), side: k([1, .90, .84], .86), down: k([.60, .58, .54], .6), sky: k([.96, .92, .94], .88), day: O, set: O, rise: k([1, .78, .58], .95), lamp: O, grade: [1.05, 1.3, 1.18], stars: 0, low: [.93, .89, .86], glow: [.55, .42, .30], inside: .1 },
};
const c3 = () => ({ value: new Color() }), v3 = () => ({ value: new Vector3() });
/** what the shaders look at */
export const U = { uSunDir: v3(), uSunC: c3(), uUp: c3(), uSide: c3(), uDown: c3(), uSkyC: c3(), uDayC: c3(), uSetC: c3(), uRiseC: c3(), uLampC: c3(), uFlash: v3(), uGrade: v3(), uEnv: { value: null as Texture | null }, uEnvRow: v3(), uLow: c3(), uGlow: c3(), uStars: { value: 0 }, uInside: { value: 0 }, /** a small light in every balloon at night: how strong, where in the heartbeat, how high the beat is now */ uLit: v3(), uTime: { value: 0 }, uWind: { value: new Vector3(.4, 0, .1) } };
export const toward = ([az, el]: [number, number], out = new Vector3()) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
/** a heart that beats: two strokes, then rest. x: how many beats have gone by */
export const pulse = (x: number) => { const up = (q: number) => { const k = Math.min(1, q / .09); return k * k * (3 - 2 * k); }, a = x - Math.floor(x), b = (a + .78) % 1; return up(a) * Math.exp(-a * 5.5) + .62 * up(b) * Math.exp(-b * 6.5); };
export const lit = (k: number, t: number) => { const x = t * .62; U.uLit.value.set(k, x, k > 0 ? pulse(x) : 0); };
const a3 = new Vector3(), b3 = new Vector3();
/** between two moments. lamps: more or less light from the lamps than usual */
export function setMood(a: Name, b: Name = a, t = 0, lamps = 1) {
  const A = MOODS[a], B = MOODS[b], m = (u: { value: Color | Vector3 }, p: V3, q: V3, f = 1) => { const x = (p[0] + (q[0] - p[0]) * t) * f, y = (p[1] + (q[1] - p[1]) * t) * f, z = (p[2] + (q[2] - p[2]) * t) * f; if ("isColor" in u.value) u.value.setRGB(x, y, z); else (u.value as Vector3).set(x, y, z); };
  toward(A.sun, a3); toward(B.sun, b3); U.uSunDir.value.copy(a3).lerp(b3, t); if (U.uSunDir.value.lengthSq() < .05) U.uSunDir.value.y += .4; U.uSunDir.value.normalize(); const dip = a === b ? 1 : 1 - .75 * Math.sin(Math.PI * t) * (1 - Math.max(0, a3.dot(b3)));
  m(U.uSunC, A.sunC, B.sunC, dip); m(U.uUp, A.up, B.up); m(U.uSide, A.side, B.side); m(U.uDown, A.down, B.down); m(U.uSkyC, A.sky, B.sky); m(U.uDayC, A.day, B.day); m(U.uSetC, A.set, B.set); m(U.uRiseC, A.rise, B.rise); m(U.uLampC, A.lamp, B.lamp, lamps); m(U.uGrade, A.grade, B.grade); m(U.uLow, A.low, B.low); m(U.uGlow, A.glow, B.glow);
  U.uStars.value = A.stars + (B.stars - A.stars) * t; U.uInside.value = (A.inside + (B.inside - A.inside) * t) * lamps; U.uEnvRow.value.set(ROWS.indexOf(a), ROWS.indexOf(b), t);
}
