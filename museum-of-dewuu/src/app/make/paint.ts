import { file } from "../../engine/assets";
import { ready } from "../studio/make";

/* Pictures for a museum that travels in a link. The photos in it are very small, so they are painted:
   thousands of brush strokes in their colours, the way somebody would paint them from memory. */
export const W = 800, H = 1000;
type G = CanvasRenderingContext2D;
const sheet = (w: number, h: number): [HTMLCanvasElement, G] => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: false })!]; };
const dice = (n: number) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rest = () => new Promise((r) => setTimeout(r));
export const blobOf = (c: HTMLCanvasElement, q = 0.9) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));

/** threads of the canvas, under everything */
function weave(g: G, w: number, h: number, k: number) {
  const [c, x] = sheet(6, 6); x.fillStyle = "#fff"; x.fillRect(0, 0, 3, 1.4); x.fillRect(3, 3, 3, 1.4); x.fillStyle = "#000"; x.fillRect(0, 1.6, 1.4, 3); x.fillRect(3, 4.6, 1.4, 3); g.save(); g.globalAlpha = k; g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(c, "repeat")!; g.fillRect(0, 0, w, h); g.restore();
}

export async function painting(pic: Blob, seed = 7): Promise<HTMLCanvasElement> {
  const b = await createImageBitmap(pic), w = b.width, h = b.height, [s, q] = sheet(w, h); q.drawImage(b, 0, 0); b.close(); const px = q.getImageData(0, 0, w, h).data, l = new Float32Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
  // bigger in small steps, so that no squares are left
  let src = s; while (src.width < W) { const k = Math.min(1.6, W / src.width), [n, g] = sheet(src.width * k, src.height * k); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, n.width, n.height); src = n; if (k < 1.001) break; }
  const [c, g] = sheet(W, H), r = dice(seed); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, W, H); g.lineCap = "round";
  const at = (x: number, y: number) => l[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (const [long, wide, n, alpha, edge] of [[54, 25, 1500, 0.62, 0], [30, 13, 4600, 0.60, 0], [16, 6.6, 9500, 0.56, 4], [9, 3.4, 11000, 0.72, 12]]) {
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, u = (x / W) * w - 0.5, v = (y / H) * h - 0.5, a = Math.floor(u), d = Math.floor(v), gx = at(a + 2, d) - at(a - 1, d), gy = at(a, d + 2) - at(a, d - 1), m = Math.hypot(gx, gy); if (m < edge && r() > 0.10) continue;
      const fu = u - a, fv = v - d, o = [0, 0, 0]; for (const [dx, dy, k] of [[0, 0, (1 - fu) * (1 - fv)], [1, 0, fu * (1 - fv)], [0, 1, (1 - fu) * fv], [1, 1, fu * fv]]) { const j = (Math.min(h - 1, Math.max(0, d + dy)) * w + Math.min(w - 1, Math.max(0, a + dx))) * 4; o[0] += px[j] * k; o[1] += px[j + 1] * k; o[2] += px[j + 2] * k; }
      // along the edges, never across them; in calm places the brush turns slowly
      const t = (m > 5 ? Math.atan2(gy, gx) + Math.PI / 2 : Math.sin(x * 0.0061 + seed) * 1.3 + Math.cos(y * 0.0053 + seed * 2) * 1.5) + (r() - 0.5) * 0.5, e = long * (0.6 + r() * 0.8) * 0.5, li = 1 + (r() - 0.5) * 0.13, cx = Math.cos(t), sy = Math.sin(t), bend = (r() - 0.5) * e * 0.7;
      g.strokeStyle = `rgba(${Math.min(255, o[0] * li) | 0},${Math.min(255, o[1] * li) | 0},${Math.min(255, o[2] * li) | 0},${alpha})`; g.lineWidth = wide * (0.65 + r() * 0.7); g.beginPath(); g.moveTo(x - cx * e, y - sy * e); g.quadraticCurveTo(x - sy * bend, y + cx * bend, x + cx * e, y + sy * e); g.stroke();
    }
    await rest();
  }
  weave(g, W, H, 0.10); const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fff3d01f"); f.addColorStop(0.5, "#fff3d000"); f.addColorStop(1, "#2a12001f"); g.fillStyle = f; g.fillRect(0, 0, W, H);
  return c;
}

