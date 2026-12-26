import { ENAMELS, type Enamel } from "../../enamel";
import { decode } from "../../engine/assets";
import { strokes, writable, type Line } from "../../lib/pen";
import { gold, pearl, ready, SHOW } from "../booth/look";

/* The pictures of a heart that somebody makes for somebody else. A photo that travels inside a link is hardly larger than a
   stamp, so it is engraved: one heart-shaped line around the other, like the rings of a beat. Where the photo is dark the
   lines are thick, and its own colours lie underneath. The same lines, made of gold, are what the last picture grows from. */
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const R = .7046, W = 720, H = Math.round(W / R);
/** where the rings begin, and where the heart lands: low, so that no face lies in the middle of them */
export const MID: [number, number] = [.5, .78];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how far a point is from the edge of a heart (after Inigo Quilez). In heights of that heart, below 0 inside */
export function toHeart(x: number, y: number) { x = Math.abs(x); if (y + x > 1) return Math.hypot(x - .25, y - .75) - .35355; const m = .5 * Math.max(x + y, 0); return Math.min(Math.hypot(x, y - 1), Math.hypot(x - m, y - m)) * Math.sign(x - y); }
/** the distance for every point of a picture, in points */
const fields = new Map<string, Float32Array>();
function rings(w: number, h: number) { const k = `${w}x${h}`; let f = fields.get(k); if (!f) { f = new Float32Array(w * h); const s = h * .14, cx = w * MID[0], cy = h * MID[1] + s * .56; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) f[i] = toHeart((x + .5 - cx) / s, (cy - y - .5) / s) * s; if (fields.size > 3) fields.clear(); fields.set(k, f); } return f; }

/** larger without corners */
function grow(src: CanvasImageSource & { width: number; height: number }, w: number, h: number) { let c = sheet(src.width, src.height), g = c.getContext("2d")!; g.drawImage(src, 0, 0); while (c.width * 1.9 < w) { const n = sheet(Math.round(c.width * 1.7), Math.round(c.height * 1.7)); g = n.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, n.width, n.height); c = n; } const o = sheet(w, h); g = o.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingQuality = "high"; const k = Math.max(w / c.width, h / c.height); g.drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k); return o; }
/** light and dark, with a little more difference between things that lie next to each other */
function tones(c: HTMLCanvasElement) {
  const w = c.width, h = c.height, d = c.getContext("2d")!.getImageData(0, 0, w, h), n = sheet(18, 26), q = n.getContext("2d", { willReadFrequently: true })!; q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, 18, 26); const wide = grow(n, w, h).getContext("2d")!.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), p = d.data; const all: number[] = [];
  const lum = (a: Uint8ClampedArray, i: number) => (.3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2]) / 255; for (let i = 0; i < 18 * 26; i++) all.push(lum(q.getImageData(i % 18, Math.floor(i / 18), 1, 1).data, 0)); all.sort((a, b) => a - b); const lo = all[Math.floor(all.length * .04)], hi = Math.max(lo + .25, all[Math.floor(all.length * .97)]);
  for (let i = 0; i < L.length; i++) { const v = lum(p, i * 4), b = lum(wide, i * 4); L[i] = Math.min(1, Math.max(0, (v - lo) / (hi - lo) * .84 + (v - b) * .85 + .08)); } return { d, L };
}
/** a small photo as a coloured engraving */
export async function engraved(pic: Blob, w = W) {
  const h = Math.round(w / R), c = grow((await decode(pic)) as ImageBitmap, w, h), { d, L } = tones(c), p = d.data, D = rings(w, h), S = w / 118;
  for (let i = 0; i < L.length; i++) {
    const f = D[i] / S, a = Math.abs(f - Math.round(f)) * S, dark = 1 - L[i], t = (.10 + .80 * dark * dark * (1.6 - .6 * dark)) * S * .5, on = Math.min(1, Math.max(0, t - a + .5)), k = i * 4;
    for (let j = 0; j < 3; j++) { const v = p[k + j], light = v + (255 - v) * .26 + (j === 0 ? 7 : j === 1 ? 2 : -6), deep = v * .40 + (j === 0 ? 10 : 2); p[k + j] = light + (deep - light) * on * (.62 + .30 * dark); }
  }
  c.getContext("2d")!.putImageData(d, 0, 0); return c;
}
/** the same photo as golden wires: how high they are, and when they grow and when colour comes */
export async function wires(pic: Blob | null, a: string, b: string) {
  const w = 1080, h = 1533, c = sheet(w, h), g = c.getContext("2d")!, D = rings(w, h), S = w / 84, d = g.createImageData(w, h), p = d.data; const L = pic ? tones(grow((await decode(pic)) as ImageBitmap, w, h)).L : null, room = L ? null : signs(a, b, w, h);
  for (let i = 0; i < D.length; i++) { const f = D[i] / S, q = Math.abs(f - Math.round(f)) * S; let t: number; if (L) t = smooth(.06, .95, L[i]) * .86 * S * .5; else { const x = Math.min(i % w, w - (i % w)) / w; t = (D[i] < S * 1.5 ? 0 : .30 + .16 * Math.sin(D[i] * .021)) * S * .5 * smooth(.02, .05, x); } let v = t > .7 && q < t ? Math.sqrt(1 - (q / t) ** 2) * Math.min(1, .45 + t / 4) : 0; if (room) { const r = room[i * 4], clear = room[i * 4 + 1]; v = clear ? r / 255 : v; } p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v * 255; p[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); const mw = 360, mh = 511, m = sheet(mw * 2, mh), M = m.getContext("2d")!, md = M.createImageData(mw * 2, mh), F = rings(mw, mh); let far = 0; for (const v of F) far = Math.max(far, v); const low = -mh * .05;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const k = Math.max(0, (F[y * mw + x] - low) / (far - low)), s = .5 + .5 * Math.sin(x * .045 + Math.sin(y * .031) * 2.2) * Math.sin(y * .038 + 1 + Math.sin(x * .027) * 1.7), at = Math.atan2(y - mh * MID[1], x - mw * .5), spin = .5 + .5 * Math.sin(at * 3 + k * 9); for (const [o, v] of [[x, Math.min(1, k * .93 + spin * .07)], [x + mw, Math.min(1, k * .80 + s * .20)]] as const) { const q = (y * mw * 2 + o) * 4; md.data[q] = md.data[q + 1] = md.data[q + 2] = v * 255; md.data[q + 3] = 255; } }
  M.putImageData(md, 0, 0); return { wire: c, when: m };
}
/** two names written with a golden pen, and the free room around them */
function signs(a: string, b: string, w: number, h: number) {
  const c = sheet(w, h), g = c.getContext("2d", { willReadFrequently: true })!, k = w; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const can = writable(a) && writable(b), draw = (width: number, color: string) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = width; g.lineJoin = g.lineCap = "round";
    if (can) for (const s of names(a, b)) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(w / 2 + x * k, h * .30 - y * k) : g.moveTo(w / 2 + x * k, h * .30 - y * k))); g.stroke(); } else { g.textAlign = "center"; for (const [s, y] of [[a, .22], [b, .37]] as const) { g.font = `400 ${w * .15}px ${SHOW}`; g.strokeText(s, w / 2, h * y, w * .8); g.fillText(s, w / 2, h * y, w * .8); } } };
  draw(74, "#00ff00"); for (let i = 0; i < 8; i++) { const q = (i + .5) / 8, v = Math.round(Math.sqrt(1 - (1 - q) ** 2) * 255); draw(Math.max(1, (can ? 15 : 8) * (1 - q)), `rgb(${v},255,0)`); } return g.getImageData(0, 0, w, h).data;
}
const names = (a: string, b: string) => { const l = (text: string, y: number): Line => ({ text, x: 0, y, size: .34, max: .78, align: "center" }); return strokes([l(a, .07), l(b, -.20)]); };

