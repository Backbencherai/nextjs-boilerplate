import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping } from "three";
/** the numbers 0 to 9 above each other, for the wheels of a counter */
export function digits(font = '"Rozha One"') {
  const c = document.createElement("canvas"), W = 128, H = 1280, g = c.getContext("2d", { willReadFrequently: true })!; c.width = W; c.height = H; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `108px ${font}, "DM Serif Display", Georgia, serif`;
  for (let d = 0; d < 10; d++) { const s = String(d), m = g.measureText(s), y = H - (d + .5) * 128; g.fillText(s, W / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.format = RedFormat; t.internalFormat = "R8"; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return t;
}
