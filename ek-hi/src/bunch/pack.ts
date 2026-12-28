/* 22,000 balloons, packed the way real ones are: thrown into a shape at random, then they push each other
   until nobody sits inside anybody else. Once as a bunch on a string, once as a heart.
   Metres; the point where all strings meet is (0, 0, 0). Runs in a worker while the page loads. */

export const COUNT = 22000, SIZE = .30;
export type Packed = { n: number; /** x, y, z, size */ a: Float32Array; b: Float32Array; /** light that still arrives from +x -x +y -y +z -z, 0..255 */ la: Uint8Array; lb: Uint8Array; /** how far a balloon is from the outside (metres) */ da: Float32Array; db: Float32Array };

export function random(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** how far it is from the middle to the skin of the shape, for a direction */
type Shape = { mid: [number, number, number]; reach: (x: number, y: number, z: number) => number };

const table = (f: (x: number, y: number, z: number) => number) => {
  const W = 128, H = 64, T = new Float32Array((W + 1) * (H + 1));
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const v = (j / H) * Math.PI, u = (i / W) * 2 * Math.PI; T[j * (W + 1) + i] = f(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)); }
  return (x: number, y: number, z: number) => { let u = Math.atan2(z, x) / (2 * Math.PI); if (u < 0) u += 1; const v = Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI, a = Math.min(W - 1e-4, u * W), b = Math.min(H - 1e-4, v * H), i = a | 0, j = b | 0, p = a - i, q = b - j, k = j * (W + 1) + i; return (T[k] * (1 - p) + T[k + 1] * p) * (1 - q) + (T[k + W + 1] * (1 - p) + T[k + W + 2] * p) * q; };
};
const march = (inside: (x: number, y: number, z: number) => boolean) => (x: number, y: number, z: number) => { let r = 0; while (r < 3 && inside(x * r, y * r, z * r)) r += .02; let a = r - .02, b = r; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (inside(x * m, y * m, z * m)) a = m; else b = m; } return a; };

/** a drop that hangs from the sky upside down: round above, narrow where the strings are */
function drop(k: number, foot: number): Shape {
  const H = 2.30, y0 = -1.16, top = .575, wide = (t: number) => (t <= 0 || t >= 1 ? 0 : t > top ? Math.sqrt(1 - ((t - top) / (1 - top)) ** 2) : Math.pow(Math.sin((Math.PI / 2) * (t / top)), .92));
  const f = table(march((x, y, z) => { const t = (y - y0) / H, w = wide(t) * (1 + .030 * Math.sin(3 * Math.atan2(z, x) + 4 * y) + .022 * Math.sin(5 * Math.atan2(z, x) - 3 * y + 1)); return x * x + z * z < w * w; }));
  return { mid: [0, foot + 1.16 * k, 0], reach: (x, y, z) => f(x, y, z) * k };
}
/** a heart with a belly, its point towards the palace */
function heart(k: number, foot: number): Shape {
  const f = table(march((x, y, z) => { const X = x * 1.02, Y = y + .02, Z = z * 1.12, q = X * X + 2.25 * Z * Z + Y * Y - 1; return q * q * q - X * X * Y * Y * Y - .1125 * Z * Z * Y * Y * Y < 0 || X * X + Y * Y + Z * Z < .02; }));
  return { mid: [0, foot + 1.0 * k, 0], reach: (x, y, z) => f(x, y, z) * k };
}
function volume(s: Shape) { let v = 0; const n = 4000; for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + .5)) / n, a = i * 2.399963, r = Math.sqrt(1 - u * u), d = s.reach(Math.cos(a) * r, u, Math.sin(a) * r); v += (d * d * d) / 3; } return (v / n) * 4 * Math.PI; }
/** the shape in the size in which all of them fit in */
function fitted(make: (k: number) => Shape, room: number) { let a = 1, b = 12; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (volume(make(m)) < room) a = m; else b = m; } return make(a); }

function relax(P: Float32Array, n: number, s: Shape, times: number, push = .5) {
  const cell = SIZE * 1.22, [mx, my, mz] = s.mid, G = 64, half = (G * cell) / 2, head = new Int32Array(G * G * G), next = new Int32Array(n), M = new Float32Array(n * 3);
  const at = (v: number) => { const i = ((v + half) / cell) | 0; return i < 0 ? 0 : i > G - 1 ? G - 1 : i; };
  for (let t = 0; t < times; t++) {
    head.fill(-1); M.fill(0);
    for (let i = 0; i < n; i++) { const c = (at(P[i * 4 + 2] - mz) * G + at(P[i * 4 + 1] - my)) * G + at(P[i * 4] - mx); next[i] = head[c]; head[c] = i; }
    for (let i = 0; i < n; i++) {
      const x = P[i * 4], y = P[i * 4 + 1], z = P[i * 4 + 2], r = P[i * 4 + 3], cx = at(x - mx), cy = at(y - my), cz = at(z - mz);
      for (let c = Math.max(0, cz - 1); c <= Math.min(G - 1, cz + 1); c++) for (let b = Math.max(0, cy - 1); b <= Math.min(G - 1, cy + 1); b++) for (let a = Math.max(0, cx - 1); a <= Math.min(G - 1, cx + 1); a++)
        for (let j = head[(c * G + b) * G + a]; j >= 0; j = next[j]) { if (j <= i) continue; const dx = P[j * 4] - x, dy = P[j * 4 + 1] - y, dz = P[j * 4 + 2] - z, w = (r + P[j * 4 + 3]) * .5, d2 = dx * dx + dy * dy * .82 + dz * dz; if (d2 >= w * w || d2 < 1e-9) continue; const d = Math.sqrt(d2), k = ((w - d) / d) * push * .62; M[i * 3] -= dx * k; M[i * 3 + 1] -= dy * k; M[i * 3 + 2] -= dz * k; M[j * 3] += dx * k; M[j * 3 + 1] += dy * k; M[j * 3 + 2] += dz * k; }
    }
    for (let i = 0; i < n; i++) {
      let x = P[i * 4] + M[i * 3] - mx, y = P[i * 4 + 1] + M[i * 3 + 1] - my, z = P[i * 4 + 2] + M[i * 3 + 2] - mz; const d = Math.hypot(x, y, z) || 1e-6, R = s.reach(x / d, y / d, z / d) - P[i * 4 + 3] * .5; if (d > R) { const k = (R + (d - R) * .12) / d; x *= k; y *= k; z *= k; }
      P[i * 4] = x + mx; P[i * 4 + 1] = y + my; P[i * 4 + 2] = z + mz;
    }
  }
}

