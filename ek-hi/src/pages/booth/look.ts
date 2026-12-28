import { us } from "../../content";
import { SHAPE } from "../../home/glass";
import { day, HAND, head, heart, lines, mosaic, paper, ready, strip, TEXT, weave } from "../draw";

/* What the camera saw, and the two things it can turn into: an instant photo, or a picture made of dominoes. */
/* The looks are the filters of CSS: the camera shows them live, and the same sums are done here for the picture. */
type M = number[];
const id: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], after = (a: M, b: M): M => { const o: M = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; }, flat = (k: number, o = 0): M => [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
const S: Record<string, (v: number) => M> = {
  sepia: (v) => { const k = 1 - v; return [.393 + .607 * k, .769 - .769 * k, .189 - .189 * k, 0, .349 - .349 * k, .686 + .314 * k, .168 - .168 * k, 0, .272 - .272 * k, .534 - .534 * k, .131 + .869 * k, 0]; },
  grayscale: (v) => { const k = 1 - v; return [.2126 + .7874 * k, .7152 - .7152 * k, .0722 - .0722 * k, 0, .2126 - .2126 * k, .7152 + .2848 * k, .0722 - .0722 * k, 0, .2126 - .2126 * k, .7152 - .7152 * k, .0722 + .9278 * k, 0]; },
  saturate: (v) => [.213 + .787 * v, .715 - .715 * v, .072 - .072 * v, 0, .213 - .213 * v, .715 + .285 * v, .072 - .072 * v, 0, .213 - .213 * v, .715 - .715 * v, .072 + .928 * v, 0],
  "hue-rotate": (v) => { const c = Math.cos((v * Math.PI) / 180), s = Math.sin((v * Math.PI) / 180); return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0]; },
  brightness: (v) => flat(v), contrast: (v) => flat(v, .5 - .5 * v),
};
const look = (name: string, dot: string, ...steps: [string, number][]) => ({ name, dot, css: steps.map(([f, v]) => `${f}(${v}${f === "hue-rotate" ? "deg" : ""})`).join(" ") || "none", m: steps.reduce<M | null>((m, [f, v]) => after(S[f](v), m ?? id), null) });
export const LOOKS = [
  look("As it is", "conic-gradient(from 200deg,#f5a100,#e8336d,#6e3a93,#23296b,#0c7c78,#f5a100)"), look("Evening sun", "linear-gradient(135deg,#ffe7a8,#ff9d4d 60%,#c04f3a)", ["sepia", .34], ["saturate", 1.42], ["hue-rotate", -8], ["brightness", 1.04]),
  look("Pink sky", "linear-gradient(135deg,#ffe3ee,#ff8fb3 60%,#a95bc4)", ["sepia", .20], ["hue-rotate", -17], ["saturate", 1.18], ["brightness", 1.07]), look("Old film", "linear-gradient(135deg,#fff,#a9a5a0 55%,#2a2828)", ["grayscale", 1], ["contrast", 1.10], ["brightness", 1.04]),
];
/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap | HTMLImageElement, flip: boolean, k: number, wide: boolean) {
  const R = wide ? SHAPE.wide : SHAPE.tall, W = wide ? 1500 : 1080, H = Math.round(W / R), [sw, sh] = src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.width, src.height], [c, g] = paper(W, H), w = Math.min(sw, sh * R), h = w / R; if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  const m = LOOKS[k].m; if (m) { const d = g.getImageData(0, 0, W, H), p = d.data, o = [m[3] * 255, m[7] * 255, m[11] * 255]; for (let i = 0; i < p.length; i += 4) { const [a, b, q] = [p[i], p[i + 1], p[i + 2]]; p[i] = m[0] * a + m[1] * b + m[2] * q + o[0]; p[i + 1] = m[4] * a + m[5] * b + m[6] * q + o[1]; p[i + 2] = m[8] * a + m[9] * b + m[10] * q + o[2]; } g.putImageData(d, 0, 0); } return c;
}
export type Pics = HTMLCanvasElement[];
export const both = () => `${us.her} and ${us.from}`;
/** what the large tile is made of */
export const BASE = { paper: "#FFF9EC", tiles: "#C4122F" };

