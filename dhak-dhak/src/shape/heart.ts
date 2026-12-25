import { ball, clamp, cross, disc, K, lathe, mix, place, sheet, smooth, sub, TAU, turn, unit, wire, type Geo, type M, type V3 } from "./kit";
import type { Box } from "./parts";

/* The heart itself: ten petals of red enamel in gold, with a string of pearls over every seam.
   phi goes around it (0 is towards her), lam from the tip (-90 degrees) over the lobes down into the middle (+90). */
const A = 1, B = .6, C = .95, LIFT = .9, POW = .85, SOFT = .1, LOW = .35, DOWN = .13;
export const PETALS = 10, HALF = Math.PI / PETALS;
const lift = (x: number) => LIFT * ((x * x + SOFT * SOFT) ** (POW / 2) - SOFT ** POW);
export function skin(phi: number, lam: number): V3 {
  const c = Math.cos(lam), s = Math.sin(lam), x = A * Math.sin(phi) * c * (1 - LOW * .5 * Math.max(0, -s) ** 2);
  return [x, C * s + lift(x) - DOWN, B * Math.cos(phi) * c * (1 + .14 * s)];
}
export const TIP: V3 = [0, -C - DOWN, 0], CLEFT: V3 = [0, C - DOWN, 0];
export function outward(phi: number, lam: number): V3 { const e = 2e-3, a = sub(skin(phi + e, lam), skin(phi - e, lam)), b = sub(skin(phi, lam + e), skin(phi, lam - e)), n = unit(cross(a, b)); return Number.isFinite(n[0]) ? n : [0, Math.sign(lam), 0]; }
/** on the skin, or h above it */
export const over = (phi: number, lam: number, h: number): V3 => { const p = skin(phi, lam), n = outward(phi, lam); return [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h]; };
/** how far one goes on the skin with one step around */
const wide = (phi: number, lam: number) => { const e = 1e-3; return Math.hypot(...sub(skin(phi + e, lam), skin(phi - e, lam))) / (2 * e); };

const L0 = -1.5, L1 = 1.46, RIM = .034, THICK = .034;
/** the angle a gold rim takes away from a petal at this height */
const gap = (phi: number, lam: number, w: number) => Math.min(HALF, w / Math.max(1e-4, wide(phi, lam)));

export function petal(g: Geo, k: number, fine = 1) {
  const f0 = k * 2 * HALF, nv = Math.round(44 * fine), nu = Math.round(10 * fine), lam = (v: number) => mix(L0, L1, v);
  const mid = skin(f0, .12), n0 = outward(f0, .12), ax = unit(cross([0, 1, 0], n0)), ay = cross(n0, ax);
  const flat = (p: V3): [number, number] => { const d = sub(p, mid); return [d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2], d[0] * ay[0] + d[1] * ay[1] + d[2] * ay[2]]; };
  const inner = (u: number, v: number, w: number, h: number) => { const l = lam(v), s = u * 2 - 1, f = f0 + s * (HALF - gap(f0 + s * HALF, l, w)); return over(f, l, h); };
  // enamel, a little higher in the middle
  g.of(K.enamel, () => sheet(g, nu, nv, (u, v) => inner(u, v, RIM * .72, .004 + .012 * (1 - (u * 2 - 1) ** 4) * smooth(0, .12, v) * smooth(1, .88, v)), { uv: (u, v) => flat(inner(u, v, RIM, 0)) }));
  // inside: gold with words
  g.of(K.words, () => sheet(g, 8, Math.round(36 * fine), (u, v) => inner(u, v, .002, -THICK), { flip: true, uv: (u, v) => { const q = flat(inner(u, v, RIM, 0)); return [q[0], q[1]]; } }));
  for (const s of [0, 1]) {
    // the edge of the petal and the gold rim that lies on it
    g.of(K.gold, () => {
      sheet(g, 1, nv, (u, v) => { const l = lam(v), f = f0 + (s * 2 - 1) * (HALF - gap(f0 + (s * 2 - 1) * HALF, l, .002)); return over(f, l, mix(-THICK, .004, u)); }, { flip: s === 0 });
      const path: V3[] = []; for (let i = 0; i <= nv; i++) { const l = lam(i / nv), e = f0 + (s * 2 - 1) * HALF; path.push(over(e - (s * 2 - 1) * gap(e, l, RIM * .5 + .002), l, .004)); }
      g.of(K.milled, () => wire(g, path, (t) => RIM * .5 * mix(.55, 1, smooth(0, .12, t) * smooth(1, .9, t)), 8, { caps: false }));
    });
  }
  // pearls over the seam on its right side
  g.of(K.pearl, () => {
    const e = f0 + HALF, r = .0225; let at = L0 + .3;
    while (at < L1 - .2) { const w = wide(e, at) * HALF * 2; if (w > .1) { const p = over(e, at, .024), q = clamp((w - .1) / .1); g.with([1, 0, 0, 0, 1, 0, 0, 0, 1, ...p], () => ball(g, r * mix(.7, 1, q), 9, 6)); } const d = Math.hypot(...sub(skin(e, at + 1e-3), skin(e, at))) / 1e-3; at += (r * 2.12) / d; }
  });
}
/** the middle of a petal, and the direction in which it opens */
export const petalWay = (k: number): V3 => { const n = outward(k * 2 * HALF, .1); return unit([n[0], n[1] * .35, n[2]]); };

