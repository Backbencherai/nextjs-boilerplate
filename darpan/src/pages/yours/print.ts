import { decode } from "../../engine/assets";
import { random } from "../../lib/random";
import { canvas, HAND, head, penned, ready, type G } from "../draw";
import { SHAPE } from "./site";

/* Pictures for somebody who has only brought words, or only small photos. A dark hall, far away and out of focus, and in front of
   it somebody has written into the air with a burning light, while the camera kept its eye open. */

/** what glimmers in the dark, in each of the four halls: the air, and three kinds of lights */
const AIR: { near: string; far: string; lights: [number, number, number][] }[] = [
  { near: "#5a2016", far: "#150505", lights: [[255, 176, 78], [255, 132, 52], [226, 60, 58]] },
  { near: "#0f4a50", far: "#030f12", lights: [[255, 190, 96], [70, 196, 184], [40, 138, 158]] },
  { near: "#1d2c70", far: "#05071a", lights: [[255, 190, 100], [104, 136, 255], [178, 134, 255]] },
  { near: "#7a2a4a", far: "#1c0710", lights: [[255, 190, 116], [255, 126, 160], [255, 168, 150]] },
];
const W = 720, H = Math.round(W / SHAPE);
/** flames that are out of focus are round */
function dark(hall: number, seed: number, w = W, h = H): [HTMLCanvasElement, G] {
  const [c, g] = canvas(w, h), r = random(seed * 7 + 3), a = AIR[hall] ?? AIR[0], u = Math.min(w, h) / 720, f = g.createRadialGradient(w * .5, h * .47, 0, w * .5, h * .47, Math.max(w, h) * .74); f.addColorStop(0, a.near); f.addColorStop(1, a.far); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 78; i++) { const x = r() * w, y = h * r(), s = (9 + 44 * r() ** 2) * u, [R, G_, B] = a.lights[Math.floor(r() * 3)], k = .04 + .20 * r() ** 2, o = g.createRadialGradient(x, y, 0, x, y, s); o.addColorStop(0, `rgba(${R},${G_},${B},${k})`); o.addColorStop(.84, `rgba(${R},${G_},${B},${k * 1.3})`); o.addColorStop(1, `rgba(${R},${G_},${B},0)`); g.fillStyle = o; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over"; const v = g.createRadialGradient(w * .5, h * .47, Math.min(w, h) * .30, w * .5, h * .5, Math.max(w, h) * .74); v.addColorStop(0, "rgba(6,2,2,.36)"); v.addColorStop(1, "rgba(4,1,1,.62)"); g.fillStyle = v; g.fillRect(0, 0, w, h); return [c, g];
}
/** draw: the way of the light, in the colour and the thickness it is given (in parts of one step of the pen) */
function burn(c: HTMLCanvasElement, g: G, seed: number, step: number, draw: (g: G, colour: string, more: number) => void) {
  const { width: w, height: h } = c, [m, k] = canvas(w, h), r = random(seed); draw(k, "#fff", 0); const d = k.getImageData(0, 0, w, h).data, on: number[] = []; for (let i = 0; i < w * h; i += 3) if (d[i * 4 + 3] > 200) on.push(i);
  g.save(); g.globalCompositeOperation = "lighter";
  // the air around it glows. Far away first, then closer and closer
  for (const [b, a, q] of [[2.4, .34, "255,120,30"], [1.0, .50, "255,150,56"], [.40, .85, "255,190,92"]] as const) { g.save(); g.shadowColor = `rgba(${q},${a})`; g.shadowBlur = step * b; g.shadowOffsetX = w * 2; g.drawImage(m, -w * 2, 0); if (b > 2) g.drawImage(m, -w * 2, 0); g.restore(); }
  // and it throws sparks, like everything that burns
  g.lineCap = "round"; for (let i = 0, n = on.length ? 190 : 0; i < n; i++) { const p = on[Math.floor(r() * on.length)], x = p % w, y = Math.floor(p / w), a = r() * 6.283, l = step * (.10 + .75 * r() ** 3), f = r() ** 1.5; g.strokeStyle = `rgba(255,${Math.round(150 + 90 * f)},${Math.round(60 + 130 * f)},${(.20 + .75 * f).toFixed(2)})`; g.lineWidth = step * (.008 + .012 * r()); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .6, y + Math.sin(a) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l + l * .30); g.stroke(); if (f > .7) { g.fillStyle = "rgba(255,240,200,.9)"; g.beginPath(); g.arc(x + Math.cos(a) * l, y + Math.sin(a) * l + l * .30, step * .013, 0, 7); g.fill(); } }
  g.restore(); draw(g, "#ffd488", 1); draw(g, "#fffaea", 0); return c;
}
/** words around a middle, as large as they can be */
function write(g: G, text: string, x: number, y: number, w: number, h: number, top: number, colour: string, more: number) { const t = head(g, text || " ", w, h, top, `400 #px ${HAND}`, 1.02); g.save(); g.textAlign = "center"; g.font = t.f; g.fillStyle = g.strokeStyle = colour; g.lineJoin = g.lineCap = "round"; g.lineWidth = t.s * (.012 + .030 * more); const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .28; t.l.forEach((l, i) => { g.fillText(l, x, y0 + i * t.lh); g.strokeText(l, x, y0 + i * t.lh); }); g.restore(); return t; }
const loaded = (text: string) => document.fonts.load(`400 60px "La Belle Aurore"`, text).catch(() => {});

