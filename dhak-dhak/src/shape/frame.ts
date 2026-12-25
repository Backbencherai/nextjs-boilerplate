import { ball, K, place, plate, round, wire, type Geo, type V2, type V3 } from "./kit";
import type { Box } from "./parts";

/* A golden frame for the last picture. Its middle is 0, the picture is as large as this: */
export type Size = { w: number; h: number };
export const PIC: Size = { w: 1.5, h: 1.5 / (720 / 1022) };
/** the other one, for photos that lie on their side */
export const LONG: Size = { w: 1.92, h: 1.92 / 1.6625 };
const rect = (w: number, h: number, r: number): V2[] => round([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, .5, 8);
const line = (g: Geo, PIC: Size, grow: number, z: number, q: number, k: number, r = .04) => g.of(k, () => wire(g, rect(PIC.w + grow * 2, PIC.h + grow * 2, r + grow).map(([x, y]) => [x, y, z] as V3), q, 9, { closed: true, up: [0, 0, 1] }));
export function frame(b: Box, PIC: Size) {
  b.part("frame", place(), (g) => {
    plate(g, rect(PIC.w + .19, PIC.h + .19, .11), [rect(PIC.w - .012, PIC.h - .012, .035)], -.05, .012, .012, { face: K.enamel, edge: K.gold, uv: (x, y) => [x * .30, y * .30] });
    line(g, PIC, .004, .016, .0115, K.gold); line(g, PIC, .022, .013, .0062, K.milled); line(g, PIC, .092, .010, .013, K.gold, .05); line(g, PIC, .074, .012, .006, K.milled, .05);
    // pearls all the way around, a ruby at every corner and in the middle of every side
    const path = rect(PIC.w + .096, PIC.h + .096, .085), long: number[] = [0]; for (let i = 0; i < path.length; i++) { const a = path[i], c = path[(i + 1) % path.length]; long.push(long[i] + Math.hypot(c[0] - a[0], c[1] - a[1])); }
    const L = long[path.length], n = Math.round(L * 17.8); for (let k = 0; k < n; k++) { const s = ((k + .5) / n) * L; let i = 0; while (long[i + 1] < s) i++; const a = path[i], c = path[(i + 1) % path.length], t = (s - long[i]) / (long[i + 1] - long[i]); g.with(place(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, .014), () => g.of(K.pearl, () => ball(g, .0142, 10, 7))); }
    // the ring it hangs from
    g.with(place(0, PIC.h / 2 + .135, -.012), () => { g.of(K.gold, () => wire(g, Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return [.052 * Math.cos(a), .058 * Math.sin(a), 0] as V3; }), .012, 9, { closed: true, up: [0, 0, 1] })); g.with(place(0, -.075, .03), () => g.of(K.ruby, () => ball(g, .030, 18, 12))); });
  });
}
/** a plate of gold that fits into the frame instead of a photo */
export const leaf = (b: Box) => { b.part("leaf", place(), (g) => plate(g, rect(PIC.w - .002, PIC.h - .002, .03), [], -.03, .004, .006, { face: K.leaf, edge: K.gold, uv: (x, y) => [x / PIC.w + .5, y / PIC.h + .5] })); };
