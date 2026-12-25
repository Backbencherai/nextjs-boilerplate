import { ball, dice, K, lathe, place, TAU, type V2, type V3, facing } from "./kit";
import type { Box } from "./parts";

/* What floats and what holds in the veins between two chambers. Each ring carries four times "I love you". */
export const PIPE = { r: 1, every: 1.9, cells: 34, pearls: 12 };
/** the middle of the vein. It leaves and arrives straight, in between it winds */
export function middle(t: number, len: number, bend: V2): V3 { const s = (a: number, b: number, x: number) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * q * (q * (q * 6 - 15) + 10); }, w = s(.03, .34, t) * (1 - s(.66, .97, t)); return [bend[0] * w * Math.sin(t * TAU * .9 + .3), bend[1] * w * Math.cos(t * TAU * .8), -len * t]; }
export const ahead = (t: number, len: number, bend: V2): V3 => { const e = 1e-3, a = middle(t - e, len, bend), b = middle(t + e, len, bend), d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
export function vessel(b: Box, len: number, bend: V2, seed: number) {
  const n = Math.floor((len - 1.2) / PIPE.every), r = dice(seed);
  for (let i = 0; i <= n; i++) {
    const t = (1.0 + i * PIPE.every) / len, d = ahead(t, len, bend), row = (seed * 7 + i * 5) % 39;
    b.part("ring", facing([-d[0], -d[1], -d[2]], middle(t, len, bend)), (g) => g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0], () => {
      const R = PIPE.r, w = .13; g.of(K.gold, () => { lathe(g, [[R * .957, -w], [R * .944, -w - .010], [R * .944, -w - .034], [R * .957, -w - .044], [R * 1.05, -w - .05]], 96, { edge: 1.2 }); lathe(g, [[R * 1.05, w + .05], [R * .957, w + .044], [R * .944, w + .034], [R * .944, w + .010], [R * .957, w]], 96, { edge: 1.2 }); });
      // the band itself looks inward, so it is made by hand
      g.of(K.words, () => { const m = 128; let a = -1, c = -1; for (let k = 0; k <= m; k++) { const u = k / m, q = u * TAU, x = Math.cos(q), z = Math.sin(q), p = R * .965, e = g.v([p * x, -w, p * z], [-x, 0, -z], (-u * 4) / 3, (row + 1) / 39), f = g.v([p * x, w, p * z], [-x, 0, -z], (-u * 4) / 3, row / 39); if (k) { g.tri(a, e, c); g.tri(c, e, f); } a = e; c = f; } });
      const m = 72; g.of(K.pearl, () => { for (let k = 0; k < m; k++) { const q = (k / m) * TAU; for (const s of [-1, 1]) g.with(place(R * .952 * Math.cos(q), s * (w + .022), R * .952 * Math.sin(q)), () => ball(g, .0165, 7, 5)); } });
    }));
  }
  // red cells: discs, thinner in the middle, polished like stones
  const disc: V2[] = [[0, -.018], [.030, -.020], [.060, -.030], [.084, -.034], [.102, -.024], [.109, 0], [.102, .024], [.084, .034], [.060, .030], [.030, .020], [0, .018]];
  for (let i = 0; i < PIPE.cells; i++) b.part("cell", place(), (g) => g.of(K.cell, () => lathe(g, disc, 26)));
  for (let i = 0; i < PIPE.pearls; i++) b.part("white", place(), (g) => g.of(K.pearl, () => ball(g, .035 + .045 * r(), 18, 12)));
}
