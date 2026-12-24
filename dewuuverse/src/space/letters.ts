import { fromBitmap } from "../engine/tex";

/** a word (or a few lines) as a soft-edged picture: white where the letters are */
export async function lettering(lines: string[], o: { weight?: number; font?: string; gap?: number; px?: number; space?: number } = {}) {
  const { weight = 800, font = "Unbounded", gap = 1.12, px = 220, space = .01 } = o, face = `${weight} ${px}px "${font}", "Noto Sans Devanagari", sans-serif`;
  try { await document.fonts.load(face, lines.join("")); } catch { /* the letters of the phone will do */ }
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!; g.font = face; if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${space}em`;
  const wide = Math.max(...lines.map((l) => g.measureText(l).width)), pad = px * .32, big = 2048 / Math.max(2048, wide + pad * 2);
  c.width = Math.ceil((wide + pad * 2) * big); c.height = Math.ceil((px * gap * (lines.length - 1) + px * .74 + pad * 2) * big);
  g.scale(big, big); g.font = face; if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${space}em`; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  lines.forEach((l, i) => g.fillText(l, (wide + pad * 2) / 2, pad + px * .73 + i * px * gap));
  return { canvas: c, aspect: c.width / c.height, /** how much of the width the letters fill */ fill: wide / (wide + pad * 2) };
}

/** the same as a texture, turned the right way for the shaders */
export async function letterTexture(lines: string[], o: Parameters<typeof lettering>[1] = {}) {
  const l = await lettering(lines, o), f = document.createElement("canvas"), g = f.getContext("2d")!; f.width = l.canvas.width; f.height = l.canvas.height;
  g.translate(0, f.height); g.scale(1, -1); g.drawImage(l.canvas, 0, 0);
  return { ...l, texture: fromBitmap(f, { color: false }) };
}

/** n places inside the letters, more of them along the edges; x from -.5 to .5, y in the same measure */
export function scatter(canvas: HTMLCanvasElement, n: number, edge = .5, seed = 5) {
  const w = canvas.width, h = canvas.height, d = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
  const rim: number[] = [], all: number[] = [], s = 2, k = Math.max(2, Math.round(w / 420));
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) if (on(x, y)) { const i = y * w + x; all.push(i); if (!on(x - k, y) || !on(x + k, y) || !on(x, y - k) || !on(x, y + k)) rim.push(i); }
  const out = new Float32Array(n * 2); let q = seed; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  if (!all.length) return out;
  for (let i = 0; i < n; i++) { const from = rim.length && r() < edge ? rim : all, p = from[(r() * from.length) | 0]; out[i * 2] = ((p % w) + r() * s) / w - .5; out[i * 2 + 1] = (.5 - (Math.floor(p / w) + r() * s) / h) * (h / w); }
  return out;
}
