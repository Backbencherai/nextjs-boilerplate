import { Matrix4, Vector3, type Texture } from "three";
import { domino, type Say } from "./faces";
import type { Ground } from "./ground";
import { face, Slab, srgb, type Paint } from "./slab";

/* Thirteen tiles, each almost twice as tall as the one before: that is all a small push needs to bring down a tower. They
   stand on a spiral that looks the same at every size, so the eye can stay where it is while the world grows by a factor of
   2,700 and slowly turns towards the sun. */
export const GROW = 1.93, FIRST = .026, WIDE = .52, THICK = .16, GAP = .55, COUNT = 13;
/** how much each tile is turned against the one before it */
export const TURN = (-7.5 * Math.PI) / 180;
const Zx = GROW * Math.cos(TURN) - 1, Zy = GROW * Math.sin(TURN);
/** how far a tile stands from the one point that never moves, in its own heights, and how much it looks past it */
export const REACH = (GAP + (THICK * (1 + GROW)) / 2) / Math.hypot(Zx, Zy), PAST = Math.atan2(Zy, Zx) - TURN / 2;
/** which way tile k falls, if the last one falls to `last`: 0 straight ahead, a quarter turn to the right */
export const way = (k: number, last: number) => last + (k - (COUNT - 1)) * TURN;
export const HIT = Math.asin(GAP), tall = (k: number) => FIRST * GROW ** k;
/** a tile that leans on the next one, which leans by q itself: with its edge on the other's back, or lying over its heel */
const T1 = THICK * GROW, D1 = GAP + T1;
export const leaning = (q: number) => { if (q <= 0) return HIT; const a = q + Math.asin(Math.max(-1, Math.min(1, D1 * Math.cos(q) - T1))), b = Math.atan2(GAP + T1 * (1 - Math.cos(q)), T1 * Math.sin(q)); return Math.min(a, b); };
/** all of them. far: how many have fallen, and how far the next one is on its way to the one after it; end: how far the last one has fallen, 0..1 */
export function falls(far: number, end = 0, push = 0): number[] {
  const o = new Array<number>(COUNT).fill(0), n = Math.min(COUNT - 1, Math.floor(far)), p = Math.max(0, far - n); o[n] = n === COUNT - 1 ? end * (Math.PI / 2) : HIT * (.34 * p + .66 * p * p); if (n === 0) o[0] = Math.max(o[0], push);
  for (let k = n - 1; k >= 0; k--) o[k] = leaning(o[k + 1]); return o;
}
export type Tile = Say & Paint & { ink: string };
export type Coat = { base: string; ink: string; dots?: string; gold?: number };
/** what was said, and in which colours */
export const COLOURS: Coat[] = [
  { base: "#FFF6E4", ink: "#C4122F" }, { base: "#FBD9D4", ink: "#B3123B" }, { base: "#F5A100", ink: "#7A1226" }, { base: "#E2401F", ink: "#FFF3DC" }, { base: "#23296B", ink: "#FBE3C0" }, { base: "#7A3FA0", ink: "#FFE9D2" }, { base: "#0C7C78", ink: "#FFF1D6" }, { base: "#12805A", ink: "#FFF1D6" }, { base: "#171C46", ink: "#F0C66A", gold: .8 }, { base: "#F08C1E", ink: "#6E1020" }, { base: "#EE7F9B", ink: "#7A1030" }, { base: "#E0296B", ink: "#FFF3E2" }, { base: "#D3173A", ink: "#F3C76A", gold: 1 },
];
/** a word in as few lines and as large letters as possible. A bar is a new line, wherever somebody has put one */
export function lined(text: string): string[] {
  if (text.includes("|")) return text.split("|"); const w = text.trim().split(/\s+/), n = w.length; let best = [text.trim()], size = 0;
  for (let m = 0; m < 1 << Math.min(7, n - 1); m++) { const rows: string[] = [w[0]]; for (let i = 1; i < n; i++) if (i <= 7 && (m >> (i - 1)) & 1) rows.push(w[i]); else rows[rows.length - 1] += ` ${w[i]}`; if (rows.length > 3) continue; const k = Math.min(.62, (.96 * (rows.length > 2 ? .80 : .66)) / (rows.length * .98), .84 / (.50 * Math.max(...rows.map((r) => [...r].length)))); if (k > size * 1.03) { size = k; best = rows; } } return best;
}
const X = new Vector3(1, 0, 0), M = new Matrix4(), N = new Matrix4();
export class Chain {
  readonly tiles: Slab[] = []; private arts: Texture[] = [];
  /** words: thirteen of them, a new line where there is a bar; fine: dots across the face */
  constructor(private words: string[], grain: Texture | null, private fine = 512, private colours = COLOURS) {
    words.slice(0, COUNT).forEach((_, k) => { const c = colours[k % colours.length], t = this.paint(k); this.arts.push(t); const s = new Slab(WIDE, 1, THICK, { base: c.base, gold: c.gold ?? 0, front: t, grain, round: .012 + .012 / (1 + k * .4) }); s.group.matrixAutoUpdate = false; s.u.uAge.value = k > 8 ? .5 : 0; this.tiles.push(s); });
  }
  private paint(k: number) { const c = this.colours[k % this.colours.length], px = Math.round(this.fine * (k > 6 ? 1.5 : 1)); return face(domino(px, Math.round(px / WIDE), { lines: lined(this.words[k]), ink: c.ink, dots: c.dots, n: k + 1, heart: k === COUNT - 1 })); }
  /** other words, other colours: only what has changed is painted anew */
  say(words: string[], colours = this.colours) { const old = this.words, was = this.colours; this.words = [...words]; this.colours = colours; this.tiles.forEach((t, k) => { if (old[k] === words[k] && was === colours) return; const a = this.paint(k), c = colours[k % colours.length]; this.arts[k].dispose(); this.arts[k] = a; t.u.uArt.value = a; t.u.uBase.value = srgb(c.base); t.u.uGold.value = c.gold ?? 0; }); }
  /** s: how many metres are one unit; last: where the last one falls to, in radians, 0 straight ahead; from: the point that never moves */
  set(a: number[], s: number, last: number, from: Vector3, ground?: Ground, up: (k: number) => number = () => 1) {
    let used = 0; const now = Math.log(s / FIRST) / Math.log(GROW); this.tiles.forEach((t, k) => {
      const h = tall(k) / s, axis = way(k, last), b = axis - PAST, x = from.x + Math.sin(b) * REACH * h, z = from.z - Math.cos(b) * REACH * h, r = up(k); t.visible = h > .012 && h < 60 && r > .001; if (!t.visible) return; M.makeRotationY(-axis).setPosition(x, from.y - (1 - r) * h * 1.02, z); M.multiply(N.makeScale(h, h, h)).multiply(N.makeTranslation(0, 0, -THICK / 2)).multiply(N.makeRotationAxis(X, -a[k])).multiply(N.makeTranslation(0, 0, THICK / 2)); t.group.matrix.copy(M); t.sync();
      if (ground && used < 4 && k > now - 1.6) { ground.u.uFeet.value[used].set(x, z, WIDE / 2 * h, THICK / 2 * h); ground.u.uFeet2.value[used].set(axis, r * Math.max(0, 1 - a[k] * 1.1)); used++; }
    }); if (ground) for (; used < 4; used++) ground.u.uFeet2.value[used].y = 0;
  }
  set visible(v: boolean) { for (const t of this.tiles) t.visible = v; }
  add(to: { add: (o: Slab["group"]) => unknown }) { for (const t of this.tiles) to.add(t.group); }
  free() { this.arts.forEach((t) => t.dispose()); for (const t of this.tiles) { t.group.removeFromParent(); t.drop(); } }
}