const DARK = ["#0e3528", "#571022", "#122c5a", "#3a1743"], FOIL: [number, string][] = [[0, "#a9772c"], [0.2, "#e9c274"], [0.34, "#fff0c4"], [0.5, "#cf9a45"], [0.64, "#a9772c"], [0.82, "#f3d68e"], [1, "#b98436"]];
const foil = (g: G, x0: number, y0: number, x1: number, y1: number) => { const f = g.createLinearGradient(x0, y0, x1, y1); for (const [p, c] of FOIL) f.addColorStop(p, c); return f; };
const art = new Map<string, Promise<ImageBitmap | null>>();
const piece = (n: string) => { let p = art.get(n); if (!p) art.set(n, (p = file(`/art/${n}.webp`).then((b) => createImageBitmap(b)).catch(() => null))); return p; };
function tinted(b: ImageBitmap, color: string) { const [c, g] = sheet(b.width, b.height); g.drawImage(b, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
/** short words share a line, long ones get their own */
function rows(title: string) { const out: string[] = []; for (const w of title.split(/\s+/).filter(Boolean)) { const last = out[out.length - 1]; if (last && (last.length <= 3 || (w.length <= 2 && last.length < 9)) && last.length + w.length < 12) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out; }

/** a title as a picture of its own: big letters from edge to edge, and one ornament */
export async function wordArt(title: string, look: number, i: number, w = W): Promise<HTMLCanvasElement> {
  await ready(); const [c, g] = sheet(w, w * 1.25), u = w / W, kind = i % 4, dark = DARK[look] ?? DARK[0]; g.scale(u, u);
  const [flower, feather, palace] = await Promise.all([piece("marigold"), piece("feather"), piece("engraving")]);
  g.fillStyle = kind === 0 ? "#f8efdc" : kind === 2 ? foil(g, 0, 0, W, H) : dark; g.fillRect(0, 0, W, H); if (kind === 1 || kind === 3) { const f = g.createRadialGradient(W / 2, H * 0.3, 40, W / 2, H * 0.4, H * 0.8); f.addColorStop(0, "#ffffff1f"); f.addColorStop(1, "#0000004d"); g.fillStyle = f; g.fillRect(0, 0, W, H); }
  if (kind === 2) { g.fillStyle = "#f3d68e66"; g.fillRect(0, 0, W, H); }
  const line = kind === 0 ? dark : kind === 2 ? dark : "#d9ab55"; g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(34, 34, W - 68, H - 68); g.lineWidth = 1.6; g.strokeRect(47, 47, W - 94, H - 94);
  // the letters
  const box = { x: 86, w: W - 172, y: kind === 0 ? 232 : 100, h: kind === 0 ? 660 : 560 }, list = rows(title || "Us"), size = (t: string) => { g.font = "400 100px Rozha, Georgia, serif"; return Math.min(250, (box.w / Math.max(1, g.measureText(t).width)) * 100); };
  let sizes = list.map(size); const all = sizes.reduce((a, s) => a + s * 0.86, 0); if (all > box.h) sizes = sizes.map((s) => (s * box.h) / all); const high = sizes.reduce((a, s) => a + s * 0.86, 0);
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = kind === 1 ? foil(g, box.x, box.y, box.x + box.w, box.y + box.h) : kind === 3 ? "#fbefd4" : dark; let y = box.y + (box.h - high) / 2; list.forEach((t, k) => { y += sizes[k] * 0.86; g.font = `400 ${sizes[k]}px Rozha, Georgia, serif`; g.fillText(t, W / 2, y - sizes[k] * 0.11); });
  // and one ornament, never behind them
  if (kind === 0 && flower) for (let k = 0; k < 9; k++) { const x = 98 + k * 75.5, n = [3, 2, 1, 1, 1, 1, 1, 2, 3][k]; for (let j = 0; j < n; j++) g.drawImage(flower, x - 35, 54 + j * 52, 70, 70); }
  if (kind === 1 && feather) { g.save(); g.translate(W * 0.5, 816); g.rotate(1.32); const fh = 610, fw = (fh * feather.width) / feather.height; g.drawImage(feather, -fw / 2, -fh / 2, fw, fh); g.restore(); }
  if (kind === 2 && palace) { const pw = 480, ph = (pw * palace.height) / palace.width; g.drawImage(tinted(palace, dark), (W - pw) / 2, 940 - ph, pw, ph); }
  if (kind === 3) { const r = dice(i * 31 + 5); for (let k = 0; k < 2600; k++) { const t = r() * Math.PI * 2, d = Math.sqrt(r()) * (r() < 0.45 ? 1 : 0.96), hx = 16 * Math.sin(t) ** 3 * d, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * d; g.globalAlpha = 0.35 + r() * 0.65; g.fillStyle = d > 0.86 ? "#ffe9b0" : r() < 0.5 ? "#f7a7a0" : "#f3c98a"; const s = 1.2 + r() * 2.4; g.beginPath(); g.arc(W / 2 + hx * 7.6, 812 + hy * 7.6, s, 0, 7); g.fill(); } g.globalAlpha = 1; }
  weave(g, W, H, 0.07); return c;
}
/** what the four kinds are made of, the way museums say it */
export const KIND = ["Ink and marigolds on ivory", "Gold leaf and one peacock feather", "Ink on pure gold", "Two thousand small lights, one heart"];
/** I love you on paper, for a lantern */
export function lantern(text: string, lang: string) {
  const [c, g] = sheet(288, 352); g.fillStyle = "#ffcf8f"; g.fillRect(0, 0, 288, 352); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#5a2210";
  const rows: string[] = []; for (const w of text.split(/\s+/)) { const last = rows[rows.length - 1]; if (last && last.length + w.length < 9) rows[rows.length - 1] = `${last} ${w}`; else rows.push(w); }
  let s = 92; for (; s > 18; s -= 2) { g.font = `400 ${s}px Rozha, "Noto Serif", Georgia, serif`; if (rows.every((r) => g.measureText(r).width <= 236) && rows.length * s * 1.08 <= 216) break; }
  rows.forEach((r, i) => g.fillText(r, 144, 160 + (i - (rows.length - 1) / 2) * s * 1.08)); g.font = '400 24px Marcellus, Georgia, serif'; g.fillStyle = "#8a4a1c"; g.fillText(lang, 144, 312, 240); return c;
}
/** a canvas nobody has touched yet */
export function blank() { const [c, g] = sheet(W, H); g.fillStyle = "#e9dfc9"; g.fillRect(0, 0, W, H); const f = g.createRadialGradient(W * 0.4, H * 0.3, 20, W / 2, H / 2, H * 0.8); f.addColorStop(0, "#fff8e688"); f.addColorStop(1, "#8a704333"); g.fillStyle = f; g.fillRect(0, 0, W, H); weave(g, W, H, 0.22); return c; }
/** how far away things are: people in the middle are closer than the edges. Words stay flat */
export function depth(round: boolean) { const [c, g] = sheet(64, 80); g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 80); if (round) { const f = g.createRadialGradient(32, 46, 8, 32, 46, 58); f.addColorStop(0, "#fff"); f.addColorStop(0.45, "#ddd"); f.addColorStop(1, "#777"); g.fillStyle = f; g.fillRect(0, 0, 64, 80); } return c; }
