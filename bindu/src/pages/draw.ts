import { grain } from "../app/paper";

/* What is needed again and again on paper: letters that fill their field, lacquered balls, and borders printed by hand with
   small wooden blocks. */
export type G = CanvasRenderingContext2D;
export const SHOW = '"Young Serif", Baloo, Pip, Georgia, serif', TEXT = '"Rethink Sans", Baloo, Pip, system-ui, sans-serif', HAND = "Mansalva, Baloo, Pip, cursive", TOY = "Baloo, Pip, sans-serif", INK = "#3a2016", SOFT = "#74523f", RED = "#cf1a1c";
export const C = { turmeric: "#e99d10", orange: "#e8701a", leaf: "#1f7f45", mint: "#8ccba4", indigo: "#22408f", sky: "#6fb4dc", pink: "#f08fa6", plum: "#6c2c5e", teal: "#0f8480", lemon: "#f6d44a", cream: "#fffaf0", coffee: "#59301f" } as const;
let got: Promise<unknown> | null = null;
/** letters have to be there before anything is drawn with them */
export const ready = () => (got ??= Promise.all([["400 60px 'Young Serif'", "Aa"], ["400 60px Mansalva", "Aa"], ["500 30px 'Rethink Sans'", "Aa"], ["700 30px 'Rethink Sans'", "Aa"], ["800 60px Baloo", "Aa\u0926\u0947"], ["400 60px Pip", "\u2665"]].map(([f, t]) => document.fonts.load(f, t).catch(() => null))));
export const toBlob = (c: HTMLCanvasElement, q = .93) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
export const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export function canvas(w: number, h: number): [HTMLCanvasElement, G] { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d", { willReadFrequently: w * h < 4e6 })!; g.imageSmoothingQuality = "high"; g.textAlign = "center"; return [c, g]; }
export const rnd = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** breaks a text into lines. A word that is too long alone is broken, too */
export function lines(g: G, text: string, w: number): string[] {
  const out: string[] = []; for (const part of text.split("\n")) { let l = ""; for (let word of part.split(/\s+/).filter(Boolean)) { const t = l ? `${l} ${word}` : word; if (g.measureText(t).width <= w) { l = t; continue; } if (l) { out.push(l); l = ""; } while (g.measureText(word).width > w && word.length > 1) { let n = word.length - 1; while (n > 1 && g.measureText(word.slice(0, n)).width > w) n--; out.push(word.slice(0, n)); word = word.slice(n); } l = word; } out.push(l); } return out;
}
export type Fit = { s: number; l: string[]; h: number; lh: number; f: string };
/** the biggest size at which a text fits its field, in lines of about the same length. face: a font with # where the size goes */
export function head(g: G, text: string, w: number, h: number, top: number, face = `400 #px ${SHOW}`, lh = 1.1): Fit {
  const pen = (s: number) => { g.font = face.replace("#", s.toFixed(1)); }, fits = (l: string[], s: number) => l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w), give = (l: string[], s: number): Fit => ({ s, l, h: l.length * s * lh, lh: s * lh, f: face.replace("#", s.toFixed(1)) }), step = Math.max(.6, top * .015);
  for (let s = top; s > 12; s -= step) { pen(s); let l = lines(g, text, w); if (!fits(l, s)) continue; for (let q = w * .5; q < w; q += w * .03) { const e = lines(g, text, q); if (e.length === l.length && fits(e, s)) { l = e; break; } } return give(l, s); }
  pen(12); return give(lines(g, text, w), 12);
}
/** writes these lines around a middle (y) */
export function put(g: G, t: Fit, x: number, y: number) { g.font = t.f; const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .34; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.lh)); }
/** paper of this colour. k: how large its fibres are */
export async function paper(g: G, x: number, y: number, w: number, h: number, color: string = C.cream, k = 1) { g.save(); g.fillStyle = color; g.fillRect(x, y, w, h); try { const p = g.createPattern(await grain(), "repeat")!; p.setTransform(new DOMMatrix().translate(x, y).scale(k)); g.globalCompositeOperation = "multiply"; g.fillStyle = p; g.fillRect(x, y, w, h); } catch { /* then smooth paper */ } g.restore(); }
/** a lacquered ball that lies on the paper; the window of the room is in it */
export function ball(g: G, x: number, y: number, r: number, color: string = RED, shade = true) {
  g.save(); if (shade) { const s = g.createRadialGradient(x + r * .16, y + r * .55, r * .3, x + r * .16, y + r * .55, r * 1.3); s.addColorStop(0, "rgba(64,26,8,.55)"); s.addColorStop(1, "rgba(64,26,8,0)"); g.fillStyle = s; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = color; g.fillRect(x - r, y - r, r * 2, r * 2); let f = g.createRadialGradient(x - r * .28, y - r * .38, r * .1, x, y, r * 1.02); f.addColorStop(0, "rgba(255,150,120,.38)"); f.addColorStop(.42, "rgba(255,120,90,0)"); f.addColorStop(.78, "rgba(50,0,4,.34)"); f.addColorStop(1, "rgba(40,0,4,.62)"); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); f = g.createRadialGradient(x + r * .24, y + r * .86, 0, x + r * .24, y + r * .8, r * .8); f.addColorStop(0, "rgba(255,190,140,.38)"); f.addColorStop(1, "rgba(255,190,140,0)"); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.translate(x - r * .40, y - r * .44); g.rotate(-.28); g.transform(1, -.14, 0, 1, 0, 0); g.fillStyle = "rgba(255,255,255,.9)"; const q = r * .27; for (const a of [-1, 0]) for (const b of [-1, 0]) g.fillRect(a * (q * 1.16), b * (q * 1.16), q, q); g.restore();
}
/** one print of a small wooden block. It stands on x, y and points up */
export type Block = "flower" | "leaf" | "drop" | "dots" | "sun";
export function block(g: G, kind: Block, x: number, y: number, s: number, turn: number, color: string) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.fillStyle = color; const drop = (len: number, w: number) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -len * .30, w * .8, -len * .86, 0, -len); g.bezierCurveTo(-w * .8, -len * .86, -w, -len * .30, 0, 0); g.fill(); }, dot = (a: number, b: number, r: number) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  if (kind === "flower") { for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * Math.PI) / 3); g.translate(0, -.20); drop(.70, .33); g.restore(); } dot(0, 0, .13); }
  if (kind === "sun") { for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * Math.PI) / 6); g.translate(0, -.54); drop(.44, .15); g.restore(); } g.beginPath(); g.arc(0, 0, .42, 0, 7); g.arc(0, 0, .26, 0, 7, true); g.fill(); dot(0, 0, .12); }
  if (kind === "leaf") { for (const m of [-1, 0, 1]) { g.save(); g.rotate(m * .80); g.translate(0, -.12); drop(m ? .78 : 1, m ? .24 : .30); g.restore(); } dot(0, .06, .11); }
  if (kind === "drop") drop(1, .38);
  if (kind === "dots") { dot(0, -.5, .15); dot(-.26, -.16, .12); dot(.26, -.16, .12); }
  g.restore();
}
/** a border, printed by hand: every print sits a tiny bit differently, and now and then the colour did not take */
export function border(g: G, W: number, H: number, o: { m?: number; wide?: number; one?: string; two?: string; line?: string; seed?: number } = {}) {
  const { m = 34, wide = 52, one = C.indigo, two = C.turmeric, line = C.indigo, seed = 7 } = o, r = rnd(seed), [c, q] = canvas(W, H), mid = m + wide / 2; q.strokeStyle = line; q.lineWidth = 3.4; const j = () => (r() - .5) * 1.6, box = (a: number) => { q.beginPath(); q.moveTo(a + j(), a + j()); q.lineTo(W - a + j(), a + j()); q.lineTo(W - a + j(), H - a + j()); q.lineTo(a + j(), H - a + j()); q.closePath(); q.stroke(); }; box(m); box(m + wide);
  const run = (x0: number, y0: number, x1: number, y1: number, turn: number) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / (wide * .70)) | 1; for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + j(), y = y0 + (y1 - y0) * t + j(), up = i % 2; const s = wide * (up ? .58 : .54), a = turn + (r() - .5) * .07; q.globalAlpha = .84 + r() * .16; const out = [Math.sin(turn), -Math.cos(turn)], sh = up ? -.34 : .34; block(q, up ? "leaf" : "drop", x + out[0] * s * sh, y + out[1] * s * sh, s * (up ? .74 : .66), up ? a : a + Math.PI, up ? one : two); } };
  run(mid, mid, W - mid, mid, 0); run(W - mid, mid, W - mid, H - mid, Math.PI / 2); run(W - mid, H - mid, mid, H - mid, Math.PI); run(mid, H - mid, mid, mid, -Math.PI / 2); q.globalAlpha = 1; for (const [x, y] of [[mid, mid], [W - mid, mid], [W - mid, H - mid], [mid, H - mid]]) { q.clearRect(x - wide / 2 + 2, y - wide / 2 + 2, wide - 4, wide - 4); block(q, "sun", x, y, wide * .43, r() * .3, two); }
  q.globalCompositeOperation = "destination-out"; const n = Math.round(((W + H) * wide) / 190); for (let i = 0; i < n; i++) { const t = r() * 2 * (W + H), side = t < W ? [t, m + r() * wide] : t < W + H ? [W - m - r() * wide, t - W] : t < 2 * W + H ? [t - W - H, H - m - r() * wide] : [m + r() * wide, t - 2 * W - H]; q.globalAlpha = .12 + r() * .42; q.beginPath(); q.arc(side[0], side[1], .6 + r() * r() * 3.6, 0, 7); q.fill(); }
  g.save(); g.globalCompositeOperation = "multiply"; g.drawImage(c, 0, 0); g.restore(); c.width = c.height = 0;
}
