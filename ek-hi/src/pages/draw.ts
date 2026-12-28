import { decode, file } from "../engine/assets";
import { DYE, type Dye } from "../world/cloth";
import { heart } from "../world/faces";
export { heart };
export { stampPath } from "./stamp";

/* What is needed again and again when something is drawn on paper: letters, woven borders, tiles, and the two that lean on
   each other. */
export type G = CanvasRenderingContext2D;
export type Paint = (x: number, y: number, w: number, h: number) => void;
export const SHOW = "Rozha, Georgia, serif", TEXT = 'Mukta, "Noto Sans Devanagari", system-ui, sans-serif', HAND = 'Hand, "Segoe Print", cursive';
let fonts: Promise<unknown> | null = null;
/** letters have to be there before anything is drawn with them */
export const ready = () => (fonts ??= Promise.all(["400 60px Rozha", "400 60px Hand", "400 30px Mukta", "500 30px Mukta", "600 30px Mukta", "700 30px Mukta"].flatMap((f) => [document.fonts.load(f, "Aa\u201c").catch(() => null), document.fonts.load(f, "\u090f\u0915").catch(() => null)])));
export const toBlob = (c: HTMLCanvasElement, q = .93) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export function paper(w: number, h: number): [HTMLCanvasElement, G] { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.textAlign = "center"; return [c, g]; }

