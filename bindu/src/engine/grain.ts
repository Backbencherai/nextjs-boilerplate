import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from "three";
import { random } from "../lib/random";

/** soft spots of several sizes, without a seam: two different ones, a finer one, and a very smooth one */
export function grain(N = 256) {
  const rnd = random(23), a = new Uint8Array(N * N * 4), ease = (t: number) => t * t * (3 - 2 * t);
  for (let c = 0; c < 4; c++) {
    const s = new Float32Array(N * N); for (let o = c === 2 ? 4 : 1; o < (c === 3 ? 3 : 7); o++) { const n = 2 ** (o + 1), L = Float32Array.from({ length: n * n }, rnd), k = .62 ** o; for (let y = 0; y < N; y++) { const v = (y / N) * n, j = Math.floor(v), q = ease(v - j), r0 = (j % n) * n, r1 = ((j + 1) % n) * n; for (let x = 0; x < N; x++) { const u = (x / N) * n, i = Math.floor(u), p = ease(u - i), i1 = (i + 1) % n; s[y * N + x] += k * ((L[r0 + i] * (1 - p) + L[r0 + i1] * p) * (1 - q) + (L[r1 + i] * (1 - p) + L[r1 + i1] * p) * q); } } }
    const o = Float32Array.from(s).sort(), lo = o[Math.floor(o.length * .01)], hi = o[Math.floor(o.length * .99)]; for (let i = 0; i < N * N; i++) a[i * 4 + c] = Math.max(0, Math.min(255, ((s[i] - lo) / (hi - lo)) * 255));
  }
  const t = new DataTexture(a, N, N, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
