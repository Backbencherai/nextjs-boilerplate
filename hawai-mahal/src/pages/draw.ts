import { file, decode } from "../engine/assets";
import { HUE, type Hue } from "./parts";
export { stampPath } from "./stamp";

/* What is needed again and again when something is drawn on paper: letters, arches, and the window of the palace. */
export type G = CanvasRenderingContext2D;
export type Paint = (x: number, y: number, w: number, h: number) => void;
export const SHOW = "Yatra, Georgia, serif", TEXT = 'Laila, "Noto Sans Devanagari", Georgia, serif', HAND = 'Kalam, "Segoe Print", cursive';
let fonts: Promise<unknown> | null = null;
/** letters have to be there before anything is drawn with them */
export const ready = () => (fonts ??= Promise.all(["400 60px Yatra", "400 60px Kalam", "400 30px Laila", "500 30px Laila", "600 30px Laila"].flatMap((f) => [document.fonts.load(f, "Aa\u201c").catch(() => null), document.fonts.load(f, "हवाई").catch(() => null)])));
export const toBlob = (c: HTMLCanvasElement, q = .93) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export function paper(w: number, h: number): [HTMLCanvasElement, G] { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.textAlign = "center"; return [c, g]; }

export const wrap = (g: G, text: string, w: number) => { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (row && g.measureText(n).width > w) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; };
/** the biggest size at which a text fits its field, in lines of about the same length. Every sentence gets a line of its own when that hardly makes it smaller. face: a font with # where the size goes */
export function head(g: G, text: string, w: number, h: number, top: number, face = `400 #px ${SHOW}`, lh = 1.1) {
  const pen = (s: number) => { g.font = face.replace("#", s.toFixed(1)); }, fits = (l: string[], s: number) => l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w), give = (l: string[], s: number) => ({ s, l, h: l.length * s * lh, lh: s * lh }), step = Math.max(.6, top * .015), said = text.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((q) => q.trim()) ?? [];
  for (let s = top; s > 12; s -= step) { pen(s); let l = wrap(g, text, w); if (!fits(l, s)) continue; if (l.length > 1 && said.length > 1 && said.join(" ") === text) { for (let q = s; q > s * .74; q -= step) { pen(q); if (fits(said, q)) return give(said, q); } pen(s); } for (let q = w * .5; q < w; q += w * .03) { const e = wrap(g, text, q); if (e.length === l.length && fits(e, s)) { l = e; break; } } return give(l, s); }
  return { s: 12, l: wrap(g, text, w), h: 0, lh: 12 * lh };
}
/** writes these lines around a middle (y) */
export function lines(g: G, t: ReturnType<typeof head>, x: number, y: number) { const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.lh)); }

/** the lines one finds on money: a rose of many waves */
export function rose(g: G, x: number, y: number, r: number, n: number, k: number, deep: number, colour: string, a = .5, w = 1) { g.save(); g.strokeStyle = colour; g.globalAlpha = a; g.lineWidth = w; for (let j = 0; j < n; j++) { g.beginPath(); for (let i = 0; i <= 360; i++) { const t = (i / 360) * Math.PI * 2, q = r * (1 - deep * .5 + deep * .5 * Math.sin(k * t + (j / n) * Math.PI * 2)) * (.62 + .38 * (j / n)); g[i ? "lineTo" : "moveTo"](x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); g.stroke(); } g.restore(); }
/** an arch with small round bites, as everywhere in this house. high: how tall the round part is, in parts of half its width */
export function arch(g: G, x: number, y: number, w: number, h: number, bites = 7, high = 1.02) { const r = w / 2, top = y + r * (high + .03), n = bites; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, top); const P = (i: number): [number, number] => { const t = Math.PI - (i / n) * Math.PI; return [x + r + Math.cos(t) * r, top - Math.sin(t) * r * high]; }; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [m[0] - (x + r), m[1] - top], l = Math.hypot(d[0], d[1]) || 1, k = Math.hypot(b[0] - a[0], b[1] - a[1]) * .56; g.quadraticCurveTo(m[0] + (d[0] / l) * k, m[1] + (d[1] / l) * k, b[0], b[1]); } g.lineTo(x + w, y + h); g.closePath(); }
/** a straight window with two small bites in its upper corners */
export function scoop(g: G, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x, y, r, Math.PI / 2, 0, true); g.lineTo(x + w - r, y); g.arc(x + w, y, r, Math.PI, Math.PI / 2, true); g.lineTo(x + w, y + h); g.closePath(); }
/** letters around a circle. mid: where their middle is; flip: they stand on the inside, below */
export function round(g: G, text: string, mid: number, R: number, flip = false, wide = 2.4) { const L = [...text], ww = L.map((q) => g.measureText(q).width + wide), s = flip ? -1 : 1, all = ww.reduce((a, q) => a + q, 0); let a = mid - (s * all) / 2 / R; L.forEach((q, i) => { a += (s * ww[i]) / 2 / R; g.save(); g.rotate(a); g.translate(0, -R); if (flip) g.rotate(Math.PI); g.fillText(q, 0, 0); g.restore(); a += (s * ww[i]) / 2 / R; }); }

