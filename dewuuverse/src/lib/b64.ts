/* Bytes as letters that are safe in a link: A-Z a-z 0-9 - _ */

export const toB64 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** two letters at the end of a link that only fit when nothing of it got lost on the way */
export const check = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  const A = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  h >>>= 0;
  return A[h % A.length] + A[Math.floor(h / A.length) % A.length];
};
export const sealed = (s: string) => s + check(s);
export const unsealed = (s: string) => (s.length > 2 && check(s.slice(0, -2)) === s.slice(-2) ? s.slice(0, -2) : null);

/** words get about half as long; browsers that can't do it send them as they are */
export async function squeeze(b: Uint8Array): Promise<Uint8Array | null> {
  try {
    const s = new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch {
    return null;
  }
}
/** and back. Never more than `most` bytes, however small the link looked */
export async function unsqueeze(b: Uint8Array, most = 60000): Promise<Uint8Array> {
  const r = new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > most) {
      void r.cancel();
      throw new Error("too long");
    }
    parts.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}