export const wrap = (g: G, text: string, w: number) => { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (row && g.measureText(n).width > w) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; };
/** the biggest size at which a text fits its field, in lines of about the same length. Every sentence gets a line of its own when that hardly makes it smaller. face: a font with # where the size goes */
export function head(g: G, text: string, w: number, h: number, top: number, face = `400 #px ${SHOW}`, lh = 1.1) {
  const pen = (s: number) => { g.font = face.replace("#", s.toFixed(1)); }, fits = (l: string[], s: number) => l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w), give = (l: string[], s: number) => ({ s, l, h: l.length * s * lh, lh: s * lh, f: face.replace("#", s.toFixed(1)) }), step = Math.max(.6, top * .015), said = text.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((q) => q.trim()) ?? [];
  for (let s = top; s > 12; s -= step) { pen(s); let l = wrap(g, text, w); if (!fits(l, s)) continue; if (l.length > 1 && said.length > 1 && said.join(" ") === text) { for (let q = s; q > s * .74; q -= step) { pen(q); if (fits(said, q)) return give(said, q); } pen(s); } for (let q = w * .5; q < w; q += w * .03) { const e = wrap(g, text, q); if (e.length === l.length && fits(e, s)) { l = e; break; } } return give(l, s); }
  return give(wrap(g, text, w), 12);
}
/** writes these lines around a middle (y) */
export function lines(g: G, t: ReturnType<typeof head>, x: number, y: number) { g.font = t.f; const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.lh)); }
/** the lines one finds on money: a rose of many waves */
export function rose(g: G, x: number, y: number, r: number, n: number, k: number, deep: number, colour: string, a = .5, w = 1) { g.save(); g.strokeStyle = colour; g.globalAlpha = a; g.lineWidth = w; for (let j = 0; j < n; j++) { g.beginPath(); for (let i = 0; i <= 360; i++) { const t = (i / 360) * Math.PI * 2, q = r * (1 - deep * .5 + deep * .5 * Math.sin(k * t + (j / n) * Math.PI * 2)) * (.62 + .38 * (j / n)); g[i ? "lineTo" : "moveTo"](x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); g.stroke(); } g.restore(); }
/** letters around a circle. mid: where their middle is; flip: they stand on the inside, below */
export function round(g: G, text: string, mid: number, R: number, flip = false, wide = 2.4) { const L = [...text], ww = L.map((q) => g.measureText(q).width + wide), s = flip ? -1 : 1, all = ww.reduce((a, q) => a + q, 0); let a = mid - (s * all) / 2 / R; L.forEach((q, i) => { a += (s * ww[i]) / 2 / R; g.save(); g.rotate(a); g.translate(0, -R); if (flip) g.rotate(Math.PI); g.fillText(q, 0, 0); g.restore(); a += (s * ww[i]) / 2 / R; }); }

/* Woven out of small tiles, all around something. */
export type Yarn = [Dye, Dye, Dye, Dye];
let lit: HTMLCanvasElement | null = null;
/** the light on one small tile that lies there: dark where the one before rests on it, bright along its upper edge */
const light = () => { if (lit) return lit; const [c, k] = paper(32, 32); let G = k.createLinearGradient(0, 0, 32, 0); for (const [a, q] of [[0, "rgba(28,0,12,.55)"], [.13, "rgba(28,0,12,.20)"], [.42, "rgba(28,0,12,0)"], [.62, "rgba(255,255,255,0)"], [.86, "rgba(255,255,255,.17)"], [.93, "rgba(255,255,255,.50)"], [1, "rgba(255,255,255,.12)"]] as const) G.addColorStop(a, q); k.fillStyle = G; k.fillRect(0, 0, 32, 32); G = k.createLinearGradient(0, 0, 0, 32); for (const [a, q] of [[0, "rgba(28,0,12,.40)"], [.10, "rgba(255,255,255,.12)"], [.2, "rgba(255,255,255,0)"], [.86, "rgba(28,0,12,0)"], [1, "rgba(28,0,12,.44)"]] as const) G.addColorStop(a, q); k.fillStyle = G; k.fillRect(0, 0, 32, 32); return (lit = c); };
/** a border n tiles wide just inside this rectangle. cell: about how large a tile is. Gives how wide it became */
export function weave(g: G, x: number, y: number, w: number, h: number, cell: number, c: Yarn, n = 7) {
  const nx = Math.round(w / cell) | 1, ny = Math.round(h / cell) | 1, dx = w / nx, dy = h / ny, [A, B, C, D] = c.map((q) => DYE[q]), cx = (nx - 1) / 2, cy = (ny - 1) / 2, L = light(); g.save();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const r = Math.min(i, j, nx - 1 - i, ny - 1 - j); if (r >= n) { i = nx - 1 - n; continue; } const top = r === j || r === ny - 1 - j, s = Math.abs(top ? i - cx : j - cy), mid = (n - 1) / 2, m = Math.abs(((s + 4) % 8) - 4) + Math.abs(r - mid); let col = r === 0 || r === n - 1 ? (s % 2 ? B : A) : m < .6 ? D : m < 1.6 ? C : m < 2.6 ? D : m < 3.6 ? B : A;
    // the corners are one tile each
    if (Math.min(i, nx - 1 - i) < n && Math.min(j, ny - 1 - j) < n) { const u = Math.min(i, nx - 1 - i) - mid, v = Math.min(j, ny - 1 - j) - mid, q = Math.abs(u) + Math.abs(v); col = q < .6 ? D : q < 1.6 ? C : q < 2.6 ? D : q < 3.6 ? B : q < 4.6 ? D : A; }
    g.fillStyle = col; g.fillRect(x + i * dx, y + j * dy, dx + .5, dy + .5); g.drawImage(L, x + i * dx, y + j * dy, dx, dy); const luck = (((i * 73 + j * 151) * 7919) % 101) / 101 - .5; g.fillStyle = luck > 0 ? `rgba(255,255,255,${luck * .14})` : `rgba(20,0,10,${-luck * .2})`; g.fillRect(x + i * dx, y + j * dy, dx, dy);
  }
  const W = n * dx, H = n * dy; g.strokeStyle = "rgba(40,6,18,.30)"; g.lineWidth = Math.max(1, dx * .12); g.strokeRect(x + W, y + H, w - 2 * W, h - 2 * H); g.restore(); return W;
}
const cells = new Map<string, HTMLCanvasElement>();
/** the light on many small tiles that lie there */
function lying(g: G, x: number, y: number, w: number, h: number, nx: number, ny: number, k = 1) { const cw = Math.max(3, Math.round((w / nx) * g.getTransform().a)), ch = Math.max(3, Math.round((h / ny) * g.getTransform().d)), key = `${cw}/${ch}`; let c = cells.get(key); if (!c) { const [n, q] = paper(cw, ch); q.drawImage(light(), 0, 0, cw, ch); cells.set(key, (c = n)); } const p = g.createPattern(c, "repeat")!; p.setTransform(new DOMMatrix().translate(x, y).scale(w / nx / cw, h / ny / ch)); g.save(); g.globalAlpha = k; g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); }
/** no two tiles have quite the same colour */
function luck(g: G, x: number, y: number, w: number, h: number, nx: number, ny: number, k = .16) { const [c, q] = paper(nx, ny), d = q.createImageData(nx, ny); for (let i = 0; i < nx * ny; i++) { const v = (((i * 7919 + Math.floor(i / nx) * 151) % 1009) / 1009 - .5) * 2, o = i * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v > 0 ? 255 : 20; d.data[o + 3] = Math.abs(v) * 255 * k * (v > 0 ? .6 : 1); } q.putImageData(d, 0, 0); g.save(); g.imageSmoothingEnabled = false; g.drawImage(c, x, y, w, h); g.restore(); }
/** a picture out of tiles that lie there, nx by ny of them. cut: which part of it (parts of 1). flat: how much a tile has only one colour */
export function mosaic(g: G, im: CanvasImageSource & { width: number | SVGAnimatedLength; height: number | SVGAnimatedLength }, cut: [number, number, number, number], x: number, y: number, w: number, h: number, nx: number, ny: number, flat = .5) {
  const W = im.width as number, H = im.height as number, from = [cut[0] * W, cut[1] * H, cut[2] * W, cut[3] * H] as const; g.drawImage(im, ...from, x, y, w, h); const [c, q] = paper(nx, ny); q.drawImage(im, ...from, 0, 0, nx, ny); g.save(); g.globalAlpha = flat; g.imageSmoothingEnabled = false; g.drawImage(c, x, y, w, h); g.restore(); luck(g, x, y, w, h, nx, ny, .10); lying(g, x, y, w, h, nx, ny, .60); g.save(); g.globalCompositeOperation = "soft-light"; g.fillStyle = "rgba(255,255,255,.38)"; g.fillRect(x, y, w, h); g.restore();
}
/** a strip of tiles with words on it */
export function strip(g: G, x: number, y: number, w: number, h: number, cell: number, colour: Dye, text: string, o: { size?: number; ink?: string; font?: string; sub?: string; /** how large that is */ small?: number } = {}) {
  const nx = Math.round(w / cell), ny = Math.max(1, Math.round(h / cell)); g.save(); g.fillStyle = DYE[colour]; g.fillRect(x, y, w, h); luck(g, x, y, w, h, nx, ny); const t = head(g, text, w * .90, h * (o.sub ? .58 : .84), o.size ?? h * .6, o.font ?? `400 #px ${SHOW}`, 1.06), mid = y + h * (o.sub ? .40 : .5), write = (a: number) => { g.globalAlpha = a; g.fillStyle = o.ink ?? "#fff6e2"; lines(g, t, x + w / 2, mid); if (o.sub) { g.font = `500 ${o.small ?? h * .15}px ${TEXT}`; g.fillText(o.sub, x + w / 2, y + h * .84, w * .9); } g.globalAlpha = 1; }; g.save(); g.translate(0, t.s * .035); g.fillStyle = "rgba(40,0,14,.45)"; lines(g, t, x + w / 2, mid); g.restore(); write(1); lying(g, x, y, w, h, nx, ny); write(.62); g.restore();
}
/** a corner of the salt desert, seen from above */
export async function salt(g: G, x: number, y: number, w: number, h: number, tile: number) { const b = await decode(await file("/art/salt.webp")), [c, q] = paper(tile, tile); q.drawImage(b, 0, 0, tile, tile); if ("close" in b) b.close(); g.save(); g.translate(x, y); g.fillStyle = g.createPattern(c, "repeat")!; g.fillRect(0, 0, w, h); g.restore(); }

