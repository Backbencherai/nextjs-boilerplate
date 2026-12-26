import { ENAMELS } from "../../enamel";
import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import { afterHash, home, way } from "../two";
import { REASONS } from "./words";

/* A heart somebody made for somebody else. All of it, the names, the words, the small photos, travels inside its own link:
   nothing is stored anywhere, so there is no account and nothing to pay. */
export type Moment = { title: string; text: string; pic: Uint8Array | null };
export type Site = { a: string; b: string; look: number; why: number; moments: Moment[]; before: string; after: string; letter: string };
export const MOST = { name: 24, title: 28, text: 90, before: 120, after: 56, letter: 900, moments: 6, pics: 3 };
/** all photos of one heart together, so that the link can still be sent */
const BYTES = 6000; export const SHAPE = .7046;

/** letters the way a person counts them, also in writing where one sign is made of several */
const signsOf = (s: string) => { try { return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((q) => q.segment); } catch { return Array.from(s); } };
export const cut = (v: unknown, n: number) => (typeof v === "string" ? signsOf(v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "")).slice(0, n).join("").slice(0, n * 4) : "");
const number = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
/** anything can be typed in an address, so everything is checked and cut to size */
export function tidy(v: Partial<Record<keyof Site, unknown>>): Site {
  let pics = 0; const line = (q: unknown, n: number) => cut(q, n).replace(/\s+/g, " ").trim();
  return {
    a: line(v.a, MOST.name), b: line(v.b, MOST.name), look: number(v.look, ENAMELS.length), why: number(v.why, REASONS.length), before: line(v.before, MOST.before), after: line(v.after, MOST.after), letter: cut(v.letter, MOST.letter).trim(),
    moments: (Array.isArray(v.moments) ? (v.moments as Moment[]) : []).slice(0, MOST.moments).map((f) => ({ title: line(f?.title, MOST.title), text: line(f?.text, MOST.text), pic: f?.pic instanceof Uint8Array && f.pic.length > 40 && f.pic.length <= BYTES && pics++ < MOST.pics ? f.pic : null })).filter((f) => f.title || f.pic),
  };
}

/** names first, by themselves: the first page can show them before anything else is there */
export async function pack(site: Site): Promise<string> {
  const s = tidy(site), names = toB64(new TextEncoder().encode(JSON.stringify([s.a, s.b, s.look])));
  const words = new TextEncoder().encode(JSON.stringify([s.why, s.moments.map((f) => [f.title, f.text, f.pic ? 1 : 0]), s.before, s.after, s.letter])), small = await squeeze(words), body = small && small.length < words.length ? small : words;
  const pics = s.moments.map((f) => f.pic).filter((p): p is Uint8Array => !!p), all = new Uint8Array(3 + body.length + pics.reduce((n, p) => n + 2 + p.length, 0));
  all.set([body === words ? 0 : 1, body.length >> 8, body.length & 255]); all.set(body, 3); let at = 3 + body.length;
  for (const p of pics) { all.set([p.length >> 8, p.length & 255], at); all.set(p, at + 2); at += 2 + p.length; }
  return `${names}.${sealed(toB64(all))}`;
}
export async function unpack(code: string): Promise<Site | null> {
  try {
    const [names, data] = code.split("."), s = unsealed(data); if (!s || code.length > 26000 || names.length > 1200) return null;
    const [a, b, look] = JSON.parse(new TextDecoder().decode(fromB64(names))) as unknown[], all = fromB64(s), n = (all[1] << 8) | all[2]; if (all[0] > 1 || 3 + n > all.length) return null;
    const body = all.slice(3, 3 + n), v = JSON.parse(new TextDecoder().decode(all[0] ? await unsqueeze(body) : body)) as unknown[]; if (!Array.isArray(v) || !Array.isArray(v[1])) return null;
    let at = 3 + n; const moments = (v[1] as unknown[][]).map((f): Moment => { let pic: Uint8Array | null = null; if (f[2] && at + 2 <= all.length) { const l = (all[at] << 8) | all[at + 1]; pic = all.slice(at + 2, at + 2 + l); at += 2 + l; } return { title: String(f[0] ?? ""), text: String(f[1] ?? ""), pic }; });
    const site = tidy({ a, b, look, why: v[0], moments, before: v[2], after: v[3], letter: v[4] }); return site.a && site.b ? site : null;
  } catch { return null; }
}
export const siteLink = (code: string) => { const h = home(); return h && `${h}#u=${code}`; };
/** more: a pulse, a name or an order that came along with it */
export type Made = { site: Site; code: string; more: { what: "beat" | "sign" | "order"; code: string } | null };
const KINDS = { b: "beat", s: "sign", o: "order" } as const;
export async function readSite(hash: string): Promise<Made | null> {
  const h = afterHash(hash, "u"); if (!h) return null; const [names, data, x] = h.split("."); if (!data) return null;
  const code = `${names}.${data}`, site = await unpack(code); if (!site) return null; const kind = x ? KINDS[x[0] as keyof typeof KINDS] : undefined;
  way.link = (at, what, c) => `${at}#u=${code}.${what[0]}${c}`; return { site, code, more: kind && x ? { what: kind, code: x.slice(1) } : null };
}

/** a photo becomes a very small file. of: how many of them share the space */
export async function shrink(from: HTMLCanvasElement, of: number): Promise<Uint8Array | null> {
  const goal = Math.floor(BYTES / Math.max(1, of)) - 20, w0 = of < 2 ? 196 : of < 3 ? 172 : 150;
  const at = (w: number) => { let src = from; while (src.width > w * 2.2) { const t = document.createElement("canvas"); t.width = Math.round(src.width / 2); t.height = Math.round(src.height / 2); const q = t.getContext("2d")!; q.imageSmoothingQuality = "high"; q.drawImage(src, 0, 0, t.width, t.height); src = t; } const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w / SHAPE); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); return c; };
  for (const w of [w0, Math.round(w0 * .84), 108]) { const c = at(w); for (const type of ["image/webp", "image/jpeg"]) for (const q of [.72, .6, .48, .38, .28]) { const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, q)); if (!b || b.type !== type) break; if (b.size <= goal) return new Uint8Array(await b.arrayBuffer()); } }
  return null;
}
export const picBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: b[0] === 0x52 && b[1] === 0x49 ? "image/webp" : "image/jpeg" });
