import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from "three";
import { random } from "../bunch/pack";

/** soft spots of several sizes that repeat without a seam: for plaster, stone, latex and clouds. Two different ones, and a fine one */
export function grain(N = 256) {
  const rnd = random(7), a = new Uint8Array(N * N * 4), sum = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)];
  sum.forEach((s, c) => { for (let o = c === 2 ? 4 : 1; o < (c === 3 ? 3 : 7); o++) { const n = 2 ** (o + 1), L = Float32Array.from({ length: n * n }, rnd), k = .62 ** o; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), f = (t: number) => t * t * (3 - 2 * t), p = f(u - i), q = f(v - j), g = (a_: number, b_: number) => L[((b_ + n) % n) * n + ((a_ + n) % n)]; s[y * N + x] += k * ((g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q); } } });
  sum.forEach((s, c) => { const o = Float32Array.from(s).sort(), lo = o[Math.floor(o.length * .01)], hi = o[Math.floor(o.length * .99)]; for (let i = 0; i < N * N; i++) a[i * 4 + c] = Math.max(0, Math.min(255, ((s[i] - lo) / (hi - lo)) * 255)); });
  const t = new DataTexture(a, N, N, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
