import { ROOMS, type RoomId } from "../app/rooms";
import { main } from "../content";
import { bitmap } from "../engine/assets";
import { crop, photos } from "../photos";
import { work } from "../world/kit";
import { PRINT, Thing, drawn } from "../world/things";
import { LAC as L } from "../world/wood";
import type { Table } from "../world/world";
import { PIECES, rr, wider } from "./pieces";

/* The board: a thick plate of birch, nine hollows in it, the names painted onto the wood, and at the bottom of every hollow
   a photo that one only sees when the piece is lifted. */
export type Shape = "tall" | "wide" | "low";
const GRID: Record<Shape, string[]> = { tall: ["PPL", "PPD", "CRO", "BSY"], wide: ["LPPD", "CPPR", "OBSY"], low: ["PPLDCR", "PPOBSY"] }, WHO: Record<string, RoomId> = { P: "photos", L: "letters", D: "deed", C: "booth", R: "prints", O: "carrom", B: "beads", S: "tune", Y: "yours" };
export const CW = 10, CH = 11.7, M = 1.8, /** the bottom of the hollows, and the top of the board */ LOW = .36, TOP = 1.3;
export const CUBE = 1.82, NX = 10, NY = 11;
/** how far a piece lies above the middle of its cell, and its name below */
const LIFT = 1.05, NAME = 4.5;
export type Spot = { id: RoomId; x: number; z: number; /** half its size */ w: number; h: number; /** where its name stands, and how wide that is */ nx: number; nz: number; nw: number };
export type Board = { shape: Shape; w: number; h: number; spots: Spot[]; wood: Thing; under: Thing; /** how bright the hidden photos are */ bright: { value: number[] }; free(): void };
export const PX = 32;

