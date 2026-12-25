import { ClampToEdgeWrapping, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MirroredRepeatWrapping, NoColorSpace, RedFormat, RGBAFormat, RepeatWrapping, SRGBColorSpace, Texture, UnsignedByteType } from "three";
import { bitmap } from "./assets";
import { light } from "./light";

export type TexOptions = { color?: boolean; wrap?: "clamp" | "repeat" | "mirror"; mips?: boolean; sharp?: number };
const WRAP = { clamp: ClampToEdgeWrapping, repeat: RepeatWrapping, mirror: MirroredRepeatWrapping };

export function fromBitmap(b: ImageBitmap | HTMLCanvasElement | HTMLVideoElement, o: TexOptions = {}) {
  const t = new Texture(b as ImageBitmap);
  t.colorSpace = o.color === false ? NoColorSpace : SRGBColorSpace;
  t.wrapS = t.wrapT = WRAP[o.wrap ?? "clamp"];
  t.generateMipmaps = o.mips !== false;
  t.minFilter = t.generateMipmaps ? LinearMipmapLinearFilter : LinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = o.sharp ?? 1;
  t.flipY = false;           // bitmap() has already turned it over
  t.needsUpdate = true;
  return t;
}

/** with little memory a large picture goes in at half its size */
export async function fit(b: ImageBitmap): Promise<ImageBitmap> {
  if (!light || Math.max(b.width, b.height) <= 1100) return b;
  try {
    const s = await createImageBitmap(b, { resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: "medium", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    if (s.width !== b.width >> 1) { s.close(); return b; } b.close(); return s;
  } catch { return b; }
}

/** only one value per dot (engravings, masks): a quarter of the memory */
export async function gray(path: string, wrap: "clamp" | "repeat" = "repeat") {
  const t = fromBitmap(await bitmap(path), { color: false, wrap, sharp: 8 }); t.format = RedFormat; t.internalFormat = "R8"; return t;
}
export async function tex(path: string, o: TexOptions = {}) {
  return fromBitmap(await fit(await bitmap(path)), o);
}

/** several pictures of the same size as one texture, so a whole room is drawn in one go */
export async function layers(paths: string[], size: number) {
  const data = new Uint8Array(size * size * 4 * paths.length);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  for (let i = 0; i < paths.length; i++) {
    const b = await bitmap(paths[i]);
    x.drawImage(b, 0, 0, size, size);
    b.close();
    data.set(x.getImageData(0, 0, size, size).data, i * size * size * 4);
  }
  const t = new DataArrayTexture(data, size, size, paths.length);
  t.format = RGBAFormat; t.type = UnsignedByteType;
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = MirroredRepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
