import { PAD, type Ink, type Sig, type Who } from "../../lib/ink";

/* What is cut into the plate. Red says how deep, green says when it was cut (in fortieths of a minute's part), so that new lines can glow. */
type G = CanvasRenderingContext2D; export const W = 1024, H = 1453, FIELD = { x: 112, w: 800, y: 470, h: 730 }, TOP: Record<Who, number> = { a: 0, b: 384 }, LINE: Record<Who, number> = { a: 804, b: 1188 };
const HAND = 'Kalam, "Segoe Print", cursive', TEXT = 'Anek, system-ui, sans-serif', SHOW = '"Rozha One", Georgia, serif';
/** words whose edges are soft, so that light finds a slope there */
function cut(g: G, draw: (how: "stroke" | "fill") => void, soft = 5) { g.save(); g.globalCompositeOperation = "lighten"; g.lineJoin = g.lineCap = "round"; for (let i = 5; i > 0; i--) { g.lineWidth = (soft * 2 * i) / 6; g.strokeStyle = `rgb(${Math.round(110 * (1 - i / 6))},0,0)`; draw("stroke"); } g.fillStyle = "#f00"; draw("fill"); g.restore(); }
const word = (g: G, text: string, x: number, y: number, font: string, most = 800, soft = 3.4) => { g.font = font; const w = g.measureText(text).width; if (w > most) g.font = font.replace(/(\d+(\.\d+)?)px/, (_, n) => `${(n * most) / w}px`); cut(g, (h) => (h === "fill" ? g.fillText(text, x, y) : g.strokeText(text, x, y)), soft); };
const line = (g: G, draw: () => void, w: number) => { g.save(); g.globalCompositeOperation = "lighten"; g.lineJoin = g.lineCap = "round"; for (let i = 4; i >= 0; i--) { g.lineWidth = w + i * 1.7; g.strokeStyle = `rgb(${i ? Math.round(120 * (1 - i / 5)) : 255},0,0)`; draw(); } g.restore(); };
export type Words = { title: [string, string]; under: string[]; names: Record<Who, string>; date: string };
/** everything that is on it before anybody writes */
export function words(g: G, o: Words) {
  g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "alphabetic"; const x = W / 2;
  line(g, () => { g.beginPath(); g.roundRect(80, 80, W - 160, H - 160, 26); g.stroke(); }, 2.4);
  // the line of a heart that runs into a heart
  line(g, () => { const y = 186; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 290, y); g.lineTo(x + s * 172, y); g.lineTo(x + s * 160, y - 12); g.lineTo(x + s * 146, y); g.lineTo(x + s * 130, y + 10); g.lineTo(x + s * 114, y - 50); g.lineTo(x + s * 94, y + 28); g.lineTo(x + s * 82, y); g.lineTo(x + s * 56, y); g.stroke(); } g.beginPath(); g.moveTo(x, y + 44); g.bezierCurveTo(x - 62, y + 4, x - 46, y - 44, x, y - 20); g.bezierCurveTo(x + 46, y - 44, x + 62, y + 4, x, y + 44); g.stroke(); }, 4.2);
  word(g, o.title[0], x, 318, `400 88px ${SHOW}`); word(g, o.title[1], x, 404, `400 88px ${SHOW}`); o.under.forEach((t, i) => word(g, t, x, 462 + i * 44, `500 37px ${TEXT}`, 800, 1.4));
  for (const w of ["a", "b"] as const) { line(g, () => { g.beginPath(); g.moveTo(150, LINE[w]); g.lineTo(W - 150, LINE[w]); g.stroke(); }, 1.8); word(g, o.names[w], x, LINE[w] + 46, `500 38px ${TEXT}`, 700, 1.4); } word(g, o.date, x, 1320, `500 38px ${TEXT}`, 760, 1.4);
}
const tone = (deep: number, at: number) => `rgb(${Math.round(255 * deep)},${at},0)`, STEPS = 7, SOFT = .0075;
/** one piece of a line, w pixels is the width of the whole field. at: 1 to 255, when it was written */
function piece(g: G, path: () => void, wide: number, at: number) { for (let i = STEPS; i > 0; i--) { g.strokeStyle = tone(1 - (i - 1) / STEPS, at); g.lineWidth = (wide * 1.35 + SOFT) * (i / STEPS); path(); } }
/** where a name begins and how wide it is, on the picture of the two names. Even the widest stroke at the very edge touches none of the words */
export const spot = (w: Who) => ({ x: FIELD.x + 16, y: TOP[w] + 14, w: FIELD.w - 32 });
export function clear(g: G) { g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, FIELD.h); }
/** cuts the points from..to of one line (three numbers for every point) */
export function run(g: G, who: Who, s: number[], from: number, to: number, at: number) {
  const f = spot(who); g.save(); g.translate(f.x, f.y); g.scale(f.w, f.w); g.globalCompositeOperation = "lighten"; g.lineCap = g.lineJoin = "round"; const P = (i: number) => [s[i * 3], s[i * 3 + 1], s[i * 3 + 2]] as const;
  if (from === 0) { const [x, y, w] = P(0); piece(g, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + .0001, y); g.stroke(); }, w * 1.15, at); }
  for (let i = Math.max(1, from); i < to; i++) { const a = P(i - 1), b = P(i), z = i > 1 ? P(i - 2) : a, m = [(z[0] + a[0]) / 2, (z[1] + a[1]) / 2], n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], last = i === s.length / 3 - 1; piece(g, () => { g.beginPath(); g.moveTo(m[0], m[1]); g.quadraticCurveTo(a[0], a[1], n[0], n[1]); if (last) g.lineTo(b[0], b[1]); g.stroke(); }, b[2], at); }
  g.restore();
}
/** a whole name. part: how much of it, 0 to 1. at: when it was written, for every part of it */
export function name(g: G, who: Who, sig: Pick<Sig, "ink" | "typed">, text: string, from = 0, part = 1, at = 1) {
  if (sig.typed) { typed(g, who, text, from, part, at); return; } const all = sig.ink.reduce((a, s) => a + s.length / 3, 0), lo = Math.floor(all * from), hi = Math.ceil(all * part); let k = 0; for (const s of sig.ink) { const n = s.length / 3; if (k + n > lo && k < hi) run(g, who, s, Math.max(0, lo - k), Math.min(n, hi - k), at); k += n; if (k >= hi) break; }
}
/** a name in handwriting, for somebody who would rather not draw */
function typed(g: G, who: Who, text: string, from: number, part: number, at: number) {
  const f = spot(who), h = f.w / PAD; g.save(); g.beginPath(); g.rect(f.x + f.w * from, f.y - 40, f.w * (part - from) + 1, h + 80); g.clip(); g.translate(f.x + f.w / 2, f.y + h * .70); g.rotate(-.07); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.globalCompositeOperation = "lighten"; g.lineJoin = g.lineCap = "round"; let px = f.w * .25; g.font = `400 ${px}px ${HAND}`; const w = g.measureText(text).width; if (w > f.w * .86) g.font = `400 ${(px *= (f.w * .86) / w)}px ${HAND}`; const half = Math.min(w, f.w * .86) / 2;
  for (let i = STEPS; i > 0; i--) { g.strokeStyle = tone(1 - (i - 1) / STEPS, at); g.lineWidth = 11 * (i / STEPS); g.strokeText(text, 0, 0); g.beginPath(); g.moveTo(-half * .8, px * .28); g.bezierCurveTo(-half * .2, px * .14, half * .5, px * .13, half * 1.04, px * .2); g.stroke(); } g.fillStyle = tone(1, at); g.fillText(text, 0, 0); g.restore();
}
export type { Ink };
