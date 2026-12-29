import { heart as penned, lines, paper } from "./sheet";

/* What is needed again and again on paper: letters that fill their field, gold leaf, a flame, a round mirror, and the arch of
   the hall. */
export type G = CanvasRenderingContext2D;
export { lines, paper, penned };
export const SHOW = "Rosarivo, Deva, Georgia, serif", TEXT = '"Hanken Grotesk", system-ui, sans-serif', HAND = '"La Belle Aurore", Deva, cursive', INK = "#3c170f", WINE = "#7d1a1e";
let got: Promise<unknown> | null = null;
/** letters have to be there before anything is drawn with them */
export const ready = () => (got ??= Promise.all(["400 60px Rosarivo", "italic 400 60px Rosarivo", "400 60px 'La Belle Aurore'", "500 30px 'Hanken Grotesk'", "650 30px 'Hanken Grotesk'"].map((f) => document.fonts.load(f, "Aa").catch(() => null)).concat(document.fonts.load("60px Deva", "\u0926\u0947").catch(() => null) as never)));
export const toBlob = (c: HTMLCanvasElement, q = .93) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export function canvas(w: number, h: number): [HTMLCanvasElement, G] { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d", { willReadFrequently: w * h < 4e6 })!; g.imageSmoothingQuality = "high"; g.textAlign = "center"; return [c, g]; }
type Fit = { s: number; l: string[]; h: number; lh: number; f: string };
/** the biggest size at which a text fits its field, in lines of about the same length. face: a font with # where the size goes */
export function head(g: G, text: string, w: number, h: number, top: number, face = `400 #px ${SHOW}`, lh = 1.1): Fit {
  const pen = (s: number) => { g.font = face.replace("#", s.toFixed(1)); }, fits = (l: string[], s: number) => l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w), give = (l: string[], s: number): Fit => ({ s, l, h: l.length * s * lh, lh: s * lh, f: face.replace("#", s.toFixed(1)) }), step = Math.max(.6, top * .015);
  for (let s = top; s > 12; s -= step) { pen(s); let l = lines(g, text, w); if (!fits(l, s)) continue; for (let q = w * .5; q < w; q += w * .03) { const e = lines(g, text, q); if (e.length === l.length && fits(e, s)) { l = e; break; } } return give(l, s); }
  pen(12); return give(lines(g, text, w), 12);
}
/** writes these lines around a middle (y) */
export function put(g: G, t: Fit, x: number, y: number) { g.font = t.f; const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.lh)); }
/** gold leaf: it is never the same colour twice */
export function gold(g: G, x0: number, y0: number, x1: number, y1: number) { const f = g.createLinearGradient(x0, y0, x1, y1); [["#a86a1c", 0], ["#e9bd62", .16], ["#fbe6a6", .27], ["#c98d32", .42], ["#b1761f", .55], ["#f1cc78", .70], ["#d9a548", .82], ["#9a5f18", 1]].forEach(([c, k]) => f.addColorStop(k as number, c as string)); return f; }
/** gold that is meant to be read: it never gets dark */
export function bright(g: G, x0: number, y0: number, x1: number, y1: number) { const f = g.createLinearGradient(x0, y0, x1, y1); [["#f0cf86", 0], ["#fff0c6", .22], ["#ecc26c", .46], ["#fbe4a4", .72], ["#e9bd66", 1]].forEach(([c, k]) => f.addColorStop(k as number, c as string)); return f; }
/** letters around a circle. mid: where their middle is; flip: they stand on the inside, below */
export function round(g: G, text: string, mid: number, R: number, flip = false, wide = 2.4) { const L = [...text], ww = L.map((q) => g.measureText(q).width + wide), s = flip ? -1 : 1, all = ww.reduce((a, q) => a + q, 0); let a = mid - (s * all) / 2 / R; L.forEach((q, i) => { a += (s * ww[i]) / 2 / R; g.save(); g.rotate(a); g.translate(0, -R); if (flip) g.rotate(Math.PI); g.fillText(q, 0, 0); g.restore(); a += (s * ww[i]) / 2 / R; }); }
/** a flame that stands on x, y. k: how strongly it burns; warm: how much of its light falls on the paper */
export function flame(g: G, x: number, y: number, h: number, k = 1, warm = 1) {
  if (k <= 0) return; const H = h * (.35 + .65 * k); g.save(); g.globalAlpha = Math.min(1, k * 1.4);
  if (warm) { const r = H * 2.1, q = g.createRadialGradient(x, y - H * .45, 0, x, y - H * .45, r); q.addColorStop(0, `rgba(255,196,92,${.62 * warm})`); q.addColorStop(.25, `rgba(255,182,80,${.30 * warm})`); q.addColorStop(1, "rgba(255,176,70,0)"); g.fillStyle = q; g.fillRect(x - r, y - H * .45 - r, r * 2, r * 2); }
  const drop = (s: number, dy: number) => { const t = H * s, b = y - dy; g.beginPath(); g.moveTo(x, b); g.bezierCurveTo(x - t * .27, b - t * .04, x - t * .25, b - t * .46, x + t * .015, b - t); g.bezierCurveTo(x + t * .23, b - t * .50, x + t * .28, b - t * .05, x, b); g.closePath(); };
  let f = g.createLinearGradient(x, y, x, y - H); f.addColorStop(0, "#5a4a9a"); f.addColorStop(.10, "#d8611c"); f.addColorStop(.34, "#f6962a"); f.addColorStop(.72, "#ffbf45"); f.addColorStop(1, "#ffdf8c"); g.fillStyle = f; drop(1, 0); g.fill(); f = g.createLinearGradient(x, y - H * .10, x, y - H * .80); f.addColorStop(0, "rgba(255,206,96,.0)"); f.addColorStop(.25, "#ffe08a"); f.addColorStop(.6, "#fffbe4"); f.addColorStop(1, "#fff3bf"); g.fillStyle = f; drop(.66, H * .07); g.fill(); g.restore();
}
/** a round mirror in a ring of gold. inside: draws what it shows, the middle is at 0,0 */
export function mirror(g: G, x: number, y: number, r: number, inside?: (g: G, r: number) => void, dots = 0) {
  g.save(); g.translate(x, y); if (dots) { g.fillStyle = gold(g, -r * 1.4, -r * 1.4, r * 1.4, r * 1.4); for (let i = 0; i < dots; i++) { const a = (i / dots) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * r * 1.27, Math.sin(a) * r * 1.27, r * .065, 0, 7); g.fill(); } }
  g.fillStyle = "rgba(70,30,10,.30)"; g.beginPath(); g.arc(r * .03, r * .06, r * 1.13, 0, 7); g.fill(); g.fillStyle = gold(g, -r, -r, r, r); g.beginPath(); g.arc(0, 0, r * 1.12, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(0, 0, r * .96, 0, 7); g.clip(); const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, "#f7f8f4"); f.addColorStop(.38, "#c9d0cd"); f.addColorStop(.52, "#eef0ea"); f.addColorStop(1, "#97a3a1"); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); inside?.(g, r * .96); g.restore(); g.strokeStyle = "rgba(90,44,10,.55)"; g.lineWidth = r * .035; g.beginPath(); g.arc(0, 0, r * .96, 0, 7); g.stroke(); g.restore();
}
/** the arch of the hall with its seven bows. x: its middle, y: where it stands, w: its width, h: its height */
export function arch(x: number, y: number, w: number, h: number) {
  const p = new Path2D(), a = w / 2, up = Math.min(h * .52, a * .98), s = y - h + up, at = (d: number) => [Math.cos(d) * a, -Math.sin(d) * up * .86] as const, D = [180, 154, 130, 108].map((d) => (d * Math.PI) / 180), left = D.map(at); p.moveTo(x - a, y); p.lineTo(x - a, s);
  const bow = (q: readonly [number, number], n: readonly [number, number], m: 1 | -1) => { const mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2, l = Math.hypot(n[0] - q[0], n[1] - q[1]), ox = mx / Math.hypot(mx, my), oy = my / Math.hypot(mx, my); p.quadraticCurveTo(x + m * (mx + ox * l * .42), s + my + oy * l * .42, x + m * n[0], s + n[1]); };
  for (let i = 0; i < 3; i++) bow(left[i], left[i + 1], 1); const e = left[3]; p.quadraticCurveTo(x + e[0] * .80, s - up * .94, x, s - up); p.quadraticCurveTo(x - e[0] * .80, s - up * .94, x - e[0], s + e[1]); for (let i = 3; i > 0; i--) bow(left[i], left[i - 1], -1); p.lineTo(x + a, y); p.closePath(); return p;
}
/** a small printed flower, the same one as on the envelopes. It stands on x, y */
export function flower(g: G, x: number, y: number, s: number, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, -s); const leaf = (m: number) => { g.beginPath(); g.moveTo(0, .72); g.bezierCurveTo(m * .30, .76, m * .52, .98, m * .42, 1.46); g.bezierCurveTo(m * .34, 1.20, m * .16, 1.02, 0, .72); g.fill(); g.beginPath(); g.moveTo(0, .06); g.bezierCurveTo(m * .20, .10, m * .40, .24, m * .44, .58); g.bezierCurveTo(m * .20, .50, m * .06, .30, 0, .06); g.fill(); }; leaf(-1); leaf(1);
  g.beginPath(); g.moveTo(0, .84); g.bezierCurveTo(.24, 1.02, .20, 1.30, 0, 1.56); g.bezierCurveTo(-.20, 1.30, -.24, 1.02, 0, .84); g.fill(); g.lineWidth = .07; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, .8); g.stroke(); g.beginPath(); g.arc(0, 1.76, .075, 0, 7); g.fill(); g.restore();
}
/** two lines all around, small gold dots between them, and a little mirror in every corner */
export function border(g: G, W: number, H: number, m = 40, wide = 26) {
  const a = m, b = m + wide, r = wide * .92; g.save(); g.strokeStyle = WINE; g.lineWidth = 2.4; g.strokeRect(a, a, W - 2 * a, H - 2 * a); g.strokeRect(b, b, W - 2 * b, H - 2 * b); g.fillStyle = gold(g, 0, 0, W, H); const mid = (a + b) / 2, along = (n: number, f: (t: number) => void) => { for (let i = 1; i < n; i++) f(i / n); }, nx = Math.round((W - 2 * mid) / 25), ny = Math.round((H - 2 * mid) / 25), dot = (x: number, y: number, i: number) => { g.beginPath(); g.arc(x, y, i % 2 ? 3.1 : 6.2, 0, 7); g.fill(); };
  along(nx, (t) => { const i = Math.round(t * nx); dot(mid + (W - 2 * mid) * t, mid, i); dot(mid + (W - 2 * mid) * t, H - mid, i); }); along(ny, (t) => { const i = Math.round(t * ny); dot(mid, mid + (H - 2 * mid) * t, i); dot(W - mid, mid + (H - 2 * mid) * t, i); }); for (const [x, y] of [[mid, mid], [W - mid, mid], [mid, H - mid], [W - mid, H - mid]]) mirror(g, x, y, r); g.restore();
}
/** a flame between two mirrors: the sign of this house */
export function sign(g: G, x: number, y: number, s: number) { const small = (m: number) => (q: G, r: number) => { q.fillStyle = "rgba(120,40,14,.16)"; q.fillRect(-r, -r, 2 * r, 2 * r); flame(q, m * r * .10, r * .52, r * 1.12, 1, .55); }; g.save(); g.fillStyle = gold(g, x - s * 3.4, y, x + s * 3.4, y); for (const m of [-1, 1]) { for (const [d, t, z] of [[2.32, 82, .52], [2.32, 98, .52], [2.86, 90, .40]] as const) flower(g, x + m * s * d, y + s * (t === 90 ? 0 : t < 90 ? .20 : -.20), s * z, (m * t * Math.PI) / 180); mirror(g, x + m * s * 1.50, y, s * .58, small(m), 22); } flame(g, x, y + s * .66, s * 1.42, 1, .8); g.fillStyle = gold(g, x - s * .3, y, x + s * .3, y); g.beginPath(); g.ellipse(x, y + s * .72, s * .30, s * .085, 0, 0, 7); g.fill(); g.restore(); }
