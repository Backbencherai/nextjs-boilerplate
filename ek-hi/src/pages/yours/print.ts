import { decode } from "../../engine/assets";
import { cloth, title, type Dyes, type Weave } from "../../world/cloth";
import { heart } from "../../world/faces";
import { mosaic, paper, ready, rose, round, scene, SHOW, wrap, type Two } from "../draw";
import { SHAPE } from "./site";

/* Pictures for somebody who has only brought words, or only small photos. */
const WEAVES: Weave[] = [{ c: ["ivory", "red", "yellow", "ivory"], kind: "heart" }, { c: ["blue", "yellow", "red", "ivory"], kind: "bird" }, { c: ["pink", "ivory", "blue", "ivory"], kind: "chevron" }, { c: ["green", "ivory", "yellow", "ivory"], kind: "flower" }, { c: ["yellow", "red", "green", "ivory"], kind: "diamond" }];
/** how many tiles are next to each other and below each other in a small field */
const W = 49, L = 71;
/** the lines of a few words that are written as large as possible */
function set(text: string): string[] { const [, g] = paper(8, 8); g.font = `400 100px ${SHOW}`; let best = [text], size = 0; for (let w = 150; w < 1600; w += 45) { const l = wrap(g, text, w), wide = Math.max(...l.map((q) => g.measureText(q).width)), k = Math.min(1 / wide, 1.02 / (l.length * 102)); if (l.length < 5 && k > size) { size = k; best = l; } } return best; }
/** a few words, woven into a cloth: this is what the tiles write when they lie. i: which of the five */
export async function worded(text: string, i: number, o: { dyes: Dyes; field: string }, big = 12) { await ready(); return title(W, L, cloth(W, L, WEAVES[i % WEAVES.length], o.dyes), big, set(text || " "), "", o.field); }
/** the two of them in front of the sun, each on their own tile */
export async function pair(o: Two, w = 700) { await ready(); const [c, g] = paper(w, w / SHAPE); scene(g, 0, 0, c.width, c.height, o); return c; }
/** something round for the middle of the lamps: a heart, and both names around it */
export async function medal(a: string, b: string, o: { field: string; gold: string }, w = 900) {
  await ready(); const [c, g] = paper(w, w / SHAPE), x = w / 2, y = c.height / 2, r = w / 2; g.fillStyle = o.field; g.fillRect(0, 0, w, c.height); rose(g, x, y, r * .97, 5, 18, .22, o.gold, .75, w * .004); rose(g, x, y, r * .60, 4, 12, .30, o.gold, .55, w * .003); g.fillStyle = "#fff6e2"; g.beginPath(); g.arc(x, y, r * .39, 0, 7); g.fill(); g.strokeStyle = o.gold; g.lineWidth = w * .008; g.stroke(); g.fillStyle = o.field; heart(g, x, y + r * .02, r * .27); g.fill();
  g.save(); g.translate(x, y); g.fillStyle = "#fff6e2"; const fit = (t: string) => { let s = w * .115; g.font = `400 ${s}px ${SHOW}`; const long = r * .50 * Math.PI * .86, m = g.measureText(t).width; if (m > long) s *= long / m; g.font = `400 ${s}px ${SHOW}`; return s; }; let s = fit(b); round(g, b, 0, r * .60 - s * .30, false, w * .002); s = fit(a); round(g, a, Math.PI, r * .60 + s * .36, true, w * .002); g.restore(); return c;
}
/** a small photo, large again. In small steps it stays smooth */
export async function smooth(b: Blob, w = 640): Promise<HTMLCanvasElement> {
  const im = await decode(b), W = Math.round(w), H = Math.round((w * im.height) / im.width); let src: CanvasImageSource = im, sw = im.width;
  while (sw * 1.6 < W) { const k = sw * 1.5, [c, g] = paper(k, (k * im.height) / im.width); g.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; }
  const [c, g] = paper(W, H); g.drawImage(src, 0, 0, W, H); if ("close" in im) im.close(); return c;
}
/** the same made of tiles, the way it looks in the rooms: that hides how small it was. nx: how many of them next to each other */
export function tiled(from: HTMLCanvasElement, w = 880, nx = 125, flat = .42) { const [c, g] = paper(w, (w * from.height) / from.width); mosaic(g, from, [0, 0, 1, 1], 0, 0, c.width, c.height, nx, Math.round((nx * from.height) / from.width), flat); return c; }
export const blobOf = (c: HTMLCanvasElement, q = .92) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
