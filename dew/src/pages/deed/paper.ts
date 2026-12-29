import { deed } from "../../content";
import { PAD, type Ink, type Sig, type Who } from "../../lib/ink";
import { strokes, writable } from "../../lib/pen";
import { cream, GREEN, HAND, head, heart, INK, leaf, lines, paper, ready, round, SHOW, TEXT, wrap, type G } from "../draw";
import { water } from "../water";

/* The paper about two drops, drawn large enough to be printed. One sheet is 1000 units wide. */
export const SHEET = { w: 1000, h: 1690 };
/** where the two drops meet, once both have signed */
const SEAL: [number, number] = [742, 1270], PEN = "#1c3f8f";
/** everything that is printed on it, w pixels wide */
export async function sheet(w: number, names: Record<Who, string>): Promise<HTMLCanvasElement> {
  await ready(); const u = w / SHEET.w, [c, g] = paper(w, SHEET.h * u), W = SHEET.w, H = SHEET.h, M = W / 2; g.scale(u, u); cream(g, W, H, 11, .95); leaf(g, M, 318, 1010, 0, GREEN, .15, .20);
  // a fine line all around, and a small drop where the corners would be
  g.strokeStyle = GREEN; g.globalAlpha = .55; g.lineWidth = 2; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 26); g.stroke(); g.globalAlpha = .28; g.beginPath(); g.roundRect(54, 54, W - 108, H - 108, 18); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = INK; let t = head(g, deed.title, 800, 104, 92); lines(g, t, M, 168); g.fillStyle = "#33493c"; t = head(g, deed.intro, 720, 150, 36, `500 #px ${TEXT}`, 1.36); lines(g, t, M, 300);
  g.fillStyle = GREEN; t = head(g, `${names.b} and ${names.a}`, 800, 150, 116, `italic 400 #px ${SHOW}`, 1.04); lines(g, t, M, 462);
  let y = 590; deed.terms.forEach((q, i) => { g.textAlign = "left"; g.fillStyle = GREEN; g.font = `italic 400 66px ${SHOW}`; g.fillText(`${i + 1}`, 128, y + 40); g.fillStyle = INK; g.font = `500 35px ${TEXT}`; const row = wrap(g, q, 650); row.forEach((l, k) => g.fillText(l, 200, y + (row.length > 1 ? 12 : 30) + k * 46)); y += Math.max(100, 46 * row.length + 32); });
  g.fillStyle = GREEN; g.font = `600 33px ${TEXT}`; const v = wrap(g, deed.valid, 380); v.forEach((l, i) => g.fillText(l, 128, SEAL[1] + 12 - ((v.length - 1) * 44) / 2 + i * 44)); g.textAlign = "center";
  for (const who of ["a", "b"] as const) { const [x, yy, ww] = place(who), low = yy + (ww / PAD) * .80; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, low); g.lineTo(x + ww, low); g.stroke(); g.fillStyle = INK; g.font = `600 32px ${TEXT}`; g.fillText(names[who], x + ww / 2, low + 46, ww); }
  water(g, [[104, 96, 17], [146, 78, 8], [W - 92, 130, 13], [W - 118, H - 96, 19], [W - 82, H - 132, 8], [92, H - 118, 12]]); return c;
}
/** where a name goes: left, top and width of the field */
export const place = (who: Who): [number, number, number] => [who === "a" ? 126 : 522, 1420, 352];
/** the name, written by the pen of the house */
export function byPen(name: string): Ink { const all = strokes([{ text: name, x: .5, y: 0, size: .30, max: .84, align: "center" }]); return all.map((s) => { let w = .0060; return s.flatMap(([x, y], i) => { const n = s[Math.min(s.length - 1, i + 1)], p = s[Math.max(0, i - 1)], d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, want = .0050 + .0062 * Math.max(0, -(n[1] - p[1]) / d); w += (want - w) * .4; return [x, .275 - y, w]; }); }); }
/** ink on paper. k: how much of it has been written already */
export function draw(g: G, ink: Ink, x: number, y: number, w: number, k = 1, colour = PEN) {
  let left = k * ink.reduce((a, s) => a + s.length / 3, 0); g.save(); g.strokeStyle = g.fillStyle = colour; g.lineCap = g.lineJoin = "round";
  for (const s of ink) { const n = s.length / 3; if (left <= 0) break; const m = Math.min(n, Math.ceil(left)); left -= n; if (n === 1) { g.beginPath(); g.arc(x + s[0] * w, y + s[1] * w, s[2] * w * .5, 0, 7); g.fill(); continue; } for (let i = 1; i < m; i++) { const a = (i - 1) * 3, b = i * 3; g.lineWidth = ((s[a + 2] + s[b + 2]) / 2) * w; g.beginPath(); g.moveTo(x + s[a] * w, y + s[a + 1] * w); g.lineTo(x + s[b] * w, y + s[b + 1] * w); g.stroke(); } } g.restore();
}
/** written in the pad when it is not drawn by a finger and the pen does not know these letters */
export function typed(g: G, name: string, x: number, y: number, w: number, k = 1) { g.save(); g.fillStyle = PEN; g.globalAlpha = k; g.textAlign = "center"; let s = w * .236; g.font = `400 ${s}px ${HAND}`; s = Math.min(s, (s * w * .9) / g.measureText(name).width); g.font = `400 ${s}px ${HAND}`; g.fillText(name, x + w / 2, y + (w / PAD) * .70); g.restore(); }
export function name(g: G, who: Who, sig: Sig, names: Record<Who, string>, k = 1) { const [x, y, w] = place(who); if (!sig.typed) draw(g, sig.ink, x, y, w, k); else if (writable(names[who])) draw(g, byPen(names[who]), x, y, w, k); else typed(g, names[who], x, y, w, k); }
/** each name brings a drop. k: how far they have come together (0 apart, 1 one drop with the day in it) */
export function seal(g: G, has: { a: number; b: number }, day: string, k = 0) {
  const [x, y] = SEAL, e = k * k * (3 - 2 * k), z = Math.max(0, Math.min(1, (e - .55) / .45)), R = 74, one = R * Math.cbrt(2) * 1.10, apart = 88 * (1 - Math.min(1, e * 1.35));
  if (has.a > 0 && has.b > 0 && k > .5) { g.save(); g.translate(x, y); g.globalAlpha = z; g.fillStyle = GREEN; g.textAlign = "center"; heart(g, 2, -10, 24); g.fill(); g.font = `600 15px ${TEXT}`; round(g, day, Math.PI, 46, true, .9); g.restore(); }
  const drop = (q: number, s: number): [number, number, number] => [x + s * (apart + 6 * (1 - q)), y - 40 * (1 - q) * (1 - q), R * (.55 + .45 * q)]; if (k >= .74) { const w = 1 + .05 * Math.sin((k - .74) * 42) * (1 - k) * 3; water(g, [[x, y, one * w]]); } else water(g, [...(has.b > 0 ? [drop(has.b, -1)] : []), ...(has.a > 0 ? [drop(has.a, 1)] : [])], has.a > 0 && has.b > 0 ? e * 1.6 : 0);
}