/** a few words, written with light */
export async function worded(text: string, hall: number, seed = 5) { await Promise.all([ready(), loaded(text)]); const [c, g] = dark(hall, seed), y = H * .47, size = write(canvas(8, 8)[1], text, 0, 0, W * .72, H * .40, 210, "#000", 0).s; return burn(c, g, seed, size, (q, colour, more) => write(q, text, W / 2, y, W * .72, H * .40, 210, colour, more)); }
/** both names, and a heart between them */
export async function pair(a: string, b: string, hall: number) {
  await Promise.all([ready(), loaded(a + b)]); const [c, g] = dark(hall, 17), m = H * .47, box = [W * .74, H * .17, 190] as const, q0 = canvas(8, 8)[1], s = Math.min(write(q0, a, 0, 0, box[0], box[1], box[2], "#000", 0).s, write(q0, b, 0, 0, box[0], box[1], box[2], "#000", 0).s);
  return burn(c, g, 8, s, (q, colour, more) => { write(q, a, W / 2, m - H * .175, box[0], box[1], s, colour, more); write(q, b, W / 2, m + H * .175, box[0], box[1], s, colour, more); q.save(); q.strokeStyle = colour; q.lineJoin = q.lineCap = "round"; q.lineWidth = s * (.034 + .026 * more); penned(q, W / 2, m + 4, W * .052); q.restore(); });
}
/** a heart in one line */
export async function love(hall: number) { await ready(); const [c, g] = dark(hall, 23); return burn(c, g, 21, 200, (q, colour, more) => { q.save(); q.strokeStyle = colour; q.lineJoin = q.lineCap = "round"; q.lineWidth = 11 + 6 * more; penned(q, W / 2, H * .48, W * .25); q.restore(); }); }

/** a small photo, large again. In small steps it stays smooth; then the edges come back, and a little grain hides the rest */
export async function smooth(b: Blob, w = W): Promise<HTMLCanvasElement> {
  const im = await decode(b), h = Math.round((w * im.height) / im.width); let src: CanvasImageSource = im, sw = im.width;
  while (sw * 1.6 < w) { const k = sw * 1.5, [c, g] = canvas(k, (k * im.height) / im.width); g.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; }
  const [c, g] = canvas(w, h), [, k] = canvas(w, h), n = Math.max(24, im.width * .42), [t, q] = canvas(n, (n * im.height) / im.width); g.drawImage(src, 0, 0, w, h); q.drawImage(c, 0, 0, t.width, t.height); k.drawImage(t, 0, 0, w, h); if ("close" in im) im.close();
  const x = g.getImageData(0, 0, w, h), y = k.getImageData(0, 0, w, h).data, d = x.data, r = random(4); for (let i = 0; i < d.length; i += 4) { const z = (r() - .5) * 7; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + (d[i + j] - y[i + j]) * .62 + z; } g.putImageData(x, 0, 0); return c;
}
export const blobOf = (c: HTMLCanvasElement, q = .92) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
