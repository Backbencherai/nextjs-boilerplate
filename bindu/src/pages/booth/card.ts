import type { Texture } from "three";
import { flat, stage, table } from "../../app/director";
import { us } from "../../content";
import { levels, Looks } from "../../world/looks";
import { drawn } from "../../world/things";
import { ball, block, C, canvas, day, HAND, head, INK, paper, put, ready, rnd, SOFT, TEXT, type Fit, type G } from "../draw";

/* What the camera saw, and the paper it ends up on. */
/** it stands on a phone and lies on a computer */
export const SHAPE = { tall: .75, wide: 4 / 3 };
/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap | HTMLImageElement | HTMLCanvasElement, flip: boolean, wide: boolean) {
  const R = wide ? SHAPE.wide : SHAPE.tall, W = wide ? 1480 : 1110, H = Math.round(W / R), [sw, sh] = src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.width, src.height], [c, g] = canvas(W, H), w = Math.min(sw, sh * R), h = w / R; if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); return c;
}
let looks: Looks | null = null;
/** there is only one, and it lives where everything else is drawn */
export const eye = () => (flat.value || !stage || !table ? null : (looks ??= new Looks(stage.gl, table.shared.uGrain.value as Texture)));
/** a picture with one of the five looks. many: how many printed dots fit next to each other */
export function seen(c: HTMLCanvasElement, look: number, many = 92, lev = levels(c), soft?: number): HTMLCanvasElement {
  const e = eye(); if (e) { const t = drawn(c.width, c.height, (g) => g.drawImage(c, 0, 0)), out = e.still(t, c.width, c.height, look, many, lev, soft); t.dispose(); return out; } if (!look) return c;
  // no chip that could do it: then one dot after the other, by hand
  const [o, g] = canvas(c.width, c.height); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, o.width, o.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const a = p[i], b = p[i + 1], q = p[i + 2], l = a * .2126 + b * .7152 + q * .0722; if (look === 1) { p[i] = 22 + (l * .16 + a * .84) * .93; p[i + 1] = 19 + (l * .16 + b * .84) * .90; p[i + 2] = 25 + (l * .16 + q * .84) * .80; } else { const m = Math.max(a, b, q), n = Math.min(a, b, q), r = a >= m && m - n > m * .52 && Math.abs(b - q) < (m - n) * .24 ? 1 : 0; p[i] = r ? a * 1.05 : l; p[i + 1] = r ? b * .5 : l * .99; p[i + 2] = r ? q * .5 : l * .965; } } g.putImageData(d, 0, 0); return o;
}
/** nobody has looked into it yet, and there is no photo either: a big round lens */
export function lens(w: number, h: number) { const [c, g] = canvas(w, h), m = Math.min(w, h), r = rnd(4); g.fillStyle = C.turmeric; g.fillRect(0, 0, w, h); const ring = (k: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, m * k, 0, 7); g.fill(); }; ring(.46, C.cream); ring(.43, C.indigo); for (let i = 0; i < 24; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate((i * Math.PI) / 12); block(g, "drop", 0, -m * .345, m * .07, 0, C.lemon); g.restore(); } ring(.335, C.cream); ring(.31, C.teal); ring(.20, "#0b3c46"); ring(.10, "#06222b"); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(w / 2 - m * .10, h / 2 - m * .12, m * .055, m * .035, -.7, 0, 7); g.fill(); void r; return c; }
export type Pics = HTMLCanvasElement[];
export const both = () => `${us.her} and ${us.from}`;
/** writes it, and sets the full stop at its end in red lacquer */
export function signed(g: G, text: string, x: number, y: number, w: number, h: number, size: number, color = INK, face = `400 #px ${HAND}`): Fit {
  const words = text.trim().replace(/[.\s]+$/, ""), stop = !/[!?…]$/.test(words), t = head(g, words, w - (stop ? size * .4 : 0), h, size, face, 1.12), dx = stop ? t.s * .13 : 0; g.fillStyle = color; put(g, t, x - dx, y); if (stop) { const last = t.l[t.l.length - 1], y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34 + (t.l.length - 1) * t.lh, r = t.s * .115; ball(g, x - dx + g.measureText(last).width / 2 + r * 1.75, y0 - r * .8, r); } return t;
}
/** how they lie on the paper: one; a strip of three; four of them */
export async function onPaper(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const n = pics.length, r = pics[0].width / pics[0].height, lies = r > 1, edge = async (g: G, W: number, H: number) => { await paper(g, 0, 0, W, H, "#fffdf6", 1.5); g.strokeStyle = "rgba(90,54,30,.10)"; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2); };
  const show = (g: G, p: CanvasImageSource, x: number, y: number, w: number, h: number) => { g.drawImage(p, x, y, w, h); g.strokeStyle = "rgba(60,30,14,.24)"; g.lineWidth = 2; g.strokeRect(x, y, w, h); }, date = (g: G, x: number, y: number, s: number) => { g.fillStyle = SOFT; g.font = `600 ${s}px ${TEXT}`; g.fillText(day(at), x, y); };
  if (n === 1) { const m = 62, pw = lies ? 1480 : 1110, ph = Math.round(pw / r), foot = lies ? 216 : 276, [c, g] = canvas(pw + 2 * m, m + ph + foot); await edge(g, c.width, c.height); show(g, pics[0], m, m, pw, ph); signed(g, text || both(), c.width / 2, m + ph + foot * .41, pw * .94, foot * .52, lies ? 84 : 92); date(g, c.width / 2, m + ph + foot * .86, 30); return c; }
  if (n === 3) {
    // a strip: three pictures, and between them a row of small dots
    const m = 46, pw = lies ? 900 : 720, ph = Math.round(pw / r), gap = 52, foot = 300, [c, g] = canvas(pw + 2 * m, m + 3 * ph + 2 * gap + foot); await edge(g, c.width, c.height); pics.forEach((p, i) => { const y = m + i * (ph + gap); show(g, p, m, y, pw, ph); if (i < 2) for (let k = 0; k < 19; k++) { g.fillStyle = [C.turmeric, C.teal, C.indigo][k % 3]; g.beginPath(); g.arc(m + (pw * (k + .5)) / 19, y + ph + gap / 2, 7, 0, 7); g.fill(); } }); const y = m + 3 * ph + 2 * gap; signed(g, text || both(), c.width / 2, y + foot * .42, pw * .92, foot * .46, 84); date(g, c.width / 2, y + foot * .80, 28); return c;
  }
  const m = 46, gap = 26, pw = lies ? 840 : 660, ph = Math.round(pw / r), foot = 262, [c, g] = canvas(2 * m + 2 * pw + gap, m + 2 * ph + gap + foot); await edge(g, c.width, c.height); pics.forEach((p, i) => show(g, p, m + (i % 2) * (pw + gap), m + Math.floor(i / 2) * (ph + gap), pw, ph)); const y = m + 2 * ph + gap; signed(g, text || both(), c.width / 2, y + foot * .42, 2 * pw * .92, foot * .48, 96); date(g, c.width / 2, y + foot * .83, 30); return c;
}