export function crown(g: Geo) {
  // a cup that holds the petals, a crown one could wind it with, and a ring for the chain
  g.with(place(0, CLEFT[1], 0), () => {
    g.of(K.gold, () => {
      lathe(g, [[0, -.05], [.075, -.05], [.12, .0], [.155, .062], [.16, .078], [.15, .09], [.118, .092], [.1, .1]], 40);
      lathe(g, [[.1, .1], [.082, .108], [.072, .13], [.072, .15], [.09, .162]], 32);
    });
    g.of(K.gold, () => { const p: [number, number][] = [], n = 28; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; for (const [t, r] of [[-.3, .098], [-.16, .112], [.16, .112], [.3, .098]]) p.push([r * Math.cos(a + (t * TAU) / n), r * Math.sin(a + (t * TAU) / n)]); } g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, .162, 0], () => knurl(g, p, .0, .085)); });
    g.of(K.gold, () => lathe(g, [[.09, .247], [.075, .262], [.04, .272], [.028, .29], [.026, .31]], 28));
    g.of(K.pearl, () => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.with(place(.162 * Math.cos(a), .056, .162 * Math.sin(a)), () => ball(g, .0175, 9, 6)); } });
  });
}
function knurl(g: Geo, p: [number, number][], z0: number, z1: number) {
  const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], d: V3 = unit([b[1] - a[1], a[0] - b[0], 0]); const q = [g.v([a[0], a[1], z0], d), g.v([b[0], b[1], z0], d), g.v([b[0], b[1], z1], d), g.v([a[0], a[1], z1], d)]; g.quad(q[0], q[1], q[2], q[3]); }
}
export const BAIL: V3 = [0, CLEFT[1] + .372, 0];
export function bail(g: Geo) { g.of(K.gold, () => wire(g, Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU; return [.062 * Math.cos(a), .068 * Math.sin(a), 0] as V3; }), .0145, 10, { closed: true })); }

export function tip(g: Geo) {
  g.with(place(0, TIP[1], 0), () => {
    g.of(K.gold, () => lathe(g, [[0, -.075], [.016, -.07], [.022, -.055], [.014, -.04], [.03, -.028], [.062, -.004], [.088, .034], [.094, .052], [.086, .06], [.07, .058]], 32));
    g.of(K.pearl, () => g.with(place(0, -.118, 0), () => ball(g, .046, 20, 14, { sy: 1.12 })));
  });
}

/** one link of the chain, standing in x and y */
export function link(g: Geo, w = .034, h = .062, r = .0115) {
  const p: V3[] = [], n = 9, s = h - w; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([w * Math.cos(a), s + w * Math.sin(a), 0]); } for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push([w * Math.cos(a), -s + w * Math.sin(a), 0]); }
  g.of(K.gold, () => wire(g, p, r, 8, { closed: true, up: [0, 0, 1] }));
}

/** the whole outside */
export function heart(b: Box, o: { fine?: number; links?: number } = {}) {
  for (let k = 0; k < PETALS; k++) b.part("petal", place(), (g) => petal(g, k, o.fine));
  b.part("crown", place(), crown); b.part("bail", place(...BAIL), bail); b.part("tip", place(), tip);
  const n = o.links ?? 22; for (let i = 0; i < n; i++) b.part("link", chainAt(i), (g) => link(g));
}
export const LINK = .1; export const chainAt = (i: number): M => turn([0, 1, 0], i % 2 ? 0 : Math.PI / 2, [0, BAIL[1] + .098 + i * LINK, 0]);
export { disc };
