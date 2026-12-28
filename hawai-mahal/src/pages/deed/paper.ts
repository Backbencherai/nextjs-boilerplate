import { house } from "../../app/camera";
import { deed } from "../../content";
import { PAD, type Ink, type Sig, type Who } from "../../lib/ink";
import { strokes, writable } from "../../lib/pen";
import { arch, ready, rose, round, SHOW, TEXT, wrap, type G } from "../draw";

/* The house papers, drawn large enough to be printed. One sheet is 1000 units wide. */
export const SHEET = { w: 1000, h: 1800 };
/** the place that is left free for the stamp */
const SEAL: [number, number] = [700, 1378];
const BLUE = "#14306e", RED = "#b8123a", TEAL = "#157f86";
function waves(g: G, x: number, y: number, w: number, h: number, n: number, colour: string, a: number, long = 130) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = colour; g.globalAlpha = a; g.lineWidth = 1; for (let j = -2; j < n + 2; j++) { g.beginPath(); for (let i = 0; i <= w; i += 6) { const p = y + ((j + .5) / n) * h + Math.sin(((i + j * 9) / long) * Math.PI * 2) * 9 + Math.sin(((i - j * 5) / (long * .37)) * Math.PI * 2) * 3; g[i ? "lineTo" : "moveTo"](x + i, p); } g.stroke(); } g.restore(); }
/** a band of two ribbons that cross each other, all around the sheet */
function braid(g: G, x: number, y: number, w: number, h: number, t: number) {
  const run = (len: number, at: (i: number, s: number) => [number, number]) => { const n = Math.round(len / 52), a = t * .34; for (const [ph, c] of [[0, TEAL], [Math.PI, RED]] as const) for (const o of [-3.2, 0, 3.2]) { g.strokeStyle = c; g.lineWidth = 1.5; g.globalAlpha = .85; g.beginPath(); for (let i = 0; i <= n * 20; i++) { const [px, py] = at((i / (n * 20)) * len, Math.sin((i / 20) * Math.PI * 2 + ph) * a + o); g[i ? "lineTo" : "moveTo"](px, py); } g.stroke(); } g.globalAlpha = 1; g.fillStyle = "#d9a441"; for (let i = 0; i <= n * 2; i++) { const [px, py] = at((i / (n * 2)) * len, 0); g.beginPath(); g.arc(px, py, 2.6, 0, 7); g.fill(); } };
  run(w, (i, s) => [x + i, y + t / 2 + s]); run(w, (i, s) => [x + i, y + h - t / 2 + s]); run(h - 2 * t, (i, s) => [x + t / 2 + s, y + t + i]); run(h - 2 * t, (i, s) => [x + w - t / 2 + s, y + t + i]);
}
/** everything that is printed on it, w pixels wide */
export async function sheet(w: number, names: Record<Who, string>): Promise<HTMLCanvasElement> {
  const [pic] = await Promise.all([house(900), ready()]), c = document.createElement("canvas"), u = w / SHEET.w; c.width = w; c.height = Math.round(SHEET.h * u); const g = c.getContext("2d")!; g.scale(u, u); g.imageSmoothingQuality = "high"; const W = SHEET.w, H = SHEET.h, M = W / 2;
  const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fffaea"); f.addColorStop(1, "#f7ecd0"); g.fillStyle = f; g.fillRect(0, 0, W, H); waves(g, 60, 60, W - 120, H - 120, 74, "#157f86", .10); rose(g, M, 1090, 470, 26, 12, .22, "#d9a441", .17); braid(g, 26, 26, W - 52, H - 52, 34); g.strokeStyle = BLUE; g.lineWidth = 2; g.strokeRect(68, 68, W - 136, H - 136);
  // the head: like the paper one buys a house with, only nicer
  g.save(); g.beginPath(); g.rect(76, 76, W - 152, 300); g.clip(); const b = g.createLinearGradient(0, 76, 0, 376); b.addColorStop(0, "#cfe9e2"); b.addColorStop(1, "#fbe3dc"); g.fillStyle = b; g.fillRect(76, 76, W - 152, 300); for (const x of [222, 778]) { rose(g, x, 226, 176, 20, 9, .34, TEAL, .52, 1.3); rose(g, x, 226, 126, 14, 14, .30, RED, .42, 1.3); } waves(g, 76, 76, W - 152, 300, 22, RED, .16, 90); g.restore(); g.strokeStyle = BLUE; g.lineWidth = 3; g.strokeRect(76, 76, W - 152, 300);
  g.fillStyle = "#fffaea"; arch(g, M - 104, 92, 208, 284); g.fill(); g.lineWidth = 3; g.stroke(); g.save(); arch(g, M - 90, 106, 180, 262); g.clip(); const s = g.createLinearGradient(0, 100, 0, 370); s.addColorStop(0, "#4f9fe0"); s.addColorStop(1, "#dcf0fb"); g.fillStyle = s; g.fillRect(M - 100, 96, 200, 290); if (pic) { const h = 236; g.drawImage(pic, M - (h * pic.width) / pic.height / 2, 124, (h * pic.width) / pic.height, h); } g.restore(); g.lineWidth = 2; arch(g, M - 90, 106, 180, 262); g.stroke();
  g.textAlign = "center"; g.textBaseline = "alphabetic"; for (const [x, a, q] of [[222, "No.", "22000"], [778, "Value", "all of it"]] as const) { g.fillStyle = "rgba(255,250,234,.88)"; g.beginPath(); g.arc(x, 226, 82, 0, 7); g.fill(); g.strokeStyle = BLUE; g.lineWidth = 2; g.stroke(); g.fillStyle = BLUE; g.font = `600 25px ${TEXT}`; g.fillText(a, x, 205); g.font = `400 ${q.length > 6 ? 37 : 46}px ${SHOW}`; g.fillText(q, x, 251); }
  g.fillStyle = BLUE; g.font = `400 92px ${SHOW}`; g.fillText("हवाई महल", M, 480); g.font = `400 48px ${SHOW}`; g.fillText(deed.title, M, 545, 810);
  let y = 608; g.fillStyle = "#22366b"; g.font = `500 40px ${TEXT}`; for (const l of wrap(g, deed.intro, 790)) { g.fillText(l, M, y); y += 53; }
  let z = 80; g.font = `400 ${z}px ${SHOW}`; const two = `${names.b} and ${names.a}`; z = Math.min(z, (z * 810) / g.measureText(two).width); g.font = `400 ${z}px ${SHOW}`; g.fillStyle = RED; y += 40; g.fillText(two, M, y); y += 84;
  g.textAlign = "left"; deed.terms.forEach((t, i) => { g.fillStyle = TEAL; g.beginPath(); g.arc(136, y - 14, 26, 0, 7); g.fill(); g.fillStyle = "#fffaea"; g.textAlign = "center"; g.font = `600 31px ${TEXT}`; g.fillText(String(i + 1), 136, y - 3); g.textAlign = "left"; g.fillStyle = "#22366b"; g.font = `500 40px ${TEXT}`; for (const l of wrap(g, t, 700)) { g.fillText(l, 186, y); y += 51; } y += 19; });
  g.fillStyle = TEAL; g.font = `600 38px ${TEXT}`; const v = wrap(g, deed.valid, 380); y = SEAL[1] + 12 - ((v.length - 1) * 49) / 2; for (const l of v) { g.fillText(l, 110, y); y += 49; } g.textAlign = "center";
  for (const who of ["a", "b"] as const) { const [x, yy, ww] = place(who); g.strokeStyle = BLUE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, yy + (ww / PAD) * .80); g.lineTo(x + ww, yy + (ww / PAD) * .80); g.stroke(); g.fillStyle = BLUE; g.font = `600 36px ${TEXT}`; g.fillText(names[who], x + ww / 2, yy + (ww / PAD) * .80 + 47, ww); } return c;
}
/** where a name goes: left, top and width of the field */
export const place = (who: Who): [number, number, number] => [who === "a" ? 110 : 530, 1512, 360];
/** the name, written by the pen of the house */
export function byPen(name: string): Ink { const all = strokes([{ text: name, x: .5, y: 0, size: .30, max: .84, align: "center" }]); return all.map((s) => { let w = .0060; return s.flatMap(([x, y], i) => { const n = s[Math.min(s.length - 1, i + 1)], p = s[Math.max(0, i - 1)], d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, want = .0050 + .0062 * Math.max(0, -(n[1] - p[1]) / d); w += (want - w) * .4; return [x, .275 - y, w]; }); }); }
/** ink on paper. k: how much of it has been written already */
export function draw(g: G, ink: Ink, x: number, y: number, w: number, k = 1, colour = "#1b2f9c") {
  let left = k; const all = ink.reduce((a, s) => a + s.length / 3, 0); left = k * all; g.save(); g.strokeStyle = g.fillStyle = colour; g.lineCap = g.lineJoin = "round";
  for (const s of ink) { const n = s.length / 3; if (left <= 0) break; const m = Math.min(n, Math.ceil(left)); left -= n; if (n === 1) { g.beginPath(); g.arc(x + s[0] * w, y + s[1] * w, s[2] * w * .5, 0, 7); g.fill(); continue; } for (let i = 1; i < m; i++) { const a = (i - 1) * 3, b = i * 3; g.lineWidth = ((s[a + 2] + s[b + 2]) / 2) * w; g.beginPath(); g.moveTo(x + s[a] * w, y + s[a + 1] * w); g.lineTo(x + s[b] * w, y + s[b + 1] * w); g.stroke(); } } g.restore();
}
export function name(g: G, who: Who, sig: Sig, names: Record<Who, string>, k = 1) {
  const [x, y, w] = place(who); if (!sig.typed) return draw(g, sig.ink, x, y, w, k); if (writable(names[who])) return draw(g, byPen(names[who]), x, y, w, k);
  g.save(); g.fillStyle = "#1b2f9c"; g.globalAlpha = k; g.textAlign = "center"; let s = 74; g.font = `400 ${s}px Kalam, cursive`; s = Math.min(s, (s * w * .9) / g.measureText(names[who]).width); g.font = `400 ${s}px Kalam, cursive`; g.fillText(names[who], x + w / 2, y + (w / PAD) * .70); g.restore();
}
/** the rubber stamp of the registry. k: 0 in the air, 1 on the paper */
export function seal(g: G, day: string, k = 1) {
  const [x, y] = SEAL, r = 128, z = 1 + (1 - k) * .9; g.save(); g.translate(x, y); g.rotate(-.21); g.scale(z, z); g.globalAlpha = .80 * Math.min(1, k * 1.6); g.globalCompositeOperation = "multiply"; g.strokeStyle = g.fillStyle = "#c4173d"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r - 12, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r - 45, 0, 7); g.stroke(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 24px ${TEXT}`;
  round(g, "HAWAI MAHAL", 0, r - 28); round(g, "ABOVE THE CLOUDS", Math.PI, r - 28, true);
  g.rotate(.04); g.fillStyle = "#fbf1da"; g.globalCompositeOperation = "source-over"; g.fillRect(-r - 26, -33, 2 * r + 52, 66); g.globalCompositeOperation = "multiply"; g.fillStyle = "#c4173d"; g.lineWidth = 5; g.strokeRect(-r - 26, -33, 2 * r + 52, 66); g.font = `400 43px ${SHOW}`; g.fillText("Registered", 0, -5); g.font = `600 17px ${TEXT}`; g.fillText(day, 0, 22); g.restore();
}
