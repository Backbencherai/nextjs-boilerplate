import { arc, ball, circle, K, place, plate, round, TAU, wire, type Geo, type V2, type V3 } from "./kit";
import type { Box } from "./parts";

/* Six medallions of gold and enamel, for the buttons at home: a heartbeat, a word, a letter, a pen, a camera and a present. */
export const CHARMS = ["beat", "words", "letters", "sign", "booth", "yours"] as const;
/** the colour of the glass on each of them */
export const TINTS: [number, number, number][] = [[.70, .010, .026], [.020, .085, .62], [.012, .30, .135], [.30, .030, .52], [.78, .20, .012], [.80, .055, .235]];
const Z = .085, w = (g: Geo, p: V2[], r = .058, closed = false, z = Z) => g.of(K.gold, () => wire(g, p.map(([x, y]) => [x, y, z] as V3), r, 14, { closed, up: [0, 0, 1], caps: !closed }));
/** straight pieces with a small ball at every corner */
const line = (g: Geo, p: V2[], r = .056, z = Z) => g.of(K.gold, () => { for (let i = 0; i < p.length; i++) { g.with(place(p[i][0], p[i][1], z), () => ball(g, r, 16, 12)); if (i) wire(g, [[p[i - 1][0], p[i - 1][1], z], [p[i][0], p[i][1], z]], r, 14, { up: [0, 0, 1] }); } });
const box = (a: number, b: number, c: number, d: number, r = .08): V2[] => round([[a, b], [c, b], [c, d], [a, d]], r, .5, 7);
const heart = (s: number, y = 0): V2[] => Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * TAU; return [s * .0588 * 16 * Math.sin(t) ** 3, y + s * .0588 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
/** a soft line through these points */
const soft = (p: V2[], n = 8): V2[] => { const o: V2[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p[p.length - 1]); return o; };
const DRAW: ((g: Geo) => void)[] = [
  (g) => line(g, [[-.66, -.03], [-.40, -.03], [-.31, .10], [-.22, -.03], [-.14, -.03], [-.075, -.16], [.025, .52], [.135, -.43], [.21, -.03], [.31, -.03], [.40, .13], [.49, -.03], [.66, -.03]], .056),
  (g) => { line(g, [[-.30, -.23], ...arc(.13, Math.PI * 1.5, Math.PI, 8).map(([x, y]) => [x - .40, y - .10] as V2), ...arc(.13, Math.PI, Math.PI * .5, 8).map(([x, y]) => [x - .40, y + .30] as V2), ...arc(.13, Math.PI * .5, 0, 8).map(([x, y]) => [x + .40, y + .30] as V2), ...arc(.13, 0, -Math.PI * .5, 8).map(([x, y]) => [x + .40, y - .10] as V2), [-.02, -.23], [-.32, -.50], [-.30, -.23]], .054); g.of(K.gold, () => plate(g, heart(.215, .115), [], .03, .125, .03)); },
  (g) => { w(g, box(-.54, -.37, .54, .37, .07), .054, true); line(g, [[-.50, .32], [0, -.07], [.50, .32]], .048); g.with(place(0, -.07, .13), () => g.of(K.ruby, () => ball(g, .115, 24, 16))); },
  (g) => { w(g, soft([[-.02, .56], [-.20, .22], [-.27, -.02], [-.20, -.16], [0, -.56], [.20, -.16], [.27, -.02], [.20, .22], [.02, .56]]), .050); w(g, [[0, -.44], [0, .02]], .026); w(g, circle(.075, 24, 0, .10), .032, true); line(g, [[-.17, .56], [.17, .56]], .056); },
  (g) => { w(g, [...box(-.56, -.38, .56, .27, .11)], .054, true); line(g, [[-.25, .28], [-.16, .43], [.16, .43], [.25, .28]], .048); w(g, circle(.205, 40, 0, -.05), .046, true); g.with(place(0, -.05, .06), () => g.of(K.blue, () => ball(g, .135, 24, 16))); g.with(place(.40, .13, .10), () => g.of(K.pearl, () => ball(g, .05, 14, 9))); },
  (g) => { w(g, box(-.43, -.50, .43, .05, .05), .054, true); w(g, box(-.52, .05, .52, .24, .04), .050, true); w(g, [[0, -.46], [0, .22]], .046); for (const s of [-1, 1]) w(g, soft([[0, .26], [s * .13, .46], [s * .32, .50], [s * .34, .34], [s * .16, .27], [0, .26]]), .044); g.with(place(0, .27, .12), () => g.of(K.ruby, () => ball(g, .075, 18, 12))); },
];
export function charm(b: Box, i: number) {
  b.part("charm", place(), (g) => {
    plate(g, circle(.90, 96), [], -.05, .022, .01, { face: K.enamel, edge: K.gold, uv: (x, y) => [x * .30, y * .30] }); g.of(K.gold, () => { wire(g, circle(.925, 120).map(([x, y]) => [x, y, .02] as V3), .074, 18, { closed: true, up: [0, 0, 1] }); });
    g.of(K.milled, () => wire(g, circle(.838, 160).map(([x, y]) => [x, y, .030] as V3), .020, 10, { closed: true, up: [0, 0, 1] })); DRAW[i](g);
  });
}
