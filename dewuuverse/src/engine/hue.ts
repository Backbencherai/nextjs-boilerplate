import { Matrix3 } from "three";

/* The colour of the first light. Every universe that somebody makes can have its own: a small matrix turns all
   colours of the light, white stays white. index.html does the same for the first page. */
const turned = (deg: number) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]; };
/** gold, rose, violet, and a blue fire: red and blue change places */
export const LIGHT: number[][] = [turned(0), turned(-42), turned(-92), [0, .04, .96, .02, .96, .02, .96, .04, 0]];
export const HUE = { value: new Matrix3() };
export function setLight(look: number) { const m = LIGHT[look] ?? LIGHT[0]; HUE.value.set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]); }
/** one colour in the light of a universe */
export function shade(hex: string, look: number) {
  if (!look) return hex; const m = LIGHT[look] ?? LIGHT[0], q = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), k = (i: number) => Math.round(Math.min(255, Math.max(0, m[i] * q[0] + m[i + 1] * q[1] + m[i + 2] * q[2])));
  return `rgba(${k(0)},${k(3)},${k(6)},${hex.length > 7 ? parseInt(hex.slice(7, 9), 16) / 255 : 1})`;
}