const mixed = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), q = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return `rgb(${q.join()})`; };
/** glazed: brighter where the sky lies in it, darker at the lower end */
export function glaze(g: G, x: number, y: number, w: number, h: number, r: number, colour: string) { const G = g.createLinearGradient(x, y, x + w * .5, y + h); G.addColorStop(0, mixed(colour, .24)); G.addColorStop(.34, colour); G.addColorStop(1, mixed(colour, -.26)); g.fillStyle = G; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); const e = Math.min(w, h) * .02; g.save(); g.clip(); g.lineWidth = e * 2; g.strokeStyle = "rgba(255,255,255,.34)"; g.beginPath(); g.roundRect(x, y + e * .4, w, h * 1.2, r); g.stroke(); g.restore(); }
/** dots of a tile inside this square */
export function pips(g: G, n: number, x: number, y: number, s: number, colour = "#fff4dc") { const at = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n] ?? []; g.save(); for (const k of at) { const px = x + s * (.22 + .28 * (k % 3)), py = y + s * (.22 + .28 * Math.floor(k / 3)), r = s * .092; g.fillStyle = "rgba(30,0,12,.30)"; g.beginPath(); g.arc(px, py - r * .10, r * 1.14, 0, 7); g.fill(); g.fillStyle = colour; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); } g.restore(); }
/** the brass pin and the groove. across: the groove runs from left to right */
export function pin(g: G, x: number, y: number, len: number, across: boolean, k = 1, dark = "rgba(60,20,20,.42)") { g.save(); g.translate(x, y); if (!across) g.rotate(Math.PI / 2); g.fillStyle = dark; g.fillRect(-len / 2, -k * .75, len * .45, k * 1.5); g.fillRect(len * .05, -k * .75, len * .45, k * 1.5); const r = k * 3.6, G = g.createRadialGradient(-r * .3, -r * .35, 0, 0, 0, r); G.addColorStop(0, "#fff3c4"); G.addColorStop(.5, "#d9a441"); G.addColorStop(1, "#7d5411"); g.fillStyle = G; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }

