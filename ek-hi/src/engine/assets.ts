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

export async function json<T>(path: string): Promise<T> {
  return JSON.parse(await (await file(path)).text());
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

export type Shape = { P: Float32Array; N: Int8Array; U?: Float32Array; L?: Uint16Array; M?: Uint8Array; G?: Uint16Array; /** colour, light of the lamps, light of the film: four bytes each */ C?: Uint8Array; A?: Uint8Array; B?: Uint8Array; F: Uint16Array | Uint32Array; count: number };

const half = (h: number) => {
  const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
  return e === 0 ? s * m * 2 ** -24 : e === 31 ? 0 : s * (1 + m / 1024) * 2 ** (e - 15);
};

/** the shapes of a room, as written by studio/pack3d.py */
export async function shapes(path: string): Promise<Record<string, Shape>> {
  const buf = await (await file(path)).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Record<string, { count: number; lo: number[]; span: number[]; P: number; N: number; U?: number; L?: number; M?: number; G?: number; C?: number; A?: number; B?: number; F: number; tris: number; wide: boolean }>;
  const at = 4 + n;
  const out: Record<string, Shape> = {};
  for (const [name, h] of Object.entries(head)) {
    const q = new Uint16Array(buf.slice(at + h.P, at + h.P + h.count * 6));
    const P = new Float32Array(h.count * 3);
    for (let i = 0; i < P.length; i++) P[i] = h.lo[i % 3] + (q[i] / 65535) * h.span[i % 3];
    const s: Shape = { P, N: new Int8Array(buf.slice(at + h.N, at + h.N + h.count * 3)), count: h.count, F: h.wide ? new Uint32Array(buf.slice(at + h.F, at + h.F + h.tris * 12)) : new Uint16Array(buf.slice(at + h.F, at + h.F + h.tris * 6)) };
    if (h.U !== undefined) s.U = Float32Array.from(new Uint16Array(buf.slice(at + h.U, at + h.U + h.count * 4)), half);
    if (h.L !== undefined) s.L = new Uint16Array(buf.slice(at + h.L, at + h.L + h.count * 4));
    if (h.M !== undefined) s.M = new Uint8Array(buf.slice(at + h.M, at + h.M + h.count));
    if (h.G !== undefined) s.G = new Uint16Array(buf.slice(at + h.G, at + h.G + h.count * 2));
    for (const k of ["C", "A", "B"] as const) if (h[k] !== undefined) s[k] = new Uint8Array(buf.slice(at + h[k]!, at + h[k]! + h.count * 4));
    out[name] = s;
  }
  return out;
}
