import { ball, circle, disc, facing, go, K, lathe, place, plate, round, sheet, smooth, TAU, turn, wire, type Geo, type M, type V2, type V3 } from "./kit";
import { jewel, screw, wheel } from "./clock";
import type { Box } from "./parts";

/* The fourth machine: a writing desk with two arms of brass that hold one pen. It has been writing the same word for months. */
const T = .98, ST = Math.sin(T), CT = Math.cos(T);
/** the board: x to the right, y up along the slope, z towards her. y = 0 is the table */
export const BOARD: M = [1, 0, 0, 0, ST, -CT, 0, CT, ST, 0, .640, .08], PAPER = { w: .92, h: 1.24 }, ARM = { l: .72, a: [-.15, .715] as V2, b: [.15, .715] as V2, z: .075 };
const slab = (w: number, h: number, r: number): V2[] => round([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, .5, 6), flat: M = [1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0];
const side = (x: number, back = false): M => (back ? [0, 0, 1, 0, 1, 0, -1, 0, 0, x, 0, 0] : [0, 0, -1, 0, 1, 0, 1, 0, 0, x, 0, 0]);
function candle(g: Geo, h: number, r = .052) {
  g.of(K.gold, () => lathe(g, [[0, 0], [.095, 0], [.105, .008], [.100, .018], [.070, .022], [.062, .032], [r + .012, .036], [r + .012, .060], [r + .004, .066], [r - .002, .062]], 40)); g.of(K.milled, () => lathe(g, [[.096, .004], [.108, .006], [.108, .013], [.096, .016]], 48));
  g.of(K.wax, () => { lathe(g, [[r, .05], [r * 1.01, h * .5], [r, h - .012], [r * .93, h], [r * .74, h - .006], [r * .45, h - .016], [0, h - .018]], 32); for (const [a, l, q] of [[.4, .12, .008], [1.9, .07, .007], [3.3, .16, .009], [5.0, .09, .007]]) g.with(place(Math.cos(a) * r, h - .01 - l, Math.sin(a) * r), () => { g.with(place(0, l * .5, 0), () => ball(g, q, 8, 6, { sy: l / q / 2 })); ball(g, q * 1.35, 9, 7); }); });
  g.of(K.dark, () => wire(g, [[0, h - .02, 0], [.001, h + .004, 0], [.006, h + .022, 0]], .0028, 6));
}
export function desk(b: Box) {
  b.part("desk", place(), (g) => {
    // two cheeks, a shelf, a foot
    const c: V2[] = [[-.47, 0], [.37, 0], [.40, .05], [.36, .10], [-.30, 1.205], [-.62, 1.205], [-.62, 1.13], [-.52, 1.06], [-.44, .55], [-.43, .10]].map(([z, y]) => [z + .06, y] as V2);
    for (const s of [-1, 1]) g.with(side(s * .515, s < 0), () => { plate(g, round(c, .05, .3, 5), [round([[-.26, .16], [.12, .16], [-.20, .72], [-.30, .72]], .05, .3, 5)], 0, .038, .010, { face: K.wood, edge: K.wood }); g.of(K.gold, () => wire(g, round(c, .05, .3, 5).map(([z, y]) => [z * .985, y * .985 + .008, .039] as V3), .0048, 7, { closed: true, up: [0, 0, 1] })); });
    g.with(place(0, 0, 0), () => { g.with(flat, () => g.with(place(0, .40, 0), () => plate(g, slab(1.20, .34, .05), [], 1.205, 1.245, .010, { face: K.wood, edge: K.wood }))); g.of(K.milled, () => wire(g, slab(1.185, .325, .045).map(([x, z]) => [x, 1.247, -z - .40] as V3), .0065, 8, { closed: true, up: [0, 1, 0] })); });
    g.with(flat, () => plate(g, slab(1.02, .60, .04), [], 0, .04, .008, { face: K.wood, edge: K.gold }));
    // the sloping board, leather in a golden line
    g.with(BOARD, () => { plate(g, slab(1.06, 1.44, .03), [], -.060, -.012, .010, { face: K.wood, edge: K.wood }); plate(g, slab(1.0, 1.38, .02), [], -.014, -.006, .003, { face: K.hide, edge: K.gold }); g.of(K.milled, () => wire(g, slab(1.012, 1.392, .022).map(([x, y]) => [x, y, -.008] as V3), .0052, 8, { closed: true, up: [0, 0, 1] })); for (const x of [-1, 1]) for (const y of [-1, 1]) g.with(place(x * .513, y * .703, -.012), () => screw(g, .013, .008, K.gold, x)); g.of(K.gold, () => g.with(place(0, -.655, -.004), () => plate(g, slab(.80, .028, .010), [], 0, .022, .005))); });
  });
  // the paper
  b.part("paper", BOARD, (g) => g.of(K.paper, () => sheet(g, 16, 22, (u, v) => { const x = (u - .5) * PAPER.w, y = (v - .5) * PAPER.h, c = Math.max(0, Math.abs(u - .5) * 2 - .72) * Math.max(0, Math.abs(v - .5) * 2 - .78); return [x, y - .01, .001 + c * (u > .5 && v < .5 ? .9 : .35)]; })));
  // the shelf: two candles, and ruby ink in glass
  b.part("candle", place(-.42, 1.245, -.40), (g) => candle(g, .30)); b.part("candle", place(.44, 1.245, -.42), (g) => candle(g, .20, .056));
  b.part("well", place(.235, 1.245, -.37), (g) => { g.of(K.gold, () => lathe(g, [[0, 0], [.074, 0], [.080, .008], [.074, .016], [.06, .018]], 40)); g.of(K.ruby, () => lathe(g, [[.060, .016], [.070, .030], [.072, .055], [.062, .078], [.034, .092], [.030, .100]], 40)); g.of(K.gold, () => lathe(g, [[.030, .096], [.040, .098], [.044, .106], [.040, .114], [.028, .116], [.020, .110]], 32)); });
  // where the arms turn: a plate with two wheels that hold on to each other
  b.part("seat", BOARD, (g) => { plate(g, round([[-.27, .655], [.27, .655], [.29, .70], [.24, .775], [-.24, .775], [-.29, .70]], .035, .3, 6), [], -.010, .022, .006, { face: K.stripes, edge: K.gold }); for (const x of [-.235, .235]) g.with(place(x, .708, .022), () => screw(g, .016, .010, K.blue, x * 8)); for (const x of [-.17, 0, .17]) g.with([0, 1, 0, -1, 0, 0, 0, 0, 1, x + .045, .79, .012], () => g.of(K.gold, () => lathe(g, [[0, 0], [.013, 0], [.015, .003], [.015, .087], [.013, .09], [0, .09]], 20))); });
  for (const [p, q] of [[ARM.a, 0], [ARM.b, 1]] as [V2, number][]) b.part("cog", place(p[0], p[1], .026), (g) => { wheel(g, { n: 36, m: .3 / 36, h: .014, arms: 5, w: .014, rim: .016, hub: .034 }); }, { phase: q });
  const bar = (g: Geo, z: number, w: number) => { const l = ARM.l, p: V2[] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI; p.push([.026 * Math.cos(a), .026 * Math.sin(a)]); } for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([.03 + t * (l - .06), -w * (1 + .5 * Math.sin(t * Math.PI))]); } for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI; p.push([l + .023 * Math.cos(a), .023 * Math.sin(a)]); } for (let i = 8; i >= 0; i--) { const t = i / 8; p.push([.03 + t * (l - .06), w * (1 + .5 * Math.sin(t * Math.PI))]); } const holes = [.14, .28, .42, .56].map((x) => circle(w * .62, 18, x, 0)); plate(g, p, holes, z, z + .009, .0025, { face: K.turned, edge: K.gold }); };
  for (const q of [0, 1]) {
    b.part("upper", place(), (g) => { bar(g, 0, .0125); g.with(place(0, 0, .009), () => jewel(g, .023, .008)); }, { phase: q });
    b.part("fore", place(), (g) => { bar(g, .011, .0105); g.with(place(0, 0, .020), () => screw(g, .018, .010, K.blue, .5)); g.of(K.gold, () => disc(g, [[.024, -.006], [.024, .011]], 20)); }, { phase: q });
  }
  // the pen: its tip is at 0, it leans a little
  b.part("pen", place(), (g) => { const d: V3 = [.20, .22, .95]; g.with(facing(d), () => {
    g.of(K.gold, () => { g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0], () => { lathe(g, [[0, 0], [.0022, .001], [.0075, .030], [.0105, .046], [.0085, .066]], 18); lathe(g, [[.0125, .062], [.0145, .066], [.0145, .074], [.0125, .078]], 24); lathe(g, [[.0155, .128], [.0175, .132], [.0175, .140], [.0155, .144]], 24); lathe(g, [[.013, .352], [.015, .356], [.015, .368], [.008, .378], [0, .380]], 24); }); });
    g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0], () => { g.of(K.dark, () => lathe(g, [[.0125, .076], [.0150, .10], [.0155, .130]], 24)); g.of(K.ruby, () => lathe(g, [[.0155, .142], [.0180, .18], [.0175, .27], [.0135, .354]], 28)); });
  }); g.of(K.gold, () => { disc(g, [[.012, ARM.z + .004], [.027, ARM.z + .006], [.027, ARM.z + .036], [.016, ARM.z + .040]], 24); }); });
  b.part("photo", place(), photo); b.part("clip", place(), (g) => { const w = .017, p: V3[] = []; const arcs = (cx: number, cy: number, r: number, a0: number, a1: number) => { for (let i = 0; i <= 8; i++) { const a = a0 + ((a1 - a0) * i) / 8; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a), 0]); } }; p.push([-w, -.028, .003]); arcs(0, .03, w, Math.PI, 0); arcs(.003, -.045, w * .82, 0, -Math.PI); arcs(-.0005, .016, w * .62, Math.PI, 0); p.push([w * .62, -.02, .003]); g.of(K.gold, () => wire(g, p, .0026, 7)); });
}
export const PRINT = { w: .345, h: .465, m: .019, foot: .052 };
/** a photo on thick paper with a white border */
function photo(g: Geo) { const { w, h, m, foot } = PRINT; plate(g, slab(w, h, .006), [], 0, .004, .0012, { face: K.white, edge: K.white }); g.of(K.photo, () => { const x = w / 2 - m, y0 = -h / 2 + foot, y1 = h / 2 - m, z = .0046, n: V3 = [0, 0, 1], q = [g.v([-x, y0, z], n, 0, 0), g.v([x, y0, z], n, 1, 0), g.v([x, y1, z], n, 1, 1), g.v([-x, y1, z], n, 0, 1)]; g.quad(q[0], q[1], q[2], q[3]); }); }
/** both arms so that they meet at x and y (on the board): where the elbows are, and how everything is turned */
export function reach(x: number, y: number) {
  return ([[ARM.a, 1], [ARM.b, -1]] as [V2, number][]).map(([p, s]) => { const dx = x - p[0], dy = y - p[1], d = Math.min(Math.hypot(dx, dy), ARM.l * 2 - 1e-3), a = Math.atan2(dy, dx), k = Math.acos(d / 2 / ARM.l), u = a - s * k, e: V2 = [p[0] + ARM.l * Math.cos(u), p[1] + ARM.l * Math.sin(u)]; return { p, u, e, f: Math.atan2(y - e[1], x - e[0]) }; });
}
export { go, smooth, TAU, turn };
