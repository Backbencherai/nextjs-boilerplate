import { decode } from "../../engine/assets";
import { canvas } from "../draw";

/** a small photo, large again. In small steps it stays smooth; then the edges come back, and a little grain hides the rest */
export async function smooth(b: Blob, w = 720): Promise<HTMLCanvasElement> {
  const im = await decode(b), h = Math.round((w * im.height) / im.width); let src: CanvasImageSource = im, sw = im.width;
  while (sw * 1.6 < w) { const k = sw * 1.5, [c, g] = canvas(k, (k * im.height) / im.width); g.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; }
  const [c, g] = canvas(w, h), [, k] = canvas(w, h), n = Math.max(24, im.width * .42), [t, q] = canvas(n, (n * im.height) / im.width); g.drawImage(src, 0, 0, w, h); q.drawImage(c, 0, 0, t.width, t.height); k.drawImage(t, 0, 0, w, h); if ("close" in im) im.close();
  const x = g.getImageData(0, 0, w, h), y = k.getImageData(0, 0, w, h).data, d = x.data; let s = 4; for (let i = 0; i < d.length; i += 4) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const z = (s / 0x7fffffff - .5) * 7; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + (d[i + j] - y[i + j]) * .62 + z; } g.putImageData(x, 0, 0); return c;
}
export const blobOf = (c: HTMLCanvasElement, q = .92) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
