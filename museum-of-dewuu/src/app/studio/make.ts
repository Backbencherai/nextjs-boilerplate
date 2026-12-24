import { file } from "../../engine/assets";
import { crop, ratio } from "../../photos";
import { museum, us, catalogue } from "../../content";
import { HAND } from "../deed/pen";
import { shots, type Item } from "./keep";

/* Everything the shop sells is drawn here, big enough to be printed. */
type G = CanvasRenderingContext2D;
export const LOOKS = { poster: ["Ivory", "Emerald", "Full picture"], postcard: ["Picture side", "With a border"], polaroid: ["White", "Night"] } as const;
export const SHAPE = { poster: 0.707, postcard: 1.41, polaroid: 0.822 } as const;
export const SIZES = {
  poster: [["A4", "21 x 29.7 cm"], ["A3", "30 x 42 cm"], ["A2", "42 x 59 cm"]], postcard: [["A6", "14.8 x 10.5 cm"]], polaroid: [["Classic", "8.8 x 10.7 cm"], ["Big", "12 x 14.6 cm"]],
} as const;

let fonts: Promise<unknown> | null = null;
export const ready = () => (fonts ??= Promise.all(["400 60px Rozha", "400 30px Marcellus", "400 40px Halant", "500 40px Halant", "400 60px Kalam"].map((f) => document.fonts.load(f).catch(() => null))));

/** a photo of the collection, or a portrait from the studio; focus: the point between the faces */
export async function picture(id: string): Promise<{ im: ImageBitmap; r: number; own: boolean }> {
  if (/^\d{3}$/.test(id)) { const im = await createImageBitmap(await file(`/photos/${id}.webp`)); return { im, r: ratio(id), own: false }; }
  const s = (await shots()).find((q) => q.id === id); if (!s) throw new Error("this picture is not on this phone");
  const im = await createImageBitmap(s.blob); return { im, r: im.width / im.height, own: true };
}
function fill(g: G, p: { im: ImageBitmap; own: boolean }, id: string, x: number, y: number, w: number, h: number) {
  const { im } = p, want = w / h, r = im.width / im.height, c = p.own ? [r > want ? (1 - want / r) / 2 : 0, r > want ? 0 : (1 - r / want) * 0.4, r > want ? want / r : 1, r > want ? 1 : r / want] : crop(id, want);
  g.drawImage(im, c[0] * im.width, c[1] * im.height, c[2] * im.width, c[3] * im.height, x, y, w, h);
}
const wrap = (g: G, text: string, w: number) => { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (row && g.measureText(n).width > w) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; };
/** the biggest size at which a headline fits its field */
function head(g: G, text: string, w: number, h: number, top: number, face = "Rozha", lh = 0.9) { for (let s = top; s > 20; s -= 3) { g.font = `400 ${s}px ${face}, serif`; const l = wrap(g, text, w); if (l.length * s * lh <= h && l.every((q) => g.measureText(q).width <= w)) return { s, l }; } g.font = `400 20px ${face}, serif`; return { s: 20, l: wrap(g, text, w) }; }
let door: Promise<HTMLCanvasElement | null> | null = null;
/** the little palace, in one colour */
async function palace(color: string) {
  const c = await (door ??= createImageBitmap(new Blob()).catch(() => null).then(async () => { try { const b = await createImageBitmap(await file("/art/engraving.webp")), k = document.createElement("canvas"); k.width = b.width; k.height = b.height; k.getContext("2d")!.drawImage(b, 0, 0); return k; } catch { return null; } })); if (!c) return null;
  const k = document.createElement("canvas"); k.width = c.width; k.height = c.height; const g = k.getContext("2d")!; g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, k.width, k.height); return k;
}
const foil = (g: G, x0: number, y0: number, x1: number, y1: number) => { const f = g.createLinearGradient(x0, y0, x1, y1); for (const [p, c] of [[0, "#a9772c"], [0.2, "#e9c274"], [0.34, "#fff0c4"], [0.5, "#cf9a45"], [0.64, "#a9772c"], [0.82, "#f3d68e"], [1, "#b98436"]] as [number, string][]) f.addColorStop(p, c); return f; };

