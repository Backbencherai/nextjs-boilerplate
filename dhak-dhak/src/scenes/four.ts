import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import { decode, file } from "../engine/assets";
import { light } from "../engine/light";
/** four tall photos on one sheet (two and two) */
export async function four(names: string[]) {
  const W = light ? 420 : 800, H = Math.round(W / .714), c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = W * 2; c.height = H * 2; g.fillStyle = "#1a0d10"; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 4; i++) { try { const b = await decode(await file(`/photos/${names[i % names.length]}.webp`)), s = Math.max(W / b.width, H / b.height), w = W / s, h = H / s; g.drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, (i % 2) * W, Math.floor(i / 2) * H, W, H); if ("close" in b) b.close(); } catch { /* that place stays dark */ } }
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.generateMipmaps = true; return t;
}
