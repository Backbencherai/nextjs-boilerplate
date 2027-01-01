import { Matrix4, type IUniform } from "three";
import { FEET, SHAPES, type Shape } from "./toys";
import { LAC as L, lac, type Lot, type Piece } from "./wood";
import type { Table } from "./world";

/* The whole world: ring after ring, every piece in its place, and nothing in the middle. Nobody notices that at first. */
type C3 = [number, number, number];
type Ring = { r: number; n: number; /** who stands there, one after the other */ who: { k: Shape; c: C3[]; /** looks: in, out, or along the ring */ look?: "in" | "out" | "on"; s?: number }[] };
export const MIDDLE = 15, RIM = 86;
/** from the inside out */
export const RINGS: Ring[] = [
  { r: 18.2, n: 16, who: [{ k: "petal", c: [[L.pink, L.cream, 0], [L.turmeric, L.orange, 0]], look: "in" }] },
  { r: 24.2, n: 24, who: [{ k: "lady", c: [[L.indigo, L.turmeric, L.black], [L.orange, L.teal, L.coffee], [L.plum, L.pink, L.black]], look: "in", s: .9 }, { k: "man", c: [[L.cream, L.orange, L.turmeric], [L.leaf, L.turmeric, L.orange], [L.teal, L.cream, L.pink]], look: "in", s: .9 }] },
  { r: 30.6, n: 24, who: [{ k: "lattu", c: [[L.turmeric, L.indigo, L.orange], [L.mint, L.plum, L.turmeric]] }, { k: "pot", c: [[L.orange, L.cream, L.coffee], [L.sky, L.turmeric, L.indigo]] }] },
  { r: 38.5, n: 20, who: [{ k: "house", c: [[L.cream, L.orange, L.indigo], [L.mint, L.plum, L.turmeric], [L.sky, L.turmeric, L.coffee]], look: "in" }, { k: "tall", c: [[L.pink, L.cream, L.teal], [L.turmeric, L.leaf, L.indigo]], look: "in" }] },
  { r: 46.5, n: 40, who: [{ k: "ball", c: [[L.leaf, L.leaf, 0], [L.mint, L.mint, 0]] }, { k: "cone", c: [[L.teal, L.turmeric, 0], [L.leaf, L.olive, 0]], s: .95 }] },
  { r: 54.5, n: 24, who: [{ k: "elephant", c: [[L.sky, L.orange, L.turmeric], [L.lilac, L.turmeric, L.pink], [L.cream, L.indigo, L.orange]], look: "on" }, { k: "peacock", c: [[L.indigo, L.teal, L.turmeric]], look: "in" }] },
  { r: 63, n: 24, who: [{ k: "chhatri", c: [[L.turmeric, L.orange, 0], [L.cream, L.pink, 0]], look: "in" }, { k: "auto", c: [[L.leaf, L.turmeric, L.cream], [L.black, L.turmeric, L.sky], [L.teal, L.orange, L.cream]], look: "on" }] },
  { r: 71.5, n: 48, who: [{ k: "wave", c: [[L.sky, 0, 0]], look: "in", s: .95 }, { k: "boat", c: [[L.orange, L.turmeric, L.cream], [L.indigo, L.pink, L.turmeric]], look: "in", s: .62 }] },
  { r: 79.5, n: 48, who: [{ k: "leaf", c: [[L.olive, L.lemon, 0], [L.teal, L.mint, 0]], look: "in" }, { k: "petal", c: [[L.indigo, L.sky, 0], [L.plum, L.pink, 0]], look: "in" }] },
];
/** round sheets of paper under it, from large to small */
type Paper = { /** the ring that stands on it */ ring: number; r: number; c: number; petals?: [number, number]; dots?: [number, number, number]; ink?: number };
export const PAPERS: Paper[] = [{ ring: 8, r: 87, c: L.turmeric, petals: [48, 3.2], dots: [48, .55, 2.0], ink: L.cream }, { ring: 8, r: 81.5, c: L.cream, petals: [48, 2.6] }, { ring: 7, r: 75.8, c: L.sky, petals: [24, 1.6], dots: [144, .26, 1.9], ink: L.cream }, { ring: 5, r: 67.4, c: L.lemon, petals: [72, .9], dots: [144, .24, 1.6], ink: L.orange }, { ring: 4, r: 50.6, c: L.pink, petals: [40, 1.5], dots: [80, .3, 2.3], ink: L.cream }, { ring: 3, r: 42.8, c: L.mint, petals: [60, .8], dots: [120, .22, 1.2], ink: L.leaf }, { ring: 2, r: 34.6, c: L.cream, petals: [24, 1.9], dots: [48, .3, 2.6], ink: L.orange }, { ring: 0, r: 27.6, c: L.orange, petals: [24, 1.4], dots: [72, .24, 2.0], ink: L.cream }, { ring: 0, r: 15.4, c: L.cream, petals: [16, 1.1], dots: [64, .18, 1.5], ink: L.orange }];

/** when: the time at which a piece lands, from where it stands (ring, angle from the avenue 0..1, luck) */
export function mandala(t: Table, clock: IUniform<number>, when: (ring: number, off: number, luck: number) => number, fine = .6, bob?: IUniform) {
  const lots: Lot[] = [], spin = RINGS.map(() => ({ value: new Matrix4() })); const kinds = new Map<string, Piece[]>();
  RINGS.forEach((g, ri) => { for (let i = 0; i < g.n; i++) { const w = g.who[i % g.who.length], turnNo = Math.floor(i / g.who.length), a = ((i + .5) / g.n) * Math.PI * 2 + Math.PI, x = Math.sin(a) * g.r, z = Math.cos(a) * g.r, off = Math.abs(((i + .5) / g.n) * 2 > 1 ? 2 - ((i + .5) / g.n) * 2 : ((i + .5) / g.n) * 2), luck = ((i * 7919 + ri * 104729) % 97) / 97; const look = w.look === "in" ? a + Math.PI : w.look === "on" ? a : a; const far = 1.5 + luck * .6; /* what one passes closely is carved more finely */ const key = `${w.k}:${off < .15 ? 1.15 : fine}:${ri}`; (kinds.get(key) ?? kinds.set(key, []).get(key)!).push({ x, z, turn: look, s: w.s ?? 1, c: w.c[turnNo % w.c.length], at: when(ri, off, luck), from: [x * far, z * far], hop: 7 + luck * 8 }); } });
  for (const [key, l] of kinds) { const [k, f, r] = key.split(":") as [Shape, string, string]; lots.push(t.lot(SHAPES[k](Number(f)), l, FEET[k], { clock, bob, all: spin[Number(r)] })); }
  return { lots, /** how far every ring has turned */ spin, show(on: boolean) { for (const l of lots) for (const m of [l.mesh, l.cast, l.feet]) m.visible = on; }, /** grown: how far every sheet has unfolded, from its own start */ papers(on: boolean, grown: (i: number) => number = () => 1) { PAPERS.forEach((p, i) => { const g = grown(i), inner = PAPERS[i + 1]?.r ?? 0, r = inner * .9 + (p.r - inner * .9) * g; t.floor.sheet(i, on && g > 0 ? { x: 0, z: 0, w: Math.max(.1, r), round: true, color: paper(p.c), up: .06, petals: p.petals, dots: p.dots, ink: paper(p.ink ?? p.c) } : null); }); } };
}
/** the colour of a sheet of paper that was dyed with the same lac: softer and lighter */
export const paper = (n: number) => { const c = lac(n).clone(), y = .3 * c.x + .6 * c.y + .1 * c.z; c.multiplyScalar(.86).addScalar(.10 * (1 - y)); return c; };