/** draws one thing of the shop, w pixels wide */
export async function make(it: Pick<Item, "what" | "look" | "photo" | "text">, w: number): Promise<HTMLCanvasElement> {
  await ready(); const p = await picture(it.photo), h = Math.round(w / SHAPE[it.what]), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.textBaseline = "alphabetic";
  const u = w / 1000, title = it.text.trim() || catalogue[it.photo]?.title || "The Newest One", medium = catalogue[it.photo]?.medium ?? "Taken in the portrait studio of the museum";
  if (it.what === "poster") {
    const green = it.look === 1, full = it.look === 2, ink = green ? foil(g, 0, 0, w, h * 0.4) : full ? "#fff3d6" : "#6d1426", soft = green ? "#efe0b4" : full ? "#fff3d6" : "#2a1c12";
    g.fillStyle = green ? "#0e3528" : "#fbf4e4"; g.fillRect(0, 0, w, h);
    if (full) {
      fill(g, p, it.photo, 0, 0, w, h); let f = g.createLinearGradient(0, h * 0.52, 0, h); f.addColorStop(0, "#0b080500"); f.addColorStop(0.55, "#0b0805b8"); f.addColorStop(1, "#0b0805f0"); g.fillStyle = f; g.fillRect(0, h * 0.5, w, h * 0.5);
      f = g.createLinearGradient(0, 0, 0, h * 0.14); f.addColorStop(0, "#0b0805a0"); f.addColorStop(1, "#0b080500"); g.fillStyle = f; g.fillRect(0, 0, w, h * 0.14);
      const t = head(g, title, 860 * u, 270 * u, 170 * u), y0 = h - 170 * u - (t.l.length - 1) * t.s * 0.9; g.fillStyle = foil(g, 0, y0 - t.s, w, h); t.l.forEach((l, i) => g.fillText(l, 70 * u, y0 + i * t.s * 0.9));
      g.fillStyle = soft; g.font = `400 ${27 * u}px Halant, serif`; wrap(g, medium, 860 * u).slice(0, 2).forEach((l, i) => g.fillText(l, 70 * u, h - 112 * u + i * 34 * u)); g.font = `400 ${30 * u}px Marcellus, serif`; g.fillText(museum.name, 70 * u, 84 * u); g.textAlign = "right"; g.fillText("Tonight, and every night", w - 70 * u, 84 * u);
    } else {
      const t = head(g, title, 860 * u, 300 * u, 215 * u); g.fillStyle = ink; t.l.forEach((l, i) => g.fillText(l, 66 * u, 66 * u + t.s * 0.80 + i * t.s * 0.9));
      const y = 66 * u + t.s * 0.80 + (t.l.length - 1) * t.s * 0.9 + 52 * u, foot = h - 176 * u; fill(g, p, it.photo, 70 * u, y, 860 * u, foot - y);
      g.fillStyle = soft; g.font = `500 ${34 * u}px Halant, serif`; g.fillText(museum.name, 70 * u, foot + 58 * u); g.font = `400 ${28 * u}px Halant, serif`; g.fillText("Open one night only. Every night.", 70 * u, foot + 98 * u); g.fillText(`Built by ${us.from}. Free for ${us.her}, forever.`, 70 * u, foot + 134 * u);
      const d = await palace(green ? "#e9c274" : "#6d1426"); if (d) { const dw = 196 * u, dh = (dw * d.height) / d.width; g.drawImage(d, w - 70 * u - dw, foot + 26 * u, dw, dh); }
    }
  } else if (it.what === "postcard") {
    if (it.look === 0) { fill(g, p, it.photo, 0, 0, w, h); const f = g.createLinearGradient(0, h * 0.64, 0, h); f.addColorStop(0, "#0b080500"); f.addColorStop(1, "#0b0805c8"); g.fillStyle = f; g.fillRect(0, h * 0.6, w, h * 0.4); const t = head(g, title, 820 * u, 110 * u, 82 * u); g.fillStyle = "#fff0c8"; t.l.forEach((l, i) => g.fillText(l, 48 * u, h - 66 * u - (t.l.length - 1 - i) * t.s * 0.95)); g.font = `400 ${22 * u}px Marcellus, serif`; g.fillText(`${museum.name}, ${new Date().getFullYear()}`, 48 * u, h - 32 * u); }
    else { g.fillStyle = "#fbf4e4"; g.fillRect(0, 0, w, h); fill(g, p, it.photo, 42 * u, 42 * u, 916 * u, h - 150 * u); g.fillStyle = "#6d1426"; const t = head(g, title, 640 * u, 60 * u, 50 * u); g.fillText(t.l[0], 44 * u, h - 44 * u); g.textAlign = "right"; g.fillStyle = "#2a1c12"; g.font = `400 ${24 * u}px Marcellus, serif`; g.fillText(museum.name, w - 44 * u, h - 46 * u); }
  } else {
    const dark = it.look === 1; g.fillStyle = dark ? "#14100e" : "#fcf9f2"; g.fillRect(0, 0, w, h); const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#ffffff14"); f.addColorStop(1, "#00000012"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    fill(g, p, it.photo, 66 * u, 66 * u, 868 * u, 868 * u); g.fillStyle = dark ? "#f6e3b4" : "#33241a"; g.textAlign = "center"; const t = head(g, it.text.trim() || "us, again", 840 * u, 100 * u, 84 * u, HAND, 1); g.fillText(t.l[0], w / 2, 934 * u + (h - 934 * u) * 0.60);
  }
  p.im.close(); return c;
}
export const toBlob = (c: HTMLCanvasElement, q = 0.92) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
