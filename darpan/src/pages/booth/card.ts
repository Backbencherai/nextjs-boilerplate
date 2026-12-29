import type { Texture } from "three";
import { frames, flat, stage } from "../../app/director";
import { us } from "../../content";
import { random } from "../../lib/random";
import { sheet } from "../../world/frame";
import { Looks } from "../../world/looks";
import { canvas, day, gold, HAND, head, put, ready, sign, TEXT, WINE } from "../draw";

/* What the mirror saw, and the instant photo it turns into. */
/** the mirror stands on a phone and lies on a computer */
export const SHAPE = { tall: .75, wide: 1.36 };
/** cuts the middle out of the camera picture, or out of a photo */
export function cut(src: HTMLVideoElement | ImageBitmap | HTMLImageElement | HTMLCanvasElement, flip: boolean, wide: boolean) {
  const R = wide ? SHAPE.wide : SHAPE.tall, W = wide ? 1500 : 1110, H = Math.round(W / R), [sw, sh] = src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.width, src.height], [c, g] = canvas(W, H), w = Math.min(sw, sh * R), h = w / R; if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); return c;
}
let looks: Looks | null = null;
/** the mirror itself. There is only one, and it lives where everything else is drawn */
export const glass = () => (flat.value || !stage || !frames ? null : (looks ??= new Looks(stage.gl, frames.hall.grain)));
/** what the mirror makes of a picture */
export function seen(c: HTMLCanvasElement, look: number, many = 31): HTMLCanvasElement {
  const m = glass(); if (m) { const t: Texture = sheet(c), out = m.still(t, c.width, c.height, look, 2.4, many); t.dispose(); return out; } if (look !== 1) return c;
  // no chip that could do it: at least the silver is old
  const [o, g] = canvas(c.width, c.height); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, o.width, o.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const l = p[i] * .2126 + p[i + 1] * .7152 + p[i + 2] * .0722; p[i] = (l * .8 + p[i] * .2) * 1.04; p[i + 1] = l * .8 + p[i + 1] * .2; p[i + 2] = (l * .8 + p[i + 2] * .2) * .92; } g.putImageData(d, 0, 0); return o;
}
/** what a mirror sees in a dark hall: a hundred lights, far behind */
export function dim(wide: boolean) {
  const R = wide ? SHAPE.wide : SHAPE.tall, W = wide ? 1040 : 780, H = Math.round(W / R), [c, g] = canvas(W, H), r = random(11), f = g.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .5, Math.max(W, H) * .8); f.addColorStop(0, "#5a4124"); f.addColorStop(.45, "#33261a"); f.addColorStop(1, "#120d0a"); g.fillStyle = f; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
  // flames that are out of focus are round
  for (let i = 0; i < 120; i++) { const row = Math.floor(r() * 5), x = r() * W, y = H * (.16 + row * .155 + (r() - .5) * .07), s = (9 + 30 * r() * r()) * (wide ? 1 : .95), a = .05 + .20 * r() * r(), o = g.createRadialGradient(x, y, 0, x, y, s); o.addColorStop(0, `rgba(255,${176 + 40 * r()},${70 + 50 * r()},${a})`); o.addColorStop(.86, `rgba(255,170,70,${a * 1.25})`); o.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = o; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over"; return { c, g, W, H };
}
/** nobody stands in front of it yet: old silver, and something breathed onto the glass */
export async function empty(wide: boolean): Promise<HTMLCanvasElement> {
  await ready(); const { c, W, H } = dim(wide), o = seen(c, 1), q = o.getContext("2d")!; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `400 ${wide ? 104 : 96}px ${HAND}`; q.shadowColor = "rgba(255,190,90,.9)"; q.fillStyle = "#fff3d2"; for (const b of [46, 14]) { q.shadowBlur = b; q.fillText("Come closer.", W / 2, H * .47); } return o;
}
export type Pics = HTMLCanvasElement[];
export const both = () => `${us.her} and ${us.from}`;
/** an instant photo: white paper, and room for words. Three of them share one sheet, and the words get the fourth place */
export async function onPaper(pics: Pics, text: string, at: number): Promise<HTMLCanvasElement> {
  await ready(); const many = pics.length > 1, r = pics[0].width / pics[0].height, wide = r > 1, m = many ? 46 : 62, gap = many ? 30 : 0, pw = many ? (wide ? 900 : 700) : wide ? 1500 : 1110, ph = Math.round(pw / r), foot = many ? 0 : wide ? 210 : 268, W = m * 2 + (many ? 2 * pw + gap : pw), H = m + (many ? 2 * ph + gap + m : ph + foot), [c, g] = canvas(W, H), f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fffdf7"); f.addColorStop(.6, "#fbf5e8"); f.addColorStop(1, "#f1e6d0"); g.fillStyle = f; g.fillRect(0, 0, W, H);
  const show = (p: CanvasImageSource, x: number, y: number) => { g.fillStyle = gold(g, x, y, x + pw, y + ph); g.fillRect(x - 5, y - 5, pw + 10, ph + 10); g.drawImage(p, x, y, pw, ph); }, write = (x: number, y: number, w: number, h: number, s: number, d: number, low = 0) => { const t = head(g, text || both(), w, h, s, `400 #px ${HAND}`, 1.12); g.fillStyle = "#6d1218"; put(g, t, x, y); g.fillStyle = "#9a7d5a"; g.font = `500 ${d}px ${TEXT}`; g.fillText(day(at), x, low || y + Math.max(t.h, s) / 2 + d * 2.1); };
  if (!many) { show(pics[0], m, m); write(W / 2, m + ph + foot * .37, W - m * 2.2, foot * .54, 94, 30, m + ph + foot * .87); return c; }
  pics.slice(0, 3).forEach((p, i) => show(p, m + (i % 2) * (pw + gap), m + Math.floor(i / 2) * (ph + gap))); const x = m + pw + gap, y = m + ph + gap; g.strokeStyle = WINE; g.lineWidth = 2; g.strokeRect(x, y, pw, ph); g.strokeStyle = gold(g, x, y, x + pw, y + ph); g.lineWidth = 6; g.strokeRect(x + 12, y + 12, pw - 24, ph - 24); sign(g, x + pw / 2, y + ph * .24, pw * .085); write(x + pw / 2, y + ph * .56, pw * .80, ph * .36, 108, 34); return c;
}