/** an instant photo: white paper, and room for words. Three of them share one sheet, and the words get the fourth place */
export async function onPaper(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const many = pics.length > 1, r = pics[0].width / pics[0].height, wide = r > 1, m = many ? 46 : 60, gap = many ? 34 : 0, pw = many ? (wide ? 900 : 700) : wide ? 1500 : 1080, ph = Math.round(pw / r), foot = many ? 0 : wide ? 190 : 232, W = m * 2 + (many ? 2 * pw + gap : pw), H = m + (many ? 2 * ph + gap + m : ph + foot), [c, g] = paper(W, H), f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fffefa"); f.addColorStop(1, "#f6eee0"); g.fillStyle = f; g.fillRect(0, 0, W, H);
  const put = (p: CanvasImageSource, x: number, y: number) => { g.drawImage(p, x, y, pw, ph); g.strokeStyle = "#0000002a"; g.lineWidth = 2; g.strokeRect(x, y, pw, ph); }, say = (x: number, y: number, w: number, h: number, s: number, d: number) => { const t = head(g, text || both(), w, h, s, `400 #px ${HAND}`, 1.04); g.fillStyle = "#1b2f66"; lines(g, t, x, y); g.fillStyle = "#7d6470"; g.font = `500 ${d}px ${TEXT}`; g.fillText(day(at), x, y + Math.max(t.h, s) / 2 + d * 1.4); };
  if (!many) { put(pics[0], m, m); say(W / 2, m + ph + foot * .40, W - m * 2.4, foot * .52, 94, 32); return c; }
  pics.slice(0, 3).forEach((p, i) => put(p, m + (i % 2) * (pw + gap), m + Math.floor(i / 2) * (ph + gap))); const x = m + pw + gap, y = m + ph + gap; g.fillStyle = "#c4122f"; heart(g, x + pw / 2, y + ph * .24, pw * .105); g.fill(); say(x + pw / 2, y + ph * .56, pw * .86, ph * .34, 104, 34); return c;
}
/** the same, laid out of small tiles: a woven edge, and the words woven in below */
export async function inTiles(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const many = pics.length > 1, r = pics[0].width / pics[0].height, wide = r > 1, cell = 12, m = cell * 7, pw = many ? (wide ? 780 : 560) : wide ? 1440 : 1060, ph = Math.round(pw / r), foot = many ? 0 : cell * (wide ? 11 : 13), gap = many ? cell : 0, W = m * 2 + (many ? 2 * pw + gap : pw), H = m * 2 + (many ? 2 * ph + gap : ph + foot), [c, g] = paper(W, H), n = many ? 46 : 60, put = (p: HTMLCanvasElement, x: number, y: number) => mosaic(g, p, [0, 0, 1, 1], x, y, pw, ph, Math.round(wide ? n * 1.4 : n), Math.round((wide ? n * 1.4 : n) / r), .42); g.fillStyle = "#c4122f"; g.fillRect(0, 0, W, H);
  if (!many) { put(pics[0], m, m); strip(g, m, m + ph, pw, foot, cell, "red", text || both(), { size: foot * .66, sub: day(at) }); } else { pics.slice(0, 3).forEach((p, i) => put(p, m + (i % 2) * (pw + gap), m + Math.floor(i / 2) * (ph + gap))); const x = m + pw + gap, y = m + ph + gap; strip(g, x, y, pw, ph, cell, "red", text || both(), { size: ph * .17, sub: "" }); const w = pw * .30; g.fillStyle = "#fff6e2"; heart(g, x + pw / 2, y + ph * .17, w * .28); g.fill(); g.font = `500 ${pw * .055}px ${TEXT}`; g.fillText(day(at), x + pw / 2, y + ph * .88); }
  weave(g, 0, 0, W, H, cell, ["red", "yellow", "green", "ivory"]); return c;
}