/** six numbers for every balloon: how much light still reaches it from each side */
function shade(P: Float32Array, n: number, s: Shape) {
  const cell = .30, G = 52, half = (G * cell) / 2, [mx, my, mz] = s.mid, D = new Float32Array(G * G * G), at = (v: number) => Math.max(0, Math.min(G - 1, ((v + half) / cell) | 0)), out = new Uint8Array(n * 6), deep = new Float32Array(n);
  for (let i = 0; i < n; i++) { const r = P[i * 4 + 3]; D[(at(P[i * 4 + 2] - mz) * G + at(P[i * 4 + 1] - my)) * G + at(P[i * 4] - mx)] += (Math.PI * r * r) / 4 / (cell * cell); }
  const step = [1, -1, G, -G, G * G, -G * G], O = step.map(() => new Float32Array(G * G * G));
  // the light goes through the grid once from every side, and gets a little wider on its way
  step.forEach((st, q) => { const o = O[q], ax = q >> 1, dir = q & 1 ? -1 : 1, S = [1, G, G * G], s0 = S[ax], s1 = S[(ax + 1) % 3], s2 = S[(ax + 2) % 3]; for (let k = 1; k < G; k++) { const l = dir > 0 ? G - 1 - k : k; for (let b = 1; b < G - 1; b++) for (let a = 1; a < G - 1; a++) { const c = l * s0 + b * s1 + a * s2, f = c + st; o[c] = .52 * (o[f] + D[f]) + .12 * (o[f + s1] + D[f + s1] + o[f - s1] + D[f - s1] + o[f + s2] + D[f + s2] + o[f - s2] + D[f - s2]); } } });
  for (let i = 0; i < n; i++) {
    const x = P[i * 4] - mx, y = P[i * 4 + 1] - my, z = P[i * 4 + 2] - mz, c = (at(z) * G + at(y)) * G + at(x), d = Math.hypot(x, y, z) || 1e-6, dp = Math.max(0, s.reach(x / d, y / d, z / d) - d); deep[i] = dp;
    for (let q = 0; q < 6; q++) { const ax = q >> 1, u = [x, y, z][ax] / d, toward = q & 1 ? -u : u, near = Math.min(1, Math.max(0, 1 - dp / .55)) * Math.max(0, toward); out[i * 6 + q] = Math.round(255 * Math.min(1, Math.max(Math.exp(-O[q][c] * .62), near * .92))); }
  }
  return { out, deep };
}

export function pack(n = COUNT, seed = 22000, steps = 34): Packed {
  const rnd = random(seed), R = (n * (Math.PI / 6) * SIZE ** 3) / .60, foot = 0, A = fitted((k) => drop(k, foot), R), B = fitted((k) => heart(k, foot), R * 1.02), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (;;) { const x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1, r = Math.hypot(x, y, z); if (r > 1 || r < 1e-3) continue; const m = 8, d = r * m, q = A.reach(x / r, y / r, z / r); if (d > q) continue; a[i * 4] = x * m + A.mid[0]; a[i * 4 + 1] = y * m + A.mid[1]; a[i * 4 + 2] = z * m + A.mid[2]; break; }
    a[i * 4 + 3] = SIZE * (.86 + .26 * rnd());
  }
  relax(a, n, A, steps);
  for (let i = 0; i < n; i++) { const x = a[i * 4] - A.mid[0], y = a[i * 4 + 1] - A.mid[1], z = a[i * 4 + 2] - A.mid[2], d = Math.hypot(x, y, z) || 1e-6, k = B.reach(x / d, y / d, z / d) / A.reach(x / d, y / d, z / d); b[i * 4] = x * k; b[i * 4 + 1] = y * k + B.mid[1]; b[i * 4 + 2] = z * k; b[i * 4 + 3] = a[i * 4 + 3]; }
  relax(b, n, B, steps);
  const sa = shade(a, n, A), sb = shade(b, n, B); return { n, a, b, la: sa.out, lb: sb.out, da: sa.deep, db: sb.deep };
}
