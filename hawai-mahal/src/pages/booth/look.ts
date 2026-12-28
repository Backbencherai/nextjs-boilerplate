import { balloon, sky } from "../../app/camera";
import { us } from "../../content";
import { day, FRAMES, HAND, head, lines, paper, rail, ready, SHOW, TEXT, windowAt } from "../draw";
import type { Hue } from "../parts";

/* What the camera saw, cut to the shape of our window, and everything it can turn into. */
const F = FRAMES.tall;
/** width by height of the opening */
export const R = (F.hole[2] * F.w) / (F.hole[3] * F.h); const W = 1080, H = Math.round(W / R);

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
  look("As it is", "conic-gradient(from 200deg,#ffc53d,#f7468a,#7a5cf0,#2f86e4,#12a39c,#ffc53d)"), look("Evening sun", "linear-gradient(135deg,#ffe7a8,#ff9d4d 60%,#c04f3a)", ["sepia", .34], ["saturate", 1.42], ["hue-rotate", -8], ["brightness", 1.04]),
  look("Pink sky", "linear-gradient(135deg,#ffe3ee,#ff8fb3 60%,#a95bc4)", ["sepia", .20], ["hue-rotate", -17], ["saturate", 1.18], ["brightness", 1.07]), look("Old film", "linear-gradient(135deg,#fff,#a9a5a0 55%,#2a2828)", ["grayscale", 1], ["contrast", 1.10], ["brightness", 1.04]),
];
/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap | HTMLImageElement, flip = false, k = 0) {
  const [sw, sh] = src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.width, src.height], [c, g] = paper(W, H), w = Math.min(sw, sh * R), h = w / R; if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  const m = LOOKS[k].m; if (m) { const d = g.getImageData(0, 0, W, H), p = d.data, o = [m[3] * 255, m[7] * 255, m[11] * 255]; for (let i = 0; i < p.length; i += 4) { const [a, b, q] = [p[i], p[i + 1], p[i + 2]]; p[i] = m[0] * a + m[1] * b + m[2] * q + o[0]; p[i + 1] = m[4] * a + m[5] * b + m[6] * q + o[1]; p[i + 2] = m[8] * a + m[9] * b + m[10] * q + o[2]; } g.putImageData(d, 0, 0); } return c;
}
export type Pics = CanvasImageSource[];
export const both = () => `${us.her} and ${us.from}`;

/** one picture in its window. Three of them are a palace of their own, and balloons hold it */
export async function inWindow(pics: Pics, text: string, at: number, hue: Hue): Promise<HTMLCanvasElement> {
  await ready(); if (pics.length < 2) { const [c, g] = paper(F.w, F.h); await windowAt(g, "tall", hue, 0, 0, F.w, (x, y, w, h) => g.drawImage(pics[0], x, y, w, h), text || both()); return c; }
  const V = 1500, U = 2150, w = 706, h = (w * F.h) / F.w, [c, g] = paper(V, U), s = await sky("day", [.33, .02, .243, .82], V), X = (V - w) / 2, top = 118, low = top + h + 66; g.drawImage(s, 0, 0, V, U);
  // two bunches, tied to the lower roof
  const tie = [[196, low - 60], [V - 196, low - 60]] as const, C = ["#E4173A", "#FFAA1F", "#FF86B4", "#12A39C", "#F7468A", "#2F86E4", "#FF7322", "#F23A5C"], B = await Promise.all(C.map((q) => balloon(q, 420)));
  [[[150, 300, 0], [288, 176, 1], [92, 122, 2], [226, 420, 3], [66, 470, 4]], [[1350, 316, 5], [1216, 190, 6], [1412, 128, 7], [1280, 436, 2], [1436, 486, 1]]].forEach((side, k) => { g.strokeStyle = "#fff8e8"; g.lineWidth = 2.4; for (const [x, y] of side) { g.beginPath(); g.moveTo(x, y + 104); g.quadraticCurveTo(x + (tie[k][0] - x) * .30, y + (tie[k][1] - y) * .62, tie[k][0], tie[k][1]); g.stroke(); } for (const [x, y, q] of [...side].reverse()) { const b = B[q]; if (b) g.drawImage(b, x - 88, y - 110, 176, 220); else { g.fillStyle = C[q]; g.beginPath(); g.ellipse(x, y, 76, 94, 0, 0, 7); g.fill(); } } });
  const put = async (i: number, x: number, y: number, t: string) => { await windowAt(g, "tall", hue, x, y, w, (a, b, p, q) => g.drawImage(pics[i], a, b, p, q), t); }; await rail(g, hue, X - 22, top - 58, w + 44, 62); g.save(); g.shadowColor = "#10204a77"; g.shadowBlur = 50; g.shadowOffsetY = 16; g.fillStyle = "#f3e6d8"; g.fillRect(X, top, w, h); g.fillRect((V - 2 * w) / 2, low, 2 * w, h); g.restore();
  await put(0, X, top, text || both()); await rail(g, hue, 14, low - 66, V - 28, 68); await put(1, V / 2 - w, low, day(at)); await put(2, V / 2, low, "Hawai Mahal"); return c;
}
/** an instant photo: white paper, and room for words. Three of them come on one strip */
export async function onPaper(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const n = pics.length, m = n > 1 ? 54 : 62, gap = 34, pw = n > 1 ? 640 : W, ph = pw / R, foot = n > 1 ? 200 : 236, [c, g] = paper(m * 2 + pw * n + gap * (n - 1), m + ph + foot), w = c.width, f = g.createLinearGradient(0, 0, w, c.height); f.addColorStop(0, "#fffefa"); f.addColorStop(1, "#f5eee2"); g.fillStyle = f; g.fillRect(0, 0, w, c.height);
  pics.forEach((p, i) => { const x = m + i * (pw + gap); g.drawImage(p, x, m, pw, ph); g.strokeStyle = "#0000002a"; g.lineWidth = 2; g.strokeRect(x, m, pw, ph); }); const t = head(g, text || both(), w - m * 2.4, 120, n > 1 ? 88 : 96, `400 #px ${HAND}`, 1.02); g.fillStyle = "#1b2f66"; lines(g, t, w / 2, m + ph + foot * .37); g.fillStyle = "#6d7690"; g.font = `500 33px ${TEXT}`; g.fillText(`${day(at)}, above the clouds`, w / 2, c.height - 44); return c;
}
export { SHOW };