/* The two of them, the way they stand in the desert (act/pair.ts), only drawn. */
const H = 3.4, T = .62, F = 1.28, LEAN = Math.asin(F / H);
export type Two = { a: string; b: string; /** the colours of their tiles */ c?: [string, string]; ink?: string };
/** x: the middle, y: the ground, h: how high they are together. mirror: how much of them is seen in the wet salt */
export function pair(g: G, x: number, y: number, h: number, o: Two, mirror = 0, deep = .62) {
  const u = h / 3.42, [ca, cb] = o.c ?? ["#0C7C78", "#C4122F"], ink = o.ink ?? "#F6CF7C", one = (dir: 1 | -1, name: string, colour: string) => {
    g.save(); g.translate(x + dir * (F + (T / 2) * Math.cos(LEAN)) * u, y - (T / 2) * Math.sin(LEAN) * u); g.rotate(-dir * LEAN); g.scale(u, u); glaze(g, -T / 2, -H, T, H, .05, colour); g.fillStyle = g.strokeStyle = ink; heart(g, 0, -.215, .078); g.fill(); g.fillRect(-T * .34, -H + .20, T * .68, .013); g.beginPath(); g.arc(0, -H + .207, .020, 0, 7); g.fill(); g.translate(0, -H * .52); g.rotate((dir * Math.PI) / 2); g.textAlign = "center"; g.textBaseline = "alphabetic"; let s = T * .78; g.font = `400 100px ${SHOW}`; s = Math.min(s, (H * .74 * 100) / Math.max(1, g.measureText(name).width)); g.scale(s / 100, s / 100); const m = g.measureText("Dewanshi"); g.fillText(name, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore(); };
  if (mirror > 0) { const wide = 2 * (F + T) * u, [c, q] = paper(wide, h * deep); q.translate(wide / 2, 0); q.scale(1, -1); const s = g; g = q; const [X, Y] = [x, y]; x = 0; y = 0; one(-1, o.a, ca); one(1, o.b, cb); g = s; x = X; y = Y; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "destination-in"; const G = q.createLinearGradient(0, 0, 0, c.height); G.addColorStop(0, `rgba(0,0,0,${mirror})`); G.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = G; q.fillRect(0, 0, wide, c.height); g.drawImage(c, x - wide / 2, y); }
  g.save(); g.fillStyle = "rgba(42,14,28,.20)"; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * (F + T * .45) * u, y, T * .62 * u, .05 * u, 0, 0, 7); g.fill(); } g.restore(); one(-1, o.a, ca); one(1, o.b, cb);
}
type Sky = [string, string, string]; const DAWN: Sky = ["#8fa3cf", "#f6b9a0", "#ffd58c"];
/** the white desert at sunrise, drawn. hor: where the ground begins; sun: where it is, and how large */
export function desert(g: G, x: number, y: number, w: number, h: number, hor: number, [sx, sy, sr]: [number, number, number], sky: Sky = DAWN) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); let G = g.createLinearGradient(0, y, 0, hor); G.addColorStop(0, sky[0]); G.addColorStop(.62, sky[1]); G.addColorStop(1, sky[2]); g.fillStyle = G; g.fillRect(x, y, w, h); const u = Math.min(w, h * 1.2), up = (hor - y) / h;
  // thin clouds, drawn out by the wind
  g.globalAlpha = .34; for (let i = 0; i < 17; i++) { const px = x + ((i * 137.5) % 100) / 100 * w, py = y + h * up * (.08 + .70 * ((i * 61.8) % 100) / 100), l = w * (.10 + .16 * ((i * 37) % 10) / 10); G = g.createRadialGradient(0, 0, 0, 0, 0, l); G.addColorStop(0, "rgba(255,246,230,.8)"); G.addColorStop(1, "rgba(255,246,230,0)"); g.save(); g.translate(px, py); g.rotate(-.16 + .08 * Math.sin(i * 2.4)); g.scale(1, .055 + .03 * ((i * 7) % 5) / 5); g.fillStyle = G; g.beginPath(); g.arc(0, 0, l, 0, 7); g.fill(); g.restore(); } g.globalAlpha = 1;
  G = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 5.4); G.addColorStop(0, "rgba(255,244,205,.95)"); G.addColorStop(.2, "rgba(255,226,160,.55)"); G.addColorStop(1, "rgba(255,214,150,0)"); g.fillStyle = G; g.fillRect(x, y, w, h); g.fillStyle = "#fffbea"; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
  // the wet salt holds all of it a second time
  G = g.createLinearGradient(0, hor, 0, y + h); G.addColorStop(0, sky[2]); G.addColorStop(.35, sky[1]); G.addColorStop(1, "#d9c6cf"); g.beginPath(); g.rect(x, hor, w, y + h - hor); g.clip(); g.fillStyle = G; g.fillRect(x, hor, w, h); G = g.createRadialGradient(sx, hor, 0, sx, hor, sr * 4); G.addColorStop(0, "rgba(255,248,220,.9)"); G.addColorStop(1, "rgba(255,240,205,0)"); g.fillStyle = G; g.fillRect(x, hor, w, h); g.strokeStyle = "rgba(255,255,255,.42)"; g.lineWidth = Math.max(.7, u * .003); for (let i = 0; i < 15; i++) { const k = ((i + 1) / 15) ** 1.7, py = hor + (y + h - hor) * k, px = x + ((i * 71) % 100) / 100 * w, l = w * (.05 + .24 * k); g.beginPath(); g.moveTo(px - l, py); g.quadraticCurveTo(px, py - u * .006, px + l, py + u * .003); g.stroke(); } g.globalAlpha = .5; g.fillStyle = "#fff3da"; g.fillRect(x, hor - .6, w, 1.2); g.restore();
}
/** the desert, with the two of them in front of the sun */
export function scene(g: G, x: number, y: number, w: number, h: number, o: Two, sky: Sky = DAWN) { const M = x + w / 2, hor = y + h * .60, tall = Math.min(h * .58, w * .84), sun = tall * .23; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); desert(g, x, y, w, h, hor, [M, hor - sun * .82, sun], sky); pair(g, M, y + h * .74, tall, o, .42); g.restore(); }
/** a tile with a picture in it, w wide: glaze, a gold line, and the picture inside */
export function framed(g: G, x: number, y: number, w: number, h: number, colour: string, fill: Paint) { const e = Math.min(w, h) * .046; glaze(g, x, y, w, h, e * .5, colour); g.strokeStyle = "#f2c468"; g.lineWidth = e * .16; g.beginPath(); g.roundRect(x + e * .62, y + e * .62, w - e * 1.24, h - e * 1.24, e * .26); g.stroke(); fill(x + e, y + e, w - 2 * e, h - 2 * e); }
/** it stands on wet salt: its shadow, itself, and itself once more upside down. y: where its foot is */
export function stand(g: G, x: number, y: number, w: number, h: number, draw: (g: G, x: number, y: number) => void, mirror = .5, deep = .34) {
  const [c, q] = paper(w, h * deep); q.scale(1, -1); q.translate(0, -h); draw(q, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "destination-in"; const G = q.createLinearGradient(0, 0, 0, c.height); G.addColorStop(0, `rgba(0,0,0,${mirror})`); G.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = G; q.fillRect(0, 0, c.width, c.height); g.drawImage(c, x, y + w * .004); c.width = c.height = 0; g.save(); g.shadowColor = "rgba(60,20,40,.42)"; g.shadowBlur = w * .06; g.shadowOffsetY = w * .012; g.fillStyle = "#8a5a50"; g.fillRect(x + w * .01, y - h * .5, w * .98, h * .5); g.restore(); draw(g, x, y - h);
}
