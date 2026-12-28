import { deed } from "../../content";
import { PAD, type Ink, type Sig, type Who } from "../../lib/ink";
import { strokes, writable } from "../../lib/pen";
import { glaze, HAND, pin, pips, ready, rose, round, scene, SHOW, TEXT, weave, wrap, type G } from "../draw";

/* The paper about falling, drawn large enough to be printed. One sheet is 1000 units wide. */
export const SHEET = { w: 1000, h: 1840 };
/** the place that is left free for the stamp */
const SEAL: [number, number] = [716, 1452];
const INK = "#2a1420", RED = "#b80f2e", TEAL = "#0c7c78";
/** everything that is printed on it, w pixels wide */
export async function sheet(w: number, names: Record<Who, string>, colours?: [string, string]): Promise<HTMLCanvasElement> {
  await ready(); const c = document.createElement("canvas"), u = w / SHEET.w; c.width = w; c.height = Math.round(SHEET.h * u); const g = c.getContext("2d")!; g.scale(u, u); g.imageSmoothingQuality = "high"; const W = SHEET.w, H = SHEET.h, M = W / 2;
  const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fffbf0"); f.addColorStop(1, "#f8efda"); g.fillStyle = f; g.fillRect(0, 0, W, H); rose(g, M, 1090, 430, 30, 13, .24, "#d9a441", .20); rose(g, M, 1090, 250, 18, 9, .30, TEAL, .13); weave(g, 0, 0, W, H, 11.6, ["red", "yellow", "green", "ivory"]);
  // a window with the desert in it, and a tile on either side
  g.fillStyle = "#c79a3b"; g.beginPath(); g.roundRect(304, 122, 392, 330, 15); g.fill(); g.save(); g.beginPath(); g.roundRect(310, 128, 380, 318, 11); g.clip(); scene(g, 310, 128, 380, 318, { a: names.a, b: names.b, c: colours }); g.restore();
  g.textAlign = "center"; g.textBaseline = "alphabetic"; for (const [x, a, q, col] of [[206, "No.", "22,000", TEAL], [794, "Value", "all of it", RED]] as const) { g.save(); g.shadowColor = "rgba(42,20,32,.42)"; g.shadowBlur = 16 * u; g.shadowOffsetY = 8 * u; glaze(g, x - 74, 146, 148, 282, 16, col); g.restore(); glaze(g, x - 74, 146, 148, 282, 16, col); g.fillStyle = "#fff4dc"; g.font = `600 31px ${TEXT}`; g.fillText(a, x, 230); pin(g, x, 287, 124, true, 1.8, "rgba(20,0,10,.45)"); g.font = `400 ${q.length > 6 ? 33 : 37}px ${SHOW}`; g.fillStyle = "#fff4dc"; g.fillText(q, x, 370); }
  g.fillStyle = RED; g.font = `400 112px ${SHOW}`; g.fillText("\u090f\u0915 \u0939\u0940", M, 566); g.fillStyle = INK; g.font = `400 53px ${SHOW}`; g.fillText(deed.title, M, 634, 780);
  let y = 696; g.font = `500 38px ${TEXT}`; for (const l of wrap(g, deed.intro, 752)) { g.fillText(l, M, y); y += 51; }
  let z = 82; g.font = `400 ${z}px ${SHOW}`; const two = `${names.b} and ${names.a}`; z = Math.min(z, (z * 716) / g.measureText(two).width); g.font = `400 ${z}px ${SHOW}`; g.fillStyle = RED; y += 40; g.fillText(two, M, y); y += 58;
  deed.terms.forEach((t, i) => { glaze(g, 118, y - 1, 60, 60, 11, [TEAL, "#e98f00", "#e8336d", "#23296b"][i % 4]); pips(g, i + 1, 118, y - 1, 60); g.fillStyle = INK; g.textAlign = "left"; g.font = `500 38px ${TEXT}`; const row = wrap(g, t, 668); let yy = y + 42 - (row.length > 1 ? 11 : 0); for (const l of row) { g.fillText(l, 206, yy); yy += 47; } y += row.length > 1 ? 104 : 82; });
  g.fillStyle = TEAL; g.textAlign = "left"; g.font = `600 36px ${TEXT}`; const v = wrap(g, deed.valid, 390); y = SEAL[1] + 12 - ((v.length - 1) * 47) / 2; for (const l of v) { g.fillText(l, 122, y); y += 47; } g.textAlign = "center";
  for (const who of ["a", "b"] as const) { const [x, yy, ww] = place(who); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, yy + (ww / PAD) * .80); g.lineTo(x + ww, yy + (ww / PAD) * .80); g.stroke(); g.fillStyle = INK; g.font = `600 35px ${TEXT}`; g.fillText(names[who], x + ww / 2, yy + (ww / PAD) * .80 + 46, ww); } return c;
}
/** where a name goes: left, top and width of the field */
export const place = (who: Who): [number, number, number] => [who === "a" ? 122 : 522, 1560, 356];
/** the name, written by the pen of the house */
export function byPen(name: string): Ink { const all = strokes([{ text: name, x: .5, y: 0, size: .30, max: .84, align: "center" }]); return all.map((s) => { let w = .0060; return s.flatMap(([x, y], i) => { const n = s[Math.min(s.length - 1, i + 1)], p = s[Math.max(0, i - 1)], d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, want = .0050 + .0062 * Math.max(0, -(n[1] - p[1]) / d); w += (want - w) * .4; return [x, .275 - y, w]; }); }); }
/** ink on paper. k: how much of it has been written already */
export function draw(g: G, ink: Ink, x: number, y: number, w: number, k = 1, colour = "#1b2f9c") {
  let left = k; const all = ink.reduce((a, s) => a + s.length / 3, 0); left = k * all; g.save(); g.strokeStyle = g.fillStyle = colour; g.lineCap = g.lineJoin = "round";
  for (const s of ink) { const n = s.length / 3; if (left <= 0) break; const m = Math.min(n, Math.ceil(left)); left -= n; if (n === 1) { g.beginPath(); g.arc(x + s[0] * w, y + s[1] * w, s[2] * w * .5, 0, 7); g.fill(); continue; } for (let i = 1; i < m; i++) { const a = (i - 1) * 3, b = i * 3; g.lineWidth = ((s[a + 2] + s[b + 2]) / 2) * w; g.beginPath(); g.moveTo(x + s[a] * w, y + s[a + 1] * w); g.lineTo(x + s[b] * w, y + s[b + 1] * w); g.stroke(); } } g.restore();
}
export function name(g: G, who: Who, sig: Sig, names: Record<Who, string>, k = 1) {
  const [x, y, w] = place(who); if (!sig.typed) return draw(g, sig.ink, x, y, w, k); if (writable(names[who])) return draw(g, byPen(names[who]), x, y, w, k);
  g.save(); g.fillStyle = "#1b2f9c"; g.globalAlpha = k; g.textAlign = "center"; let s = 84; g.font = `400 ${s}px ${HAND}`; s = Math.min(s, (s * w * .9) / g.measureText(names[who]).width); g.font = `400 ${s}px ${HAND}`; g.fillText(names[who], x + w / 2, y + (w / PAD) * .70); g.restore();
}
/** the rubber stamp. k: 0 in the air, 1 on the paper */
export function seal(g: G, day: string, k = 1) {
  const [x, y] = SEAL, r = 121, z = 1 + (1 - k) * .9; g.save(); g.translate(x, y); g.rotate(-.21); g.scale(z, z); g.globalAlpha = .82 * Math.min(1, k * 1.6); g.globalCompositeOperation = "multiply"; g.strokeStyle = g.fillStyle = "#c4122f"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r - 12, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r - 45, 0, 7); g.stroke(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 25px ${TEXT}`;
  round(g, "TWO TILES \u00b7 ONE HI", 0, r - 28); round(g, "STILL HOLDING", Math.PI, r - 28, true);
  g.rotate(.04); g.fillStyle = "#fbf3e1"; g.globalCompositeOperation = "source-over"; g.fillRect(-r - 26, -35, 2 * r + 52, 70); g.globalCompositeOperation = "multiply"; g.fillStyle = "#c4122f"; g.lineWidth = 5; g.strokeRect(-r - 26, -35, 2 * r + 52, 70); g.font = `400 46px ${SHOW}`; g.fillText("Caught", 0, -7); g.font = `700 18px ${TEXT}`; g.fillText(day, 0, 23); g.restore();
}
