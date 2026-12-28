import { Vector3, type Texture } from "three";
import type { Ray } from "../story/finger";
import { LANGUAGES } from "../lib/languages";
import { light } from "../engine/light";
import type { Air } from "../story/air";
import type { Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { DYE } from "../world/cloth";
import { FONT } from "../world/faces";
import { face } from "../world/slab";
import { Tiles } from "../world/tiles";

/* A hundred and seventeen tiles as tall as a chair, one for every language. What it says is on the back of each: one can read
   it as soon as it lies. */
const K = .4 / 4.8, N = LANGUAGES.length; export const COLS = 13, STEP = .026 * 100 * K;
const pairs = (): [string, string][] => [[DYE.ivory, DYE.red], [DYE.red, DYE.ivory], [DYE.yellow, "#6E1020"], [DYE.green, "#FFF1D6"], [DYE.pink, "#FFF3E2"], [DYE.blue, "#F6CB72"], [DYE.rust, "#FFF3DC"], [DYE.leaf, "#FFF1D6"], [DYE.violet, "#FFE9D2"]];
/** the colour of the tile of a language, and of what is written on it */
export const dress = (i: number) => { const P = pairs(); return P[(i * 4 + Math.floor(i / 9)) % P.length]; };
/** all the words on one picture. It is only painted once */
let all: Texture | null = null; export const words = () => (all ??= paint());
function paint(list = LANGUAGES): Texture {
  const s = light ? 128 : 192, rows = Math.ceil(list.length / COLS), c = document.createElement("canvas"); c.width = COLS * s; c.height = rows * s; const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "alphabetic";
  list.forEach((l, i) => {
    const x = (i % COLS) * s, y = Math.floor(i / COLS) * s, [bg, ink] = dress(i); g.fillStyle = bg; g.fillRect(x, y, s, s); g.fillStyle = ink; const font = (px: number) => `${px}px ${FONT}, "Noto Serif", "Noto Sans", serif`, words = l.text.split(" ");
    // as few lines as possible, as large as possible
    let best = { px: 0, lines: [l.text] }; for (let n = 1; n <= Math.min(3, words.length); n++) { const want = l.text.length / n, lines: string[] = []; let cur = ""; for (const w of words) { if (cur && (cur + " " + w).length > want + 3 && lines.length < n - 1) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } lines.push(cur); g.font = font(100); const wide = Math.max(...lines.map((q) => g.measureText(q).width)); const px = Math.min((s * .84 * 100) / wide, (s * .66) / (lines.length * 1.0), s * .40); if (px > best.px * 1.04) best = { px, lines }; }
    g.font = font(best.px); const H = best.px * .98, t = y + s * .425 - (H * (best.lines.length - 1)) / 2; best.lines.forEach((q, k) => { const m = g.measureText(q), one = best.lines.length === 1 ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : best.px * .30; g.fillText(q, x + s / 2, t + k * H + one); }); g.globalAlpha = .55; g.fillRect(x + s * .10, y + s * .955, s * .80, s * .012); g.globalAlpha = 1;
  }); return face(c);
}
const BEND = .62, WAVE = 8.6;
/** where the road is after so many metres, and where it goes. It starts at (0, z0) and runs away from us in curves */
export class Path { private P: number[][] = []; constructor(readonly z0: number, readonly long: number, bend = BEND, wave = WAVE) { let x = 0, z = z0; for (let s = 0; s <= long + 6; s += .05) { const f = bend * Math.sin((s / wave) * Math.PI * 2) * smooth(0, 2, s); this.P.push([x, z, f]); x += Math.sin(f) * .05; z -= Math.cos(f) * .05; } } at(s: number) { const P = this.P; if (s <= 0) return [P[0][0], P[0][1] - s, 0]; const q = Math.min(P.length - 1.001, s / .05), i = Math.floor(q), k = q - i; return [0, 1, 2].map((j) => mix(P[i][j], P[i + 1][j], k)); } }
export class Road {
  readonly tiles: Tiles; readonly path: Path; /** how many lie */ n = 0; readonly end: Vector3; private eye = new Vector3(); private spot = new Vector3();
  constructor(readonly air: Air, z0: number) {
    this.path = new Path(z0, N * STEP); this.tiles = new Tiles(N, K, air.grain); const t = this.tiles; t.u.uPat.value = words(); t.u.uGrid.value.set(COLS, Math.ceil(N / COLS)); t.fill(N, (i) => { const [x, z, f] = this.path.at(i * STEP); return { x, z, a: f - Math.PI / 2, at: i, u: i % COLS, v: Math.floor(i / COLS) }; }); t.visible = false; air.scene.add(t.mesh); const e = this.path.at(N * STEP); this.end = new Vector3(e[0], 0, e[1]);
  }
  /** p: 0 before the first one is hit, 1 when all of them lie */
  at(p: number, l: Look, aspect: number) {
    const wide = clamp((aspect - .6) / 1.1), n = (this.n = mix(-2, N + 4, p)); this.tiles.u.uWave.value = n; const s = n * STEP, back = this.path.at(s - mix(1.32, 1.5, wide)), now = this.path.at(s + mix(.10, .35, wide)); this.eye.set(back[0] + mix(.10, -.5, wide), mix(1.06, .86, wide), back[1]); this.spot.set(now[0], .10, now[1]); l.shot.at.copy(this.eye); l.shot.to.copy(this.spot); l.shot.fov = mix(44, 38, wide); l.shot.near = .05; l.focus = this.eye.distanceTo(this.spot); l.soft = .16; l.blur = .02; l.mid.set(now[0], .1, now[1] - .4); l.reach = 2.6; l.wide = 2.6; l.deep = 20; l.sway = .12;
    // on a tall screen the eye stands beside the row while something is said: then the salt below is free for the words
    const side = (1 - smooth(1.08, 1.34, aspect)) * (1 - smooth(.44, .54, p) * (1 - smooth(.58, .69, p))); if (side > 0) { const f = this.path.at(s)[2], c = Math.cos(f), q = Math.sin(f), at = (r: number, b: number, y: number, v: Vector3) => v.set(now[0] + r * c + b * q, y, now[1] + r * q - b * c); at(1.02, -1.10, 1.20, this.eye); l.shot.at.lerp(this.eye, side); l.shot.fov = mix(l.shot.fov, 46, side); l.shot.shiftY = .15 * side; l.focus = l.shot.at.distanceTo(this.spot); }
  }
  /** which one is under the finger, or -1 */
  under(q: Ray): number { let best = -1, near = .19; for (const h of [.02, .1, .2, .3, .4]) { const t = (h - q.at.y) / q.d.y; if (!(t > 0)) continue; const x = q.at.x + q.d.x * t, z = q.at.z + q.d.z * t; for (let k = Math.max(0, Math.floor(this.n) - 12); k < Math.min(N, this.n + 22); k++) { const lies = k < this.n - 1, [px, pz, f] = this.path.at(k * STEP + (lies ? .24 : 0)); if (lies ? h > .1 : false) continue; const d = Math.hypot(x - px, z - pz) + (lies ? 0 : h * .02); void f; if (d < near) { near = d; best = k; } } } return best; }
  get count() { return N; }
}
