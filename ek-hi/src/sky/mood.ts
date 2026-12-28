import { Color, Vector3, Vector4, type Texture } from "three";

/* The light of a moment: where the sun stands, how blue the shadows are, how a picture of it is developed. Two moments can
   melt into each other, and everything that is drawn looks into the same numbers. */
type V3 = [number, number, number];
export type Name = "dawn" | "day" | "sunset" | "dusk" | "night";
export const ROWS: Name[] = ["dawn", "day", "sunset", "dusk", "night"];
export type Mood = { sun: [number, number]; sunC: V3; /** light from above, from the sides, and what the salt throws back */ up: V3; side: V3; down: V3; /** exposure, colour, contrast */ grade: V3; stars: number; /** the salt far away, as the screen shows it: for what stands on the picture */ low: V3; /** glow around the sun, and how bright its disc is */ glow: V3; disc: number };
const k = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], O: V3 = [0, 0, 0];
export const MOODS: Record<Name, Mood> = {
  dawn: { sun: [0, 9], sunC: k([1, .70, .42], 4.6), up: k([.52, .62, .95], .80), side: k([1, .88, .84], .98), down: k([1, .86, .76], .80), grade: [1.0, 1.32, 1.2], stars: 0, low: [.86, .78, .74], glow: [1, .72, .42], disc: 1 },
  day: { sun: [-115, 40], sunC: k([1, .95, .86], 2.7), up: k([.42, .62, 1], .80), side: k([.78, .90, 1.05], .62), down: k([1, .98, .94], .95), grade: [.92, 1.3, 1.26], stars: 0, low: [.90, .91, .93], glow: O, disc: 0 },
  sunset: { sun: [0, 5], sunC: k([1, .52, .22], 4.8), up: k([.46, .46, .86], .56), side: k([1, .72, .66], .84), down: k([1, .70, .56], .70), grade: [1.08, 1.36, 1.2], stars: 0, low: [.80, .62, .56], glow: [1, .48, .20], disc: 1 },
  dusk: { sun: [0, 9], sunC: k([1, .42, .22], .9), up: k([.42, .34, .66], .52), side: k([1, .50, .40], .52), down: k([.80, .45, .42], .40), grade: [1.12, 1.4, 1.2], stars: .15, low: [.52, .34, .38], glow: k([1, .40, .20], .35), disc: 0 },
  night: { sun: [-14, 30], sunC: k([.55, .72, 1], .72), up: k([.08, .13, .32], .60), side: k([.14, .21, .44], .55), down: k([.30, .40, .66], .42), grade: [1.3, 1.3, 1.22], stars: 1, low: [.20, .25, .40], glow: [.10, .14, .24], disc: 0 },
};
const c3 = () => ({ value: new Color() }), v3 = () => ({ value: new Vector3() });
/** what the shaders look at */
export const U = { uSunDir: v3(), uSunC: c3(), uUp: c3(), uSide: c3(), uDown: c3(), uGrade: v3(), uEnv: { value: null as Texture | null }, uEnvRow: v3(), uLow: c3(), uGlowC: c3(), uDisc: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uWind: { value: new Vector3(.4, 0, .1) }, /** a flame near the tiles: where, and how bright */ uFire: { value: new Vector4() } };
export const toward = ([az, el]: [number, number], out = new Vector3()) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
/** a heart that beats: two strokes, then rest. x: how many beats have gone by */
export const pulse = (x: number) => { const up = (q: number) => { const g = Math.min(1, q / .09); return g * g * (3 - 2 * g); }, a = x - Math.floor(x), b = (a + .78) % 1; return up(a) * Math.exp(-a * 5.5) + .62 * up(b) * Math.exp(-b * 6.5); };
const a3 = new Vector3(), b3 = new Vector3();
/** between two moments. sun: another place for the sun than usual, as [azimuth, height] in degrees */
export function setMood(a: Name, b: Name = a, t = 0, sun?: [number, number] | null, much = 1) {
  const A = MOODS[a], B = MOODS[b], m = (u: { value: Color | Vector3 }, p: V3, q: V3, f = 1) => { const x = (p[0] + (q[0] - p[0]) * t) * f, y = (p[1] + (q[1] - p[1]) * t) * f, z = (p[2] + (q[2] - p[2]) * t) * f; if ("isColor" in u.value) u.value.setRGB(x, y, z); else (u.value as Vector3).set(x, y, z); };
  let dip = 1; if (sun) toward(sun, U.uSunDir.value); else { toward(A.sun, a3); toward(B.sun, b3); U.uSunDir.value.copy(a3).lerp(b3, t); if (U.uSunDir.value.lengthSq() < .05) U.uSunDir.value.y += .4; U.uSunDir.value.normalize(); dip = a === b ? 1 : 1 - .75 * Math.sin(Math.PI * t) * (1 - Math.max(0, a3.dot(b3))); }
  m(U.uSunC, A.sunC, B.sunC, dip * much); m(U.uUp, A.up, B.up); m(U.uSide, A.side, B.side); m(U.uDown, A.down, B.down); m(U.uGrade, A.grade, B.grade); m(U.uLow, A.low, B.low); m(U.uGlowC, A.glow, B.glow, much);
  U.uStars.value = A.stars + (B.stars - A.stars) * t; U.uDisc.value = (A.disc + (B.disc - A.disc) * t) * much; U.uEnvRow.value.set(ROWS.indexOf(a), ROWS.indexOf(b), t);
}
