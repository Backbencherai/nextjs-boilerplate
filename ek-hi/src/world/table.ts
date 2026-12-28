import { DataTexture, FloatType, HalfFloatType, LinearFilter, RGBAFormat, DataUtils } from "three";

/* How a row of tiles falls. Each one leans on the next, so one number is enough for all of them: how many tiles ago the wave
   passed. Worked out exactly, so no tile ever goes through another one. All lengths in centimetres. */
export const TILE = { w: 2.4, h: 4.8, t: .75, d: 2.6 };
export const PER = 64, LONG = 20;
/** the tile behind has to lean this far when the next one leans by a */
export const lean = (a: number, { h, t, d } = TILE) => a + Math.asin(Math.min(1, (d * Math.cos(a) - t) / h));
export function table(s = TILE, a = .66) {
  const n = PER * LONG, o = new Float32Array(n), hit = Math.asin((s.d - s.t) / s.h), rest = Math.acos(s.t / s.d);
  for (let i = 0; i < n; i++) { const p = i / PER; o[i] = p < 1 ? hit * (a * p + (1 - a) * p * p) : Math.min(rest, lean(o[i - PER], s)); } return { list: o, hit, rest };
}
export const T0 = table();
/** the same for this side: how far a tile leans, p tiles after the wave */
export const leaning = (p: number, l = T0.list) => { if (p <= 0) return 0; const x = Math.min(l.length - 1.001, p * PER), i = Math.floor(x); return l[i] + (l[i + 1] - l[i]) * (x - i); };
void FloatType;
let pic: DataTexture | null = null;
export function angles() { if (pic) return pic; const n = T0.list.length, d = new Uint16Array(n * 4); for (let i = 0; i < n; i++) d.fill(DataUtils.toHalfFloat(T0.list[i]), i * 4, i * 4 + 4); pic = new DataTexture(d, n, 1, RGBAFormat, HalfFloatType); pic.minFilter = pic.magFilter = LinearFilter; pic.generateMipmaps = false; pic.needsUpdate = true; return pic; }
