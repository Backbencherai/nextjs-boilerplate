import { us } from "../../content";
import { PIC } from "../../shape/frame";

/* What the camera saw, cut to the shape of the golden frame, and the paper versions of it. */
export const R = PIC.w / PIC.h, W = 1080, H = Math.round(W / R);
/** the same three looks in the frame (shader) and on paper (here): colours are pulled towards one light */
export const TONES: { name: string; rgb: [number, number, number]; k: number; css: string }[] = [
  { name: "As it is", rgb: [1, 1, 1], k: 0, css: "conic-gradient(from 200deg,#f7b267,#ef5d60,#a23b72,#4a6fa5,#5fb49c,#f7b267)" }, { name: "Golden", rgb: [1.20, .98, .66], k: .58, css: "linear-gradient(135deg,#fff0c9,#e0a24a 55%,#7a4013)" }, { name: "Silver", rgb: [1.03, 1.01, .98], k: 1, css: "linear-gradient(135deg,#fff,#9d9a98 55%,#2a2828)" },
];
export const toBlob = (c: HTMLCanvasElement, q = .92) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
let fonts: Promise<unknown> | null = null;
/** letters have to be there before anything is drawn with them */
export const ready = () => (fonts ??= Promise.all(['400 60px "Rozha One"', "500 30px Anek", "600 30px Anek", "400 60px Kalam"].map((f) => document.fonts.load(f).catch(() => null))));
export const HAND = 'Kalam, "Segoe Print", cursive', TEXT = 'Anek, "Noto Sans Devanagari", system-ui, sans-serif', SHOW = '"Rozha One", Georgia, serif';

/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap, flip = false, tone = 0) {
  const v = src instanceof HTMLVideoElement, sw = v ? src.videoWidth : src.width, sh = v ? src.videoHeight : src.height, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: tone > 0 })!, k = Math.min(sw, sh * R), kh = k / R;
  if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.imageSmoothingQuality = "high"; g.drawImage(src, (sw - k) / 2, (sh - kh) * .5, k, kh, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  const t = TONES[tone]; if (t.k) { const d = g.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { const l = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]; for (let q = 0; q < 3; q++) p[i + q] += (l * t.rgb[q] - p[i + q]) * t.k; } g.putImageData(d, 0, 0); } return c;
}
/** gold leaf: many tones of it, from one corner to the other */
export function gold(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) { const f = g.createLinearGradient(x0, y0, x1, y1); [["#a8691f", 0], ["#f6dc9b", .16], ["#fff6d8", .26], ["#d79f50", .42], ["#8d5417", .55], ["#e9bf74", .70], ["#fff1c8", .82], ["#b87a2e", 1]].forEach(([c, k]) => f.addColorStop(k as number, c as string)); return f; }
/** dark red enamel with light in the middle */
export function enamel(g: CanvasRenderingContext2D, w: number, h: number, y = .4) { const f = g.createRadialGradient(w / 2, h * y, 0, w / 2, h * y, Math.hypot(w, h) * .62); f.addColorStop(0, "#7d1322"); f.addColorStop(.45, "#4a0a14"); f.addColorStop(1, "#1a0407"); g.fillStyle = f; g.fillRect(0, 0, w, h); }
/** a small pearl */
export function pearl(g: CanvasRenderingContext2D, x: number, y: number, r: number) { const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); f.addColorStop(0, "#fff"); f.addColorStop(.45, "#f4e6d8"); f.addColorStop(.85, "#c9a996"); f.addColorStop(1, "#8d6a5c"); g.fillStyle = "#0006"; g.beginPath(); g.arc(x + r * .12, y + r * .22, r * 1.08, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

/** an instant photo: white paper, and room for words */
export async function instant(pic: CanvasImageSource, text: string, at: number) {
  await ready(); const m = 62, w = W + m * 2, foot = 236, c = document.createElement("canvas"); c.width = w; c.height = H + m + foot; const g = c.getContext("2d")!, f = g.createLinearGradient(0, 0, w, c.height); f.addColorStop(0, "#fffdf8"); f.addColorStop(1, "#f3ece0"); g.fillStyle = f; g.fillRect(0, 0, w, c.height); g.drawImage(pic, m, m, W, H); g.strokeStyle = "#0000002e"; g.lineWidth = 2; g.strokeRect(m, m, W, H);
  g.textAlign = "center"; g.fillStyle = "#3b160d"; let s = 92; g.font = `400 ${s}px ${HAND}`; const words = text || "dhak dhak", l = g.measureText(words).width; if (l > W) g.font = `400 ${(s *= W / l)}px ${HAND}`; g.fillText(words, w / 2, H + m + 118); g.fillStyle = "#86705f"; g.font = `500 32px ${TEXT}`; g.fillText(day(at), w / 2, c.height - 48); return c;
}
/** three in a row on red enamel */
export async function strip(pics: CanvasImageSource[], text: string, at: number) {
  await ready(); const w = 1560, m = 60, gap = 30, pw = (w - m * 2 - gap * 2) / 3, ph = pw / R, h = Math.round(m + ph + 176), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; enamel(g, w, h, .45); g.lineWidth = 5; g.strokeStyle = gold(g, 0, 0, w, h); g.beginPath(); g.roundRect(20, 20, w - 40, h - 40, 26); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.roundRect(31, 31, w - 62, h - 62, 18); g.stroke();
  pics.forEach((p, i) => { const x = m + i * (pw + gap); g.save(); g.beginPath(); g.roundRect(x, m, pw, ph, 14); g.clip(); g.drawImage(p, x, m, pw, ph); g.restore(); g.lineWidth = 5; g.beginPath(); g.roundRect(x, m, pw, ph, 14); g.stroke(); });
  g.textAlign = "center"; g.fillStyle = gold(g, w * .2, h - 130, w * .8, h - 40); g.font = `400 62px ${SHOW}`; g.fillText(text || `${us.her} and ${us.from}`, w / 2, h - 88, w - m * 4); g.fillStyle = "#e9cdb6"; g.font = `500 29px ${TEXT}`; g.fillText(day(at), w / 2, h - 46); return c;
}
