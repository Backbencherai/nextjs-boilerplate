import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import { bitmap } from "./assets";

/** many small round pictures on one sheet: across times down of them. Row by row, from the upper left */
export async function atlas(ids: string[], part: (id: string) => [number, number, number], across: number, down: number, cell: number, rest: () => Promise<void> = async () => {}) {
  const c = document.createElement("canvas"); c.width = across * cell; c.height = down * cell; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high";
  for (let i = 0; i < ids.length && i < across * down; i++) { const b = await bitmap(`/photos/${ids[i]}.webp`, false, cell * 2.2), [x, y, r] = part(ids[i]), w = r * b.width, X = (i % across) * cell, Y = Math.floor(i / across) * cell; g.save(); g.beginPath(); g.rect(X, Y, cell, cell); g.clip(); g.drawImage(b, x * b.width - w, y * b.height - w, w * 2, w * 2, X, Y, cell, cell); g.restore(); b.close(); if (i % 3 === 2) await rest(); }
  const t = new CanvasTexture(c); t.flipY = false; t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return t;
}
