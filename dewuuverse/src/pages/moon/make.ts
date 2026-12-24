import { moments, universe, us } from "../../content";
import { file } from "../../engine/assets";
import { crop, ratio } from "../../photos";
import { HAND } from "../laws/pen";
import { shots, type Item } from "./keep";

/* Everything one can order is drawn here, big enough to be printed. */
type G = CanvasRenderingContext2D;
export const LOOKS = { poster: ["Planet", "Film", "Stamp"], postcard: ["Greetings", "White border"], polaroid: ["White", "Night sky"] } as const;
export const SHAPE = { poster: .707, postcard: 1.41, polaroid: .822 } as const;
export const SIZES = { poster: [["A4", "21 x 29.7 cm"], ["A3", "30 x 42 cm"], ["A2", "42 x 59 cm"]], postcard: [["A6", "14.8 x 10.5 cm"]], polaroid: [["Classic", "8.8 x 10.7 cm"], ["Big", "12 x 14.6 cm"]] } as const;
const BIG = "Unbounded, sans-serif", TEXT = 'Figtree, "Noto Sans Devanagari", sans-serif';
let fonts: Promise<unknown> | null = null;
export const ready = () => (fonts ??= Promise.all(["700 60px Unbounded", "600 60px Unbounded", "500 30px Figtree", "600 30px Figtree", "400 60px Kalam"].map((f) => document.fonts.load(f).catch(() => null))));

/** one of our photos, or one that was taken on the Moon */
export async function picture(id: string): Promise<{ im: ImageBitmap; r: number; own: boolean }> {
  if (moments[id]) { const im = await createImageBitmap(await file(`/photos/${id === "046" ? "046-up" : id}.webp`)); return { im, r: ratio(id), own: false }; }
  const s = (await shots()).find((q) => q.id === id); if (!s) throw new Error("this picture is not on this phone"); const im = await createImageBitmap(s.blob); return { im, r: im.width / im.height, own: true };
}
function fill(g: G, p: { im: ImageBitmap; own: boolean }, id: string, x: number, y: number, w: number, h: number) { const { im } = p, want = w / h, r = im.width / im.height, c = p.own ? [r > want ? (1 - want / r) / 2 : 0, r > want ? 0 : (1 - r / want) * .4, r > want ? want / r : 1, r > want ? 1 : r / want] : crop(id === "046" ? "046-up" : id, want); g.drawImage(im, c[0] * im.width, c[1] * im.height, c[2] * im.width, c[3] * im.height, x, y, w, h); }
const wrap = (g: G, text: string, w: number) => { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (row && g.measureText(n).width > w) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; };
/** the biggest size at which a headline fits its field */
export function head(g: G, text: string, w: number, h: number, top: number, face = `700 #px ${BIG}`, lh = 1.04) { for (let s = top; s > 16; s -= Math.max(1, top * .015)) { g.font = face.replace("#", s.toFixed(1)); const l = wrap(g, text, w); if (l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w)) return { s, l }; } return { s: 16, l: wrap(g, text, w) }; }
const dice = (q: number) => () => (q = (Math.imul(q, 48271) >>> 0) % 2147483647) / 2147483647;
function stars(g: G, w: number, h: number, n: number, u: number, seed = 5) { const r = dice(seed); g.save(); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = (.7 + Math.pow(r(), 7) * 4.6) * u; g.globalAlpha = .25 + r() * .7; g.fillStyle = r() > .7 ? "#ffd9b0" : "#e3eaff"; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } g.restore(); }
/** half of a ring: up the part behind the planet, down the part in front of it */
function ring(g: G, x: number, y: number, rx: number, ry: number, turn: number, front: boolean, u: number) { const r = dice(9); g.save(); g.translate(x, y); g.rotate(turn); for (let i = 0; i < 34; i++) { const k = i / 33, z = .74 + k * .26; if (Math.abs(k - .62) < .03) continue; g.globalAlpha = .25 + r() * .7; g.strokeStyle = ["#ffd9a0", "#ff9d8a", "#ffe9cc", "#ff7f8e"][Math.floor(r() * 4)]; g.lineWidth = (rx * .26 * 1.08) / 34 + .4 * u; g.beginPath(); g.ellipse(0, 0, rx * z, ry * z, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke(); } g.restore(); }
/** the edge of a stamp */
function bite(g: G, x: number, y: number, w: number, h: number, step: number) { const nx = Math.round(w / step), ny = Math.round(h / step), r = step * .30; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < nx; i++) { const c = x + ((i + .5) * w) / nx; g.lineTo(c - r, y); g.arc(c, y, r, Math.PI, 0, true); } g.lineTo(x + w, y); for (let i = 0; i < ny; i++) { const c = y + ((i + .5) * h) / ny; g.lineTo(x + w, c - r); g.arc(x + w, c, r, -Math.PI / 2, Math.PI / 2, true); } g.lineTo(x + w, y + h); for (let i = nx - 1; i >= 0; i--) { const c = x + ((i + .5) * w) / nx; g.lineTo(c + r, y + h); g.arc(c, y + h, r, 0, Math.PI, true); } g.lineTo(x, y + h); for (let i = ny - 1; i >= 0; i--) { const c = y + ((i + .5) * h) / ny; g.lineTo(x, c + r); g.arc(x, c, r, Math.PI / 2, -Math.PI / 2, true); } g.closePath(); }