/* The window of the palace: rendered once in pink, painted over here in any other colour of the house. */
export const FRAMES = {
  tall: { w: 1000, h: 1360, hole: [.0850, .1010, .8300, .7640], plate: [.2400, .9015, .5190, .0676] },
  wide: { w: 1240, h: 966, hole: [.0735, .1800, .8530, .6605], plate: [.2944, .8841, .4104, .0807] },
} as const;
export type Shape = keyof typeof FRAMES;
/** the colours one can paint its wall in */
export const WALLS: Hue[] = ["teal", "pink", "blue", "gold", "white"];
const PINK = [239, 149, 131], rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), done = new Map<string, Promise<HTMLCanvasElement>>();
export function frame(s: Shape, hue: Hue): Promise<HTMLCanvasElement> {
  const key = s + hue; let p = done.get(key); if (!p) {
    p = (async () => { const F = FRAMES[s], [c, g] = paper(F.w, F.h), [b, m] = await Promise.all([decode(await file(`/art/frame-${s}.webp`)), decode(await file(`/art/frame-${s}-m.webp`))]); if (hue !== "pink") { const [mc, mg] = paper(F.w, F.h); mg.drawImage(m, 0, 0, F.w, F.h); const M = mg.getImageData(0, 0, F.w, F.h).data; g.drawImage(b, 0, 0, F.w, F.h); const d = g.getImageData(0, 0, F.w, F.h), D = d.data, k = rgb(HUE[hue]).map((v, i) => v / PINK[i] - 1); for (let i = 0; i < D.length; i += 4) { const a = M[i] / 255; if (a > .01) for (let q = 0; q < 3; q++) D[i + q] *= 1 + k[q] * a; } g.putImageData(d, 0, 0); mc.width = 0; } else g.drawImage(b, 0, 0, F.w, F.h); for (const q of [b, m]) if ("close" in q) q.close(); return c; })();
    done.set(key, p); p.catch(() => done.delete(key));
  } return p;
}
/** the painted wall itself, with the strokes of the brush */
export async function wall(g: G, hue: Hue, x: number, y: number, w: number, h: number, tile: number) { const b = await decode(await file("/art/plaster.webp")), [c, q] = paper(tile, tile); q.drawImage(b, 0, 0, tile, tile); if ("close" in b) b.close(); g.save(); g.fillStyle = HUE[hue]; g.fillRect(x, y, w, h); g.globalCompositeOperation = "soft-light"; g.fillStyle = g.createPattern(c, "repeat")!; g.translate(x, y); g.fillRect(0, 0, w, h); g.restore(); }
/** something seen through this window: x, y and width of the whole frame */
export async function windowAt(g: G, s: Shape, hue: Hue, x: number, y: number, w: number, paint: Paint, text = "") {
  const F = FRAMES[s], h = (w * F.h) / F.w, [a, b, c, d] = F.hole; g.save(); g.beginPath(); g.rect(x + a * w, y + b * h, c * w, d * h); g.clip(); paint(x + a * w, y + b * h, c * w, d * h); g.restore(); g.drawImage(await frame(s, hue), x, y, w, h); if (text) onPlate(g, text, x + F.plate[0] * w, y + F.plate[1] * h, F.plate[2] * w, F.plate[3] * h); return h;
}
/** white letters, burnt into the enamel */
export function onPlate(g: G, text: string, x: number, y: number, w: number, h: number) { g.save(); g.textAlign = "center"; g.fillStyle = "#fbf8ef"; g.shadowColor = "#0a1c5088"; g.shadowBlur = h * .05; g.shadowOffsetY = h * .02; const s0 = h * .60; g.font = `400 ${s0}px ${SHOW}`; const s = Math.min(s0, (s0 * w * .86) / g.measureText(text).width); g.font = `400 ${s}px ${SHOW}`; g.fillText(text, x + w / 2, y + h * .5 + s * .33); g.restore(); }
/** the stone rail of the balconies */
export async function rail(g: G, hue: Hue, x: number, y: number, w: number, h: number) { const b = await decode(await file(`/art/arcade-${hue}.webp`)), sh = 87, sy = b.height - sh, tw = (b.width * h) / sh; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const n = Math.max(1, Math.round((w * 2) / tw)) / 2, t = w / n; for (let i = 0; i < n; i++) g.drawImage(b, 0, sy, b.width, sh, x + i * t, y, t + .6, h); g.restore(); if ("close" in b) b.close(); }
