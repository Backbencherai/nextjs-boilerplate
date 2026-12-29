import { us } from "../../content";
import { cream, day, HAND, head, heart, lines, paper, ready, TEXT } from "../draw";

/* What the mirror saw, and the instant photo it turns into. */
/* The looks are the filters of CSS: the mirror shows them live, and the same sums are done here for the picture. */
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
  look("As it is", "conic-gradient(from 200deg,#ffd27a,#f6b48a,#c7809a,#4d6fa8,#2f6f40,#ffd27a)"), look("First light", "linear-gradient(135deg,#ffe9b8,#f6a45c 60%,#a8553a)", ["sepia", .30], ["saturate", 1.36], ["hue-rotate", -6], ["brightness", 1.05]),
  look("Under leaves", "linear-gradient(135deg,#e6f3cf,#7fb07a 60%,#2a5a44)", ["sepia", .16], ["hue-rotate", 16], ["saturate", 1.08], ["brightness", 1.05]), look("Rain", "linear-gradient(135deg,#fff,#a4acae 55%,#23292c)", ["grayscale", 1], ["contrast", 1.12], ["brightness", 1.04]),
];
/** the mirror stands on a phone and lies on a computer */
export const SHAPE = { tall: .74, wide: 1.36 };
/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap | HTMLImageElement, flip: boolean, k: number, wide: boolean) {
  const R = wide ? SHAPE.wide : SHAPE.tall, W = wide ? 1500 : 1110, H = Math.round(W / R), [sw, sh] = src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.width, src.height], [c, g] = paper(W, H), w = Math.min(sw, sh * R), h = w / R; if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  const m = LOOKS[k].m; if (m) { const d = g.getImageData(0, 0, W, H), p = d.data, o = [m[3] * 255, m[7] * 255, m[11] * 255]; for (let i = 0; i < p.length; i += 4) { const [a, b, q] = [p[i], p[i + 1], p[i + 2]]; p[i] = m[0] * a + m[1] * b + m[2] * q + o[0]; p[i + 1] = m[4] * a + m[5] * b + m[6] * q + o[1]; p[i + 2] = m[8] * a + m[9] * b + m[10] * q + o[2]; } g.putImageData(d, 0, 0); } return c;
}
export type Pics = HTMLCanvasElement[];
export const both = () => `${us.her} and ${us.from}`;
/** an instant photo: white paper, and room for words. Three of them share one sheet, and the words get the fourth place */
export async function onPaper(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const many = pics.length > 1, r = pics[0].width / pics[0].height, wide = r > 1, m = many ? 46 : 60, gap = many ? 30 : 0, pw = many ? (wide ? 900 : 700) : wide ? 1500 : 1110, ph = Math.round(pw / r), foot = many ? 0 : wide ? 190 : 236, W = m * 2 + (many ? 2 * pw + gap : pw), H = m + (many ? 2 * ph + gap + m : ph + foot), [c, g] = paper(W, H); cream(g, W, H, 5, 0);
  const put = (p: CanvasImageSource, x: number, y: number) => { g.drawImage(p, x, y, pw, ph); g.strokeStyle = "rgba(16,39,27,.20)"; g.lineWidth = 2; g.strokeRect(x, y, pw, ph); }, write = (x: number, y: number, w: number, h: number, s: number, d: number) => { const t = head(g, text || both(), w, h, s, `400 #px ${HAND}`, 1.10); g.fillStyle = "#1f5a34"; lines(g, t, x, y); g.fillStyle = "#6b7a70"; g.font = `500 ${d}px ${TEXT}`; g.fillText(day(at), x, y + Math.max(t.h, s) / 2 + d * 1.35); };
  if (!many) { put(pics[0], m, m); write(W / 2, m + ph + foot * .40, W - m * 2.4, foot * .54, 92, 32); return c; }
  pics.slice(0, 3).forEach((p, i) => put(p, m + (i % 2) * (pw + gap), m + Math.floor(i / 2) * (ph + gap))); const x = m + pw + gap, y = m + ph + gap; g.fillStyle = "#2a6a3c"; heart(g, x + pw / 2, y + ph * .26, pw * .10); g.fill(); write(x + pw / 2, y + ph * .56, pw * .86, ph * .34, 100, 34); return c;
}