export function spots(shape: Shape): { w: number; h: number; spots: Spot[] } {
  const g = GRID[shape], rows = g.length, cols = g[0].length, at = (c: number, r: number) => [(c - (cols - 1) / 2) * CW, (r - (rows - 1) / 2) * CH]; const out: Spot[] = [];
  for (const { id } of ROOMS) { const k = Object.entries(WHO).find(([, v]) => v === id)![0], r = g.findIndex((l) => l.includes(k)), c = g[r].indexOf(k), big = id === "photos", [x, z] = at(c + (big ? .5 : 0), r + (big ? .5 : 0)); out.push({ id, x, z: z - LIFT, w: big ? (CUBE * NX) / 2 : 4.3, h: big ? (CUBE * NY) / 2 : 4.2, nx: x, nz: z + (big ? CH / 2 : 0) + NAME, nw: 0 }); }
  return { w: cols * CW + M * 2, h: rows * CH + M * 2 - .4, spots: out };
}
const ID = (k: RoomId) => { const want = main.under[k]; return photos.some((p) => p.id === want) ? want : photos[(ROOMS.findIndex((r) => r.id === k) * 3) % Math.max(1, photos.length)]?.id; };
export async function build(t: Table, shape: Shape): Promise<Board> {
  const q = spots(shape), { w: W, h: H } = q, list = q.spots, small = list.filter((s) => s.id !== "photos");
  // what lies at the bottom
  const S = 400, pics = await Promise.all(small.map(async (s) => { const id = ID(s.id); try { return id ? { id, im: await bitmap(`/photos/${id}.webp`, false) } : null; } catch { return null; } }));
  const atlas = drawn(S * 4, S * 2, (g) => { g.fillStyle = "#e6cfa4"; g.fillRect(0, 0, S * 4, S * 2); g.imageSmoothingQuality = "high"; pics.forEach((p, i) => { if (!p) return; const [x, y, w, h] = crop(p.id, 1); g.drawImage(p.im, x * p.im.width, y * p.im.height, w * p.im.width, h * p.im.height, (i % 4) * S, Math.floor(i / 4) * S, S, S); p.im.close(); }); });
  const base = work((w) => { w.box(W - .4, LOW, H - .4, .05, 3); small.forEach((s, i) => { const a = w.p.length / 3; w.page((u, v) => [s.x + (u - .5) * s.w * 2.06, LOW + .012, s.z - (v - .5) * s.w * 2.06], 1, 1); for (let k = a; k < w.p.length / 3; k++) { w.w[k * 3 + 1] = ((i % 4) + w.w[k * 3 + 1]) / 4; w.w[k * 3 + 2] = 1 - (Math.floor(i / 4) + 1 - w.w[k * 3 + 2]) / 2; } }); });
  const bright = { value: [1, 1, .94, 0] }, under = new Thing(base, t.shared, [L.wood], null, { frag: PRINT, more: { uPic: { value: atlas }, uSize: bright } });
  // the wood above it, with the names. The same brush writes all of them
  const paint = drawn(W * PX, H * PX, (g) => {
    g.scale(PX, PX); g.fillStyle = "#edd6a8"; g.fillRect(0, 0, W, H); const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    for (let i = 0; i < 1100; i++) { const y = rnd(-1, H + 1); g.globalAlpha = rnd(.02, .075); g.strokeStyle = Math.random() < .55 ? "#a06a33" : "#fff4d8"; g.lineWidth = rnd(.03, .15); g.beginPath(); g.moveTo(-1, y); g.bezierCurveTo(W * .3, y + rnd(-.8, .8), W * .7, y + rnd(-.8, .8), W + 1, y + rnd(-1, 1)); g.stroke(); } g.globalAlpha = 1; g.translate(W / 2, H / 2);
    // a border, printed with a wooden block
    const line = (d: number, lw: number, c: string) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); rr(W - d * 2, H - d * 2, 2.6 - d * .6, 8).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }; line(.62, .15, "#22408f"); line(1.32, .07, "#22408f"); g.fillStyle = "#d98a0c"; const a = W - 1.94, b = H - 1.94, n = Math.round((a + b - 4) / .84); for (let i = 0; i < n * 2; i++) { const p = ((i + .5) / (n * 2)) * 2 * (a + b); let x = 0, y = 0; if (p < a) { x = p - a / 2; y = -b / 2; } else if (p < a + b) { x = a / 2; y = p - a - b / 2; } else if (p < 2 * a + b) { x = a / 2 - (p - a - b); y = b / 2; } else { x = -a / 2; y = b / 2 - (p - 2 * a - b); } const cx = a / 2 - 1.5, cy = b / 2 - 1.5; if (Math.abs(x) > cx && Math.abs(y) > cy) { const dx = Math.abs(x) - cx, dy = Math.abs(y) - cy, l = Math.hypot(dx, dy) || 1; x = Math.sign(x) * (cx + (dx / l) * 1.5); y = Math.sign(y) * (cy + (dy / l) * 1.5); } g.beginPath(); g.arc(x, y, .15, 0, 7); g.fill(); }
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#3f2316"; for (const s of list) { const name = ROOMS.find((r) => r.id === s.id)!.name; let f = s.id === "photos" ? 2.1 : 1.72; g.font = `800 ${f}px Baloo`; const m = g.measureText(name).width; if (m > 9.2) { f *= 9.2 / m; g.font = `800 ${f}px Baloo`; } s.nw = g.measureText(name).width; g.fillText(name, s.nx, s.nz + f * .33); }
  });
  const shape_ = work((w) => w.move({ rx: -Math.PI / 2 }, (q2) => q2.move({ z: (LOW + TOP) / 2 }, (b) => b.saw(rr(W, H, 2.6, 10), TOP - LOW, .11, 9, 3, list.map((s) => { const l = s.id === "photos" ? rr(s.w * 2 + .34, s.h * 2 + .34, .28, 3) : wider(PIECES[s.id].line, .17); return l.map(([x, y]) => [x + s.x, y - s.z] as [number, number]); }), 3))));
  { const p = shape_.attributes.position.array as Float32Array, k = shape_.attributes.work.array as Float32Array; for (let i = 0; i < p.length / 3; i++) if (k[i * 3] === 9) { k[i * 3 + 1] = p[i * 3] / W + .5; k[i * 3 + 2] = .5 - p[i * 3 + 2] / H; } }
  const wood = new Thing(shape_, t.shared, [L.wood], [Math.min(W, H) * .5, 1.6], { frag: PRINT, more: { uPic: { value: paint }, uSize: { value: [1, 1, -1, 0] } } }); t.add(wood, under);
  return { shape, w: W, h: H, spots: list, wood, under, bright, free() { wood.free(); under.free(); paint.dispose(); atlas.dispose(); } };
}
