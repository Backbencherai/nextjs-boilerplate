/* Where every file comes from. In the single-file build they are all inside the page and
   arrive one after another while it loads; on a normal server they are fetched. */

type Pack = { get(path: string): Promise<Blob | null> };
declare global {
  interface Window {
    __pack?: Pack;
  }
}

const kept = new Map<string, Promise<Blob>>();

export function file(path: string): Promise<Blob> {
  let p = kept.get(path);
  if (!p) {
    p = (async () => {
      const mine = own.get(path); if (mine) return mine();
      const inside = await window.__pack?.get(path);
      if (inside) return inside;
      const r = await fetch(path);
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.blob();
    })();
    kept.set(path, p);
    p.catch(() => kept.delete(path));
  }
  return p;
}

/** a file that is made right here, when somebody asks for it */
export function give(path: string, make: () => Promise<Blob>) { let p: Promise<Blob> | null = null; own.set(path, () => (p ??= make())); }
const own = new Map<string, () => Promise<Blob>>();

const urls = new Map<string, string>();
/** an address for <img src> */
export async function url(path: string) {
  let u = urls.get(path);
  if (!u) urls.set(path, (u = URL.createObjectURL(await file(path))));
  return u;
}

const OPTIONS = { premultiplyAlpha: "none", colorSpaceConversion: "none" } as const;
/** older iPhones do not turn a picture over while they decode it. Asked once, with a picture of two dots */
let turns: Promise<boolean> | null = null;
const canTurn = () => (turns ??= (async () => {
  try {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
    c.width = 1; c.height = 2; g.fillStyle = "#f00"; g.fillRect(0, 0, 1, 1); g.fillStyle = "#00f"; g.fillRect(0, 1, 1, 1);
    const b = await createImageBitmap((await new Promise<Blob | null>((r) => c.toBlob(r)))!, { imageOrientation: "flipY", ...OPTIONS });
    g.clearRect(0, 0, 1, 2); g.drawImage(b, 0, 0); b.close();
    return g.getImageData(0, 0, 1, 1).data[0] < 128;
  } catch { return false; }
})());

/** decodes without asking for anything special; every browser can do that */
export async function decode(b: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try { return await createImageBitmap(b); } catch { /* the long way */ }
  const u = URL.createObjectURL(b), im = new Image();
  try { im.src = u; await im.decode(); return im; } finally { URL.revokeObjectURL(u); }
}

/** a decoded picture, the first row at the bottom (the way textures want it) */
export async function bitmap(path: string, flip = true, w = 0): Promise<ImageBitmap> {
  const b = await file(path);
  if (await canTurn()) return createImageBitmap(b, { imageOrientation: flip ? "flipY" : "from-image", ...OPTIONS, ...(w ? { resizeWidth: w, resizeQuality: "high" as const } : {}) });
  const d = await decode(b), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
  const k = w ? Math.min(1, w / d.width) : 1; c.width = Math.round(d.width * k); c.height = Math.round(d.height * k);
  if (flip) { g.translate(0, c.height); g.scale(1, -1); }
  g.drawImage(d, 0, 0, c.width, c.height); if ("close" in d) d.close();
  return Object.assign(c, { close() { c.width = c.height = 0; } }) as unknown as ImageBitmap;
}
