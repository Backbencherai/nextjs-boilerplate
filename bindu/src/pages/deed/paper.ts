import { deed } from "../../content";
import type { Who } from "../two";
import { ball, border, C, canvas, head, HAND, INK, lines, paper, put, ready, SHOW, SOFT, TEXT, type G } from "../draw";
import { APART, cutOff, H, LEAN, shape, W, type Thumb } from "./thumb";

/* The paper itself: what the two of them agree on, and the place where two thumbs make one heart. All measures in thousandths
   of its width. */
export const SHEET = { w: 1000, h: 1620 }, HEART = { x: 500, y: 1066, k: 1.82 };
const INKS: [number, number, number] = [196, 20, 24];
/** everything that is printed */
export async function sheet(px: number, n: Record<Who, string>): Promise<HTMLCanvasElement> {
  await ready(); const [c, g] = canvas(px, (px * SHEET.h) / SHEET.w), u = px / SHEET.w; g.scale(u, u); await paper(g, 0, 0, SHEET.w, SHEET.h, C.cream, .9 / u); border(g, SHEET.w, SHEET.h, { m: 30, wide: 50 });
  g.fillStyle = INK; const t = head(g, deed.title, 780, 100, 84); put(g, t, 500, 158); g.fillStyle = SOFT; const q = head(g, deed.intro, 720, 100, 37, `600 #px ${TEXT}`, 1.3); put(g, q, 500, 158 + t.h / 2 + 20 + q.h / 2);
  // one small peg for every sentence
  let y = 158 + t.h / 2 + q.h + 74; const pegs = [C.turmeric, C.teal, C.indigo, C.pink]; g.textAlign = "left"; deed.terms.forEach((s, i) => { g.font = `550 38.5px ${TEXT}`; const l = lines(g, s, 706); ball(g, 140, y + 1, 17, pegs[i % pegs.length]); g.fillStyle = INK; l.forEach((z, k) => g.fillText(z, 184, y + 14 + k * 49)); y += l.length * 49 + 23; }); g.textAlign = "center";
  for (const w of ["a", "b"] as const) { const k = head(g, n[w], 260, 70, 60, `400 #px ${HAND}`); g.fillStyle = INK; put(g, k, w === "a" ? 224 : 776, 1296); }
  g.fillStyle = INK; const v = head(g, deed.valid, 780, 110, 39, `400 #px ${SHOW}`, 1.24); put(g, v, 500, 1482); return c;
}
/** a thumb, cut off where the other one's edge is */
export function inked(t: Thumb, right: boolean, k: number) { const [c, g] = canvas(W * k, H * k); g.putImageData(t.ink(k, INKS, (x, y) => cutOff(x, y, right)), 0, 0); return c; }
/** puts it where it belongs. beat: how large the heart is just now */
export function press(g: G, im: HTMLCanvasElement, right: boolean, beat = 1, alpha = 1) { const { x, y, k } = HEART, m = right ? 1 : -1; g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = alpha; g.translate(x, y + 30); g.scale(beat, beat); g.translate(m * APART * k, -30); g.rotate(m * LEAN); g.drawImage(im, (-W / 2) * k, (-H / 2) * k, W * k, H * k); g.restore(); }
/** nobody has pressed here yet: a field of small dots in the shape of a thumb */
export function free(g: G, right: boolean, other: boolean) { const { x, y, k } = HEART, m = right ? 1 : -1, c = Math.cos(-m * LEAN), s = Math.sin(-m * LEAN), d = 17; g.save(); g.fillStyle = "rgba(96,56,32,.34)"; for (let j = -18; j <= 18; j++) for (let i = -18; i <= 18; i++) { const X = (i + (j & 1) / 2) * d, Y = j * d * .87, a = (X - m * APART * k) / k, b = Y / k, tx = a * c - b * s + W / 2, ty = a * s + b * c + H / 2; if (shape(tx, ty) < .04 || cutOff(tx, ty, right) < .03) continue; if (other) { const a2 = (X + m * APART * k) / k, u = a2 * c + b * s + W / 2, v = -a2 * s + b * c + H / 2; if (shape(u, v) > -.05 && cutOff(u, v, !right) > 0) continue; } g.beginPath(); g.arc(x + X, y + Y, 2.9, 0, 7); g.fill(); } g.restore(); }
/** the day, below the tip of the heart */
export function dated(g: G, day: string, alpha = 1) { g.save(); g.globalAlpha = alpha; g.fillStyle = SOFT; g.textAlign = "center"; g.font = `600 35px ${TEXT}`; g.fillText(day, 500, 1404); g.restore(); }
