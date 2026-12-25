import { HOLE } from "./clock";
import { iris } from "./iris";
import { ball, disc, K, place, sheet, TAU, wire, type Geo, type V3 } from "./kit";
import type { Box } from "./parts";

/* In the middle of the clockwork: a small picture under glass, and behind it the round door into the heart. */
export const LID = { a: .36, b: .255, z: .125 }, DOOR = .262;
const oval = (a: number, b: number, z: number, n = 72): V3[] => Array.from({ length: n }, (_, i) => [a * Math.cos((i / n) * TAU), b * Math.sin((i / n) * TAU), z]);
export function lid(g: Geo) {
  const { a, b } = LID;
  // the picture, a little rounder than flat, with the glass on it
  g.of(K.print, () => sheet(g, 40, 10, (u, v) => { const t = u * TAU, r = v * .985; return [a * r * Math.cos(t), b * r * Math.sin(t), .012 * (1 - r * r)]; }, { flip: true, uv: (u, v) => [v * .985 * Math.cos(u * TAU), v * .985 * Math.sin(u * TAU)] }));
  g.of(K.gold, () => { wire(g, oval(a + .004, b + .004, .004), .0125, 10, { closed: true, up: [0, 0, 1] }); wire(g, oval(a + .052, b + .052, -.004), .011, 10, { closed: true, up: [0, 0, 1] }); });
  g.of(K.milled, () => wire(g, oval(a + .021, b + .021, .010), .0075, 8, { closed: true, up: [0, 0, 1] }));
  // a row of small stones between two wires
  const n = 46; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, x = (a + .037) * Math.cos(t), y = (b + .037) * Math.sin(t); g.with(place(x, y, .004), () => g.of(K.pearl, () => ball(g, .0118, 9, 6))); }
  // its back
  g.of(K.gold, () => sheet(g, 40, 2, (u, v) => { const t = u * TAU; return [(a + .05) * v * Math.cos(t), (b + .05) * v * Math.sin(t), -.012]; }));
  for (const s of [-1, 1]) g.with(place(-(a + .062), s * .03, -.004), () => g.of(K.gold, () => g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0], () => disc(g, [[.011, -.02], [.013, -.018], [.013, .018], [.011, .02], [0, .02]], 12))));
}
export function locket(b: Box) {
  iris(b, DOOR, { ring: false }); b.part("collar", place(HOLE[0], HOLE[1], .03), (g) => { g.of(K.gold, () => disc(g, [[DOOR * .97, -.03], [DOOR * .97, .012], [DOOR * .985, .02], [DOOR * 1.05, .02], [DOOR * 1.08, .012], [DOOR * 1.08, -.03]], 80)); });
  b.part("lid", place(HOLE[0], HOLE[1], LID.z), lid);
}