/* Moments without a photo hang in the frame as a plate of enamel: a pattern that a rose engine turns into the metal, and their title in gold. */
const hex = (e: Enamel, k: number, a = 1) => { const c = e.rgb.map((v) => Math.round(255 * Math.min(1, v * k) ** (1 / 2.2))); return `rgba(${c.join(",")},${a})`; };
function ground(g: CanvasRenderingContext2D, w: number, h: number, e: Enamel, kind: number, y = .42) {
  const cx = w / 2, cy = h * y, f = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * .58); f.addColorStop(0, hex(e, .95)); f.addColorStop(.5, hex(e, .42)); f.addColorStop(1, hex(e, .09)); g.fillStyle = f; g.fillRect(0, 0, w, h); g.lineWidth = w * .0016;
  // lines of light turned into the metal under the glass: every kind is another rose
  const n = [12, 24, 8, 36, 16, 6][kind % 6], deep = [.10, .05, .16, .028, .075, .22][kind % 6], max = Math.hypot(w, h) * .56, step = w * .0135; for (let q = 1; q * step < max; q++) { const r = q * step, wave = (kind % 2 ? Math.PI / n : (Math.PI / n) * .5) * q; g.beginPath(); for (let i = 0; i <= 240; i++) { const t = (i / 240) * Math.PI * 2, s = r * (1 + deep * Math.min(1, r / (w * .3)) * Math.sin(t * n + wave)); i ? g.lineTo(cx + Math.cos(t) * s, cy + Math.sin(t) * s) : g.moveTo(cx + Math.cos(t) * s, cy + Math.sin(t) * s); } g.strokeStyle = hex(e, 2.8, .46 * (1 - r / max) + .10); g.stroke(); }
  const v = g.createLinearGradient(0, 0, w, h); v.addColorStop(0, "#ffffff2b"); v.addColorStop(.32, "#ffffff08"); v.addColorStop(.33, "#ffffff00"); v.addColorStop(1, "#0003"); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
