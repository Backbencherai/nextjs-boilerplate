import { decode, file } from "../engine/assets";
import { random } from "../lib/random";
export { stampPath } from "./stamp";

/* What is needed again and again when something is drawn on paper: letters, the leaf with all its veins, and the soft shade
   of a tree. */
export type G = CanvasRenderingContext2D;
export const SHOW = '"Instrument Serif", Georgia, serif', TEXT = '"Instrument Sans", "Noto Sans Devanagari", system-ui, sans-serif', HAND = 'Line, "Segoe Print", cursive', INK = "#10271b", GREEN = "#2a6a3c";
type Leaf = { right: [number, number][]; left: [number, number][] };
let got: Promise<unknown> | null = null, outline: Path2D | null = null, veins: HTMLCanvasElement | null = null;
/** letters and the leaf have to be there before anything is drawn with them */
export const ready = () => (got ??= Promise.all([...["400 60px 'Instrument Serif'", "italic 400 60px 'Instrument Serif'", "400 60px Line", "500 30px 'Instrument Sans'", "600 30px 'Instrument Sans'"].map((f) => document.fonts.load(f, "Aa\u201c").catch(() => null)),
  file("/art/leaf.json").then((b) => b.text()).then((t) => { const l = JSON.parse(t) as Leaf, p = new Path2D(); l.right.forEach(([x, y], i) => p[i ? "lineTo" : "moveTo"](x, y)); [...l.left].reverse().forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); outline = p; }).catch(() => null),
  // the third colour of this picture is nothing but veins
  file("/art/leaf.webp").then(decode).then((im) => { const [c, g] = paper(1000, Math.round((1000 * im.height) / im.width)); g.drawImage(im, 0, 0, c.width, c.height); if ("close" in im) im.close(); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = Math.min(1, Math.max(0, (p[i + 2] - 26) / 150)); p[i] = p[i + 1] = p[i + 2] = 0; p[i + 3] = v * 255; } g.putImageData(d, 0, 0); veins = c; }).catch(() => null)]));
export const toBlob = (c: HTMLCanvasElement, q = .93) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export function paper(w: number, h: number): [HTMLCanvasElement, G] { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d", { willReadFrequently: w * h < 4e6 })!; g.imageSmoothingQuality = "high"; g.textAlign = "center"; return [c, g]; }

export const wrap = (g: G, text: string, w: number) => { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (row && g.measureText(n).width > w) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; };
/** the biggest size at which a text fits its field, in lines of about the same length. Every sentence gets a line of its own when that hardly makes it smaller. face: a font with # where the size goes */
export function head(g: G, text: string, w: number, h: number, top: number, face = `400 #px ${SHOW}`, lh = 1.1) {
  const pen = (s: number) => { g.font = face.replace("#", s.toFixed(1)); }, fits = (l: string[], s: number) => l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w), give = (l: string[], s: number) => ({ s, l, h: l.length * s * lh, lh: s * lh, f: face.replace("#", s.toFixed(1)) }), step = Math.max(.6, top * .015), said = text.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((q) => q.trim()) ?? [];
  for (let s = top; s > 12; s -= step) { pen(s); let l = wrap(g, text, w); if (!fits(l, s)) continue; if (l.length > 1 && said.length > 1 && said.join(" ") === text) { for (let q = s; q > s * .74; q -= step) { pen(q); if (fits(said, q)) return give(said, q); } pen(s); } for (let q = w * .5; q < w; q += w * .03) { const e = wrap(g, text, q); if (e.length === l.length && fits(e, s)) { l = e; break; } } return give(l, s); }
  return give(wrap(g, text, w), 12);
}
/** writes these lines around a middle (y) */
export function lines(g: G, t: ReturnType<typeof head>, x: number, y: number) { g.font = t.f; const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.lh)); }
/** letters around a circle. mid: where their middle is; flip: they stand on the inside, below */
export function round(g: G, text: string, mid: number, R: number, flip = false, wide = 2.4) { const L = [...text], ww = L.map((q) => g.measureText(q).width + wide), s = flip ? -1 : 1, all = ww.reduce((a, q) => a + q, 0); let a = mid - (s * all) / 2 / R; L.forEach((q, i) => { a += (s * ww[i]) / 2 / R; g.save(); g.rotate(a); g.translate(0, -R); if (flip) g.rotate(Math.PI); g.fillText(q, 0, 0); g.restore(); a += (s * ww[i]) / 2 / R; }); }
export function heart(g: G, x: number, y: number, r: number) { g.beginPath(); for (let i = 0; i <= 60; i++) { const t = (i / 60) * Math.PI * 2; g[i ? "lineTo" : "moveTo"](x + (r * 16 * Math.sin(t) ** 3) / 16, y - (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16); } g.closePath(); }

/** the leaf with all its veins, printed in one colour. The stalk is at x, y; h: how long it is. body: how much of its green there is */
export function leaf(g: G, x: number, y: number, h: number, turn: number, colour: string, a = 1, body = 0) {
  if (!veins) return; const [c, k] = paper(veins.width, veins.height); k.drawImage(veins, 0, 0); k.globalCompositeOperation = "source-in"; k.fillStyle = colour; k.fillRect(0, 0, c.width, c.height); const u = h / 1.0, w = .98 * u, H = 1.10 * u; g.save(); g.translate(x, y); g.rotate(turn); if (outline) { g.save(); g.scale(u, u); if (body) { g.globalAlpha = a * body; g.fillStyle = colour; g.fill(outline); } g.restore(); g.beginPath(); g.save(); g.scale(u, u); g.clip(outline); g.restore(); } g.globalAlpha = a; g.drawImage(c, -w / 2, -.085 * u, w, H); g.restore();
}
/** something out of focus: only its shadow is drawn, the thing itself stands far outside */
function soft(g: G, x: number, y: number, turn: number, size: number, blur: number, colour: string) { if (!outline) return; const m = g.getTransform(), far = 6000; g.save(); g.shadowColor = colour; g.shadowBlur = blur * m.a; g.shadowOffsetX = far * m.a; g.translate(x - far, y); g.rotate(turn); g.scale(size, size); g.fillStyle = "#000"; g.fill(outline); g.restore(); }
/** the shade of a tree on paper. The middle stays bright, because somebody wants to read there */
export function shade(g: G, W: number, H: number, seed: number, k = 1, free = .30) { const r = random(seed), s = Math.min(W, H); for (let i = 0, n = 0; i < 90 && n < 15; i++) { const x = r() * W, y = r() * H, q = Math.max(Math.abs(x / W - .5), Math.abs(y / H - .5) * 1.05); const z = s * (.16 + .20 * r()); if (q < free + .05 + z / s * .3) continue; n++; soft(g, x, y, r() * 6.283, z, s * (.020 + .030 * r()), `rgba(52,84,86,${(.115 * k * (.7 + .6 * r())).toFixed(3)})`); } }
/** paper that was made by hand */
export function cream(g: G, W: number, H: number, seed = 3, k = 1) {
  const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fdfcf6"); f.addColorStop(1, "#f3f1e6"); g.fillStyle = f; g.fillRect(0, 0, W, H); const r = random(seed + 40), n = 260; g.save(); g.lineWidth = .8; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, a = r() * 6.283, l = 6 + 22 * r(); g.strokeStyle = r() < .5 ? "rgba(90,84,60,.055)" : "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore(); if (k > 0) shade(g, W, H, seed, k);
}
