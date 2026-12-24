import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import type { Signs } from "../../lib/ink";
import { afterHash, home, readSigns, signCode, way } from "../deed/keep";

/* A museum somebody built for somebody else. All of it, the names, the words, the small pictures,
   travels inside its own link: nothing is stored anywhere, so there is no account and nothing to pay. */

export type Frame = { title: string; text: string; pic: Uint8Array | null };
export type Site = { a: string; b: string; word: string; look: number; why: number; frames: Frame[]; letter: string };
/** name of the colour, and two shades of it for paper */
export const LOOKS = [["Peacock", "#0f4f58", "#0a3138"], ["Ruby", "#8a2337", "#5c1224"], ["Sapphire", "#24509a", "#143061"], ["Plum", "#6a3472", "#3f1b48"]] as const;
/** the same for the silk on the walls, as light; the first one is woven that way */
export const SILK: (readonly [number, number, number] | null)[] = [null, [3.5, 0.20, 0.46], [0.24, 0.95, 4.7], [2.2, 0.42, 2.7]];
export const MOST = { name: 24, word: 9, title: 30, text: 150, letter: 1000, frames: 6, pics: 3 };
/** all pictures of one museum together, so that the link can still be sent */
const BYTES = 6000;

export const cut = (v: unknown, n: number) => (typeof v === "string" ? Array.from(v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "")).slice(0, n).join("") : "");
/** golden letters exist for A to Z, numbers and & . ' - */
export const letters = (s: string, done = true) => { const w = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[\u2018\u2019]/g, "'").replace(/[^A-Z0-9&.' -]/g, "").slice(0, MOST.word); return done ? w.trim() : w.trimStart(); };
const number = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);

/** anything can be typed in an address, so everything is checked and cut to size */
export function tidy(v: Partial<Record<keyof Site, unknown>>): Site {
  let pics = 0;
  return {
    a: cut(v.a, MOST.name).trim(), b: cut(v.b, MOST.name).trim(), word: letters(String(v.word ?? "")), look: number(v.look, LOOKS.length), why: number(v.why, 12), letter: cut(v.letter, MOST.letter).trim(),
    frames: (Array.isArray(v.frames) ? (v.frames as Frame[]) : []).slice(0, MOST.frames).map((f) => ({ title: cut(f?.title, MOST.title).trim(), text: cut(f?.text, MOST.text).trim(), pic: f?.pic instanceof Uint8Array && f.pic.length > 40 && f.pic.length <= BYTES && pics++ < MOST.pics ? f.pic : null })).filter((f) => f.title || f.pic),
  };
}

/** names first, by themselves: the ticket can be printed with them before anything else is there */
export async function pack(site: Site): Promise<string> {
  const s = tidy(site), names = toB64(new TextEncoder().encode(JSON.stringify([s.a, s.b, s.word, s.look])));
  const words = new TextEncoder().encode(JSON.stringify([s.why, s.frames.map((f) => [f.title, f.text, f.pic ? 1 : 0]), s.letter])), small = await squeeze(words), body = small && small.length < words.length ? small : words;
  const pics = s.frames.map((f) => f.pic).filter((p): p is Uint8Array => !!p), all = new Uint8Array(3 + body.length + pics.reduce((n, p) => n + 2 + p.length, 0));
  all.set([body === words ? 0 : 1, body.length >> 8, body.length & 255]); all.set(body, 3); let at = 3 + body.length;
  for (const p of pics) { all.set([p.length >> 8, p.length & 255], at); all.set(p, at + 2); at += 2 + p.length; }
  return `${names}.${sealed(toB64(all))}`;
}
export async function unpack(code: string): Promise<Site | null> {
  try {
    const [names, data] = code.split("."), s = unsealed(data); if (!s || code.length > 24000 || names.length > 600) return null;
    const [a, b, word, look] = JSON.parse(new TextDecoder().decode(fromB64(names))) as unknown[], all = fromB64(s), n = (all[1] << 8) | all[2]; if (all[0] > 1 || 3 + n > all.length) return null;
    const body = all.slice(3, 3 + n), v = JSON.parse(new TextDecoder().decode(all[0] ? await unsqueeze(body) : body)) as unknown[]; if (!Array.isArray(v) || !Array.isArray(v[1])) return null;
    let at = 3 + n; const frames = (v[1] as unknown[][]).map((f): Frame => { let pic: Uint8Array | null = null; if (f[2] && at + 2 <= all.length) { const l = (all[at] << 8) | all[at + 1]; pic = all.slice(at + 2, at + 2 + l); at += 2 + l; } return { title: String(f[0] ?? ""), text: String(f[1] ?? ""), pic }; });
    const site = tidy({ a, b, word, look, why: v[0], frames, letter: v[2] }); return site.a && site.b && site.word ? site : null;
  } catch { return null; }
}
export const siteLink = (code: string, signs?: Signs) => { const h = home(); return h && `${h}#for=${code}${signs && (signs.a || signs.b) ? `.${signCode(signs)}` : ""}`; };
export type Made = { site: Site; code: string; signs: Signs };
export async function readSite(hash: string): Promise<Made | null> {
  const h = afterHash(hash, "for"); if (!h) return null; const [names, data, sign] = h.split("."); if (!data) return null;
  const code = `${names}.${data}`, site = await unpack(code); if (!site) return null;
  way.sign = (at, s) => `${at}#for=${code}.${signCode(s)}`; return { site, code, signs: (sign && readSigns(sign)) || {} };
}

/** a canvas becomes a very small file. of: how many pictures share the space */
export async function shrink(from: HTMLCanvasElement, of: number): Promise<Uint8Array | null> {
  const goal = Math.floor(BYTES / Math.max(1, of)) - 20, w0 = of < 2 ? 184 : of < 3 ? 160 : 140;
  const at = (w: number) => { let src = from; while (src.width > w * 2.2) { const t = document.createElement("canvas"); t.width = Math.round(src.width / 2); t.height = Math.round(src.height / 2); const q = t.getContext("2d")!; q.imageSmoothingQuality = "high"; q.drawImage(src, 0, 0, t.width, t.height); src = t; } const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * 1.25); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); return c; };
  for (const w of [w0, Math.round(w0 * 0.84), 100]) { const c = at(w); for (const type of ["image/webp", "image/jpeg"]) for (const q of [0.72, 0.6, 0.48, 0.38, 0.28]) { const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, q)); if (!b || b.type !== type) break; if (b.size <= goal) return new Uint8Array(await b.arrayBuffer()); } }
  return null;
}
export const picBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: b[0] === 0x52 && b[1] === 0x49 ? "image/webp" : "image/jpeg" });