const lines = (g: CanvasRenderingContext2D, text: string, max: number) => { const out: string[] = []; let l = ""; for (const w of text.split(/\s+/)) { const t = l ? `${l} ${w}` : w; if (l && g.measureText(t).width > max) { out.push(l); l = w; } else l = t; } return [...out, l]; };
const border = (g: CanvasRenderingContext2D, w: number, h: number) => { const m = w * .055; g.strokeStyle = gold(g, 0, 0, w, h); g.lineWidth = w * .007; g.beginPath(); g.roundRect(m, m, w - 2 * m, h - 2 * m, w * .05); g.stroke(); g.lineWidth = w * .0022; g.beginPath(); g.roundRect(m * 1.36, m * 1.36, w - 2.72 * m, h - 2.72 * m, w * .036); g.stroke(); for (const [x, y] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) pearl(g, x + (x < w / 2 ? 1 : -1) * w * .0147, y + (y < h / 2 ? 1 : -1) * w * .0147, w * .015); };
const little = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { g.beginPath(); g.moveTo(x, y + s * .55); g.bezierCurveTo(x - s * 1.1, y - s * .15, x - s * .55, y - s * .85, x, y - s * .28); g.bezierCurveTo(x + s * .55, y - s * .85, x + s * 1.1, y - s * .15, x, y + s * .55); g.fill(); };
/** the shadow and the light that make letters stand on the glass */
function raised(g: CanvasRenderingContext2D, draw: () => void, w: number) { g.save(); g.shadowColor = "#0009"; g.shadowBlur = w * .012; g.shadowOffsetY = w * .006; draw(); g.restore(); }
export async function plate(title: string, look: number, kind: number, w = W) {
  await ready(); const h = Math.round(w / R), c = sheet(w, h), g = c.getContext("2d")!, e = ENAMELS[look] ?? ENAMELS[0]; ground(g, w, h, e, kind); border(g, w, h); g.textAlign = "center"; g.textBaseline = "alphabetic"; const words = title.trim() || "Us"; let s = w * .150, l: string[]; for (;;) { g.font = `400 ${s}px ${SHOW}`; l = lines(g, words, w * .74); if ((l.length <= 4 && l.every((q) => g.measureText(q).width <= w * .76)) || s < w * .05) break; s *= .94; }
  const top = h * .44 - ((l.length - 1) * s * 1.06) / 2 + s * .34; g.fillStyle = gold(g, w * .12, top - s, w * .88, top + l.length * s); raised(g, () => l.forEach((q, i) => g.fillText(q, w / 2, top + i * s * 1.06, w * .78)), w); g.fillStyle = gold(g, w * .4, h * .74, w * .6, h * .82); raised(g, () => { little(g, w / 2, h * .775, w * .034); g.fillRect(w * .28, h * .7735, w * .15, w * .0036); g.fillRect(w * .57, h * .7735, w * .15, w * .0036); }, w); return c;
}
/** both names on enamel: hangs in the frame when there is no photo at all */
export async function both(a: string, b: string, look: number, w = W) {
  await ready(); const h = Math.round(w / R), c = sheet(w, h), g = c.getContext("2d")!, e = ENAMELS[look] ?? ENAMELS[0]; ground(g, w, h, e, 3, MID[1] - .02); border(g, w, h); g.fillStyle = g.strokeStyle = gold(g, w * .1, h * .12, w * .9, h * .5); g.textAlign = "center"; g.lineJoin = g.lineCap = "round"; g.lineWidth = w * .012;
  raised(g, () => { if (writable(a) && writable(b)) { g.beginPath(); for (const s of names(a, b)) s.forEach(([x, y], i) => (i ? g.lineTo(w / 2 + x * w, h * .30 - y * w) : g.moveTo(w / 2 + x * w, h * .30 - y * w))); g.stroke(); } else for (const [s, y] of [[a, .22], [b, .37]] as const) { g.font = `400 ${w * .15}px ${SHOW}`; g.fillText(s, w / 2, h * y, w * .8); } }, w);
  g.fillStyle = gold(g, w * .32, h * .66, w * .68, h * .88); raised(g, () => little(g, w / 2, h * MID[1] - w * .02, w * .16), w); return c;
}
/** the small picture in the middle of the heart: the photo, or the first letters of both names */
export async function lid(photo: HTMLCanvasElement | null, a: string, b: string, look: number) {
  await ready(); const w = 768, h = 544, c = sheet(w, h), g = c.getContext("2d")!; if (photo) { const s = photo.width, q = s * (h / w); g.imageSmoothingQuality = "high"; g.drawImage(photo, 0, Math.min(photo.height - q, photo.height * .13), s, q, 0, 0, w, h); return c; }
  const e = ENAMELS[look] ?? ENAMELS[0], one = (s: string) => (Array.from(s.trim())[0] ?? "").toUpperCase(); ground(g, w, h, e, 1, .5); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${h * .46}px ${SHOW}`; g.fillStyle = gold(g, w * .2, h * .2, w * .8, h * .8); raised(g, () => { g.fillText(one(a), w * .30, h * .53); g.fillText(one(b), w * .70, h * .53); little(g, w / 2, h * .52, h * .085); }, w); return c;
}
export const blobOf = (c: HTMLCanvasElement, q = .9) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