/** draws one thing, w pixels wide */
export async function make(it: Pick<Item, "what" | "look" | "photo" | "text">, w: number): Promise<HTMLCanvasElement> {
  await ready(); const p = await picture(it.photo), h = Math.round(w / SHAPE[it.what]), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.textBaseline = "alphabetic"; const u = w / 1000, title = it.text.trim() || moments[it.photo]?.title || "Us, on the Moon", since = universe.since ? `Founded ${universe.since}` : "Founded by two people"; let f: CanvasGradient;
  if (it.what === "poster" && it.look === 0) {
    f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#070822"); f.addColorStop(.38, "#231a5c"); f.addColorStop(.62, "#7a2563"); f.addColorStop(.80, "#f0605a"); f.addColorStop(1, "#ffb27a"); g.fillStyle = f; g.fillRect(0, 0, w, h); stars(g, w, h * .72, 520, u);
    const x = w / 2, y = 560 * u, R = 372 * u; f = g.createRadialGradient(x, y, R * .9, x, y, R * 1.5); f.addColorStop(0, "#ffb58a70"); f.addColorStop(1, "#ffb58a00"); g.fillStyle = f; g.fillRect(0, 0, w, h); ring(g, x, y + 190 * u, 620 * u, 122 * u, -.20, false, u);
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); fill(g, p, it.photo, x - R, y - R, R * 2, R * 2); f = g.createRadialGradient(x - R * .2, y - R * .3, R * .6, x, y, R); f.addColorStop(0, "#0a082200"); f.addColorStop(.8, "#0a082218"); f.addColorStop(1, "#0a0822a8"); g.fillStyle = f; g.fillRect(x - R, y - R, R * 2, R * 2); g.restore(); g.strokeStyle = "#ffd3b0"; g.lineWidth = 3 * u; g.globalAlpha = .8; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.globalAlpha = 1; ring(g, x, y + 190 * u, 620 * u, 122 * u, -.20, true, u);
    g.textAlign = "center"; const t = head(g, title, 830 * u, 200 * u, 112 * u), y0 = h - 126 * u - (t.l.length - 1) * t.s * 1.04;
    // the ground is as high as the words that stand on it
    g.fillStyle = "#1a0930"; g.beginPath(); g.arc(w * .5, y0 - t.s * 1.18 + 1900 * u, 1900 * u, 0, 7); g.fill(); g.fillStyle = "#fff1df"; t.l.forEach((l, i) => g.fillText(l, x, y0 + i * t.s * 1.04)); g.font = `500 ${29 * u}px ${TEXT}`; g.fillStyle = "#ffc9a6"; g.fillText(`${universe.name}. ${since}`, x, h - 62 * u);
  } else if (it.what === "poster" && it.look === 1) {
    fill(g, p, it.photo, 0, 0, w, h); f = g.createLinearGradient(0, h * .46, 0, h); f.addColorStop(0, "#05061200"); f.addColorStop(.5, "#050612c0"); f.addColorStop(1, "#050612fa"); g.fillStyle = f; g.fillRect(0, h * .44, w, h * .56); f = g.createLinearGradient(0, 0, 0, h * .13); f.addColorStop(0, "#050612b0"); f.addColorStop(1, "#05061200"); g.fillStyle = f; g.fillRect(0, 0, w, h * .13);
    g.textAlign = "center"; g.fillStyle = "#fff1df"; g.font = `600 ${27 * u}px ${TEXT}`; g.fillText("13.8 billion years in the making", w / 2, 74 * u); const t = head(g, title, 880 * u, 270 * u, 138 * u), y0 = h - 236 * u - (t.l.length - 1) * t.s * 1.04; f = g.createLinearGradient(0, y0 - t.s, 0, h - 220 * u); f.addColorStop(0, "#fff6e8"); f.addColorStop(1, "#ffb98f"); g.fillStyle = f; t.l.forEach((l, i) => g.fillText(l, w / 2, y0 + i * t.s * 1.04));
    g.fillStyle = "#e6d6d0"; g.font = `500 ${24 * u}px ${TEXT}`; wrap(g, `Starring ${us.her}. Also starring ${us.from}. Written by the stars, directed by nobody. It just happened. Music by two hearts, very loud.`, 800 * u).forEach((l, i) => g.fillText(l, w / 2, h - 160 * u + i * 33 * u)); g.fillStyle = "#ffcf87"; g.font = `600 ${24 * u}px ${BIG}`; g.fillText("Now showing in every universe", w / 2, h - 52 * u);
  } else if (it.what === "poster") {
    g.fillStyle = "#ff7565"; g.fillRect(0, 0, w, h); const x = 88 * u, y = 88 * u, W = w - 2 * x, H = 1036 * u; g.save(); g.shadowColor = "#5a101c80"; g.shadowBlur = 40 * u; g.shadowOffsetY = 16 * u; g.fillStyle = "#fffaf0"; bite(g, x, y, W, H, 41.2 * u); g.fill(); g.restore(); fill(g, p, it.photo, x + 52 * u, y + 52 * u, W - 104 * u, H - 190 * u);
    g.fillStyle = "#1a1230"; g.textAlign = "left"; g.font = `700 ${58 * u}px ${BIG}`; g.fillText(universe.name, x + 52 * u, y + H - 56 * u, 480 * u); g.textAlign = "right"; g.fillStyle = "#d8344a"; g.fillText("22,000", x + W - 52 * u, y + H - 56 * u, 260 * u);
    // the postmark sits on the lower corner, away from the faces
    g.save(); g.translate(x + W - 196 * u, y + H - 236 * u); g.rotate(-.22); g.globalAlpha = .82; g.strokeStyle = g.fillStyle = "#fffaf0"; g.lineWidth = 5 * u; for (const q of [104, 74]) { g.beginPath(); g.arc(0, 0, q * u, 0, 7); g.stroke(); } g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${25 * u}px ${BIG}`; (universe.since || "Today and tomorrow").split(" ").forEach((l, i, a) => g.fillText(l.length > 5 && a.length > 2 ? l.slice(0, 3) : l, 0, (i - (a.length - 1) / 2) * 31 * u)); g.restore();
    g.textAlign = "center"; g.textBaseline = "alphabetic"; const t = head(g, title, 840 * u, 150 * u, 92 * u); g.fillStyle = "#fffaf0"; const m = (y + H + h) / 2 - ((t.l.length - 1) * t.s * 1.04) / 2 - 8 * u; t.l.forEach((l, i) => g.fillText(l, w / 2, m + i * t.s * 1.04)); g.font = `500 ${29 * u}px ${TEXT}`; g.fillStyle = "#3a0a14"; g.fillText(`Delivered to ${us.her}, wherever that is`, w / 2, m + (t.l.length - 1) * t.s * 1.04 + 56 * u);
  } else if (it.what === "postcard") {
    if (it.look === 0) { fill(g, p, it.photo, 0, 0, w, h); f = g.createLinearGradient(0, h * .54, 0, h); f.addColorStop(0, "#07082200"); f.addColorStop(1, "#070822e6"); g.fillStyle = f; g.fillRect(0, h * .5, w, h * .5); g.fillStyle = "#fff1df"; g.font = `600 ${27 * u}px ${TEXT}`; const t = head(g, title, 860 * u, 140 * u, 82 * u); t.l.forEach((l, i) => g.fillText(l, 46 * u, h - 82 * u - (t.l.length - 1 - i) * t.s * 1.04)); g.font = `500 ${26 * u}px ${TEXT}`; g.fillStyle = "#ffcf87"; g.fillText(`Greetings from ${universe.name}`, 48 * u, h - 40 * u); }
    else { g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h); fill(g, p, it.photo, 38 * u, 38 * u, 924 * u, h - 138 * u); const t = head(g, title, 600 * u, 46 * u, 40 * u); g.fillStyle = "#1a1230"; g.fillText(t.l[0], 40 * u, h - 40 * u); g.textAlign = "right"; g.fillStyle = "#d8344a"; g.font = `600 ${24 * u}px ${TEXT}`; g.fillText(universe.name, w - 40 * u, h - 42 * u); }
  } else {
    const dark = it.look === 1; g.fillStyle = dark ? "#0d1030" : "#fdfbf6"; g.fillRect(0, 0, w, h); if (dark) stars(g, w, h, 260, u, 21); f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#ffffff14"); f.addColorStop(1, "#00000014"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    fill(g, p, it.photo, 66 * u, 66 * u, 868 * u, 868 * u); g.fillStyle = dark ? "#ffe6bd" : "#2b2038"; g.textAlign = "center"; const t = head(g, it.text.trim() || "us, again", 840 * u, 100 * u, 88 * u, `400 #px ${HAND}`, 1); g.fillText(t.l[0], w / 2, 934 * u + (h - 934 * u) * .62);
  }
  p.im.close(); return c;
}
export const toBlob = (c: HTMLCanvasElement, q = .92) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
