import type { G } from "./draw";

/* Water on paper, dot by dot: what lies under a drop is bent, the light gathers on its far side, and it throws a small
   shadow. Used wherever a drop is drawn into a picture instead of being filmed. */
const L = [.752, .659], rise = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** drops at x, y with radius r. join: how far they have run into each other (0 not at all, 1 completely one) */
export function water(g: G, list: [number, number, number][], join = 0) {
  if (!list.length) return; const m = g.getTransform(), u = m.a, D = list.map(([x, y, r]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * u]), C = g.canvas, pad = 1.6; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r] of D) { x0 = Math.min(x0, x - r * pad); x1 = Math.max(x1, x + r * pad); y0 = Math.min(y0, y - r * pad); y1 = Math.max(y1, y + r * pad); }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(C.width, Math.ceil(x1)); y1 = Math.min(C.height, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0; if (w < 4 || h < 4) return;
  const im = g.getImageData(x0, y0, w, h), p = im.data, src = new Uint8ClampedArray(p), S = new Float32Array(w * h), Z = new Float32Array(w * h), big = Math.max(...D.map((d) => d[2])), k = Math.max(.02, join) * big * 1.1;
  // how far inside every dot is: 0 in the middle of a drop, 1 at its rim
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x0 + i + .5, Y = y0 + j + .5; let d = 1e9, R = big; for (const [x, y, r] of D) { const a = Math.atan2(Y - y, X - x), e = Math.hypot(X - x, Y - y) - r * (1 + .022 * Math.cos(2 * a + r) + .016 * Math.cos(3 * a + x)); if (d > 1e8) { d = e; R = r; } else { const q = Math.min(1, Math.max(0, .5 + (.5 * (e - d)) / k)), n = d * q + e * (1 - q) - k * q * (1 - q); R = R * q + r * (1 - q); d = n; } } const s = 1 + d / R, n = j * w + i; S[n] = s; Z[n] = s < 1 ? .5 * R * Math.pow(1 - Math.pow(Math.max(0, s), 2.5), .54) : 0; }
  const at = (X: number, Y: number, c: number) => { const i = Math.min(w - 2, Math.max(0, X)), j = Math.min(h - 2, Math.max(0, Y)), a = i | 0, b = j | 0, f = i - a, q = j - b, n = (b * w + a) * 4 + c, o = n + w * 4; return (src[n] * (1 - f) + src[n + 4] * f) * (1 - q) + (src[o] * (1 - f) + src[o + 4] * f) * q; }, off = Math.round(big * .24);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const n = j * w + i, s = S[n], o = n * 4, soft = Math.min(1, Math.max(0, ((1 - s) * big) / 1.3 + .5)); const si = i - Math.round(L[0] * off), sj = j - Math.round(L[1] * off), s2 = si >= 0 && sj >= 0 ? S[sj * w + si] : 9, dark = rise(1.10, .80, s2) * .40 - rise(.74, .30, s2) * .30; let r = src[o] * (1 - dark), v = src[o + 1] * (1 - dark * .94), b = src[o + 2] * (1 - dark * .90);
    if (soft > 0) {
      const zx = (Z[n + 1] - Z[n - 1]) * .5, zy = (Z[n + w] - Z[n - w]) * .5, len = Math.hypot(zx, zy, 1), nx = -zx / len, ny = -zy / len, c = 1 / len, q = .75 * c - Math.sqrt(1 - .5625 * (1 - c * c)), tz = -.75 + q * c, X = i + ((q * nx) / -tz) * Z[n], Y = j + ((q * ny) / -tz) * Z[n], sx = S[n + 1] - S[n - 1], sy = S[n + w] - S[n - w], sl = Math.hypot(sx, sy) || 1, a = (sx * L[0] + sy * L[1]) / sl, F = Math.min(.8, .02 + .98 * Math.pow(1 - c, 5));
      const lit = .93 + .50 * rise(.25, .86, s) * Math.pow(Math.max(0, a), 1.6) - .27 * rise(.48, 1, s) * Math.max(0, -a), spark = rise(.90, .985, -a) * rise(.40, .50, s) * rise(.72, .60, s), A = [0, 1, 2].map((e) => Math.min(255, at(X, Y, e) * lit * [.97, 1, .985][e]) * (1 - F) + [196, 218, 220][e] * F + spark * 235);
      r += (A[0] - r) * soft; v += (A[1] - v) * soft; b += (A[2] - b) * soft;
    } p[o] = r; p[o + 1] = v; p[o + 2] = b;
  } g.putImageData(im, x0, y0);
}
