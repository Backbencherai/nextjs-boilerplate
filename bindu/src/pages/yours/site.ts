import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import { PAINTS } from "../../world/wood";
import { afterHash, home, way, type What } from "../two";
import { DOLLS, KINDS, type Kind, type Pair } from "./toys";
import { REASONS } from "./words";

/* All of this, made by somebody for somebody else. The names, the words, the small photos: everything travels inside its own
   link. Nothing is stored anywhere, so there is no account and nothing to pay. */
export type Moment = { /** what the toys are doing there, as long as there is no photo */ kind: Kind; text: string; pic: Uint8Array | null };
export type Site = { a: string; b: string; /** what they are called at home. Empty: the first name */ pet: string; /** how it is written in wood. Empty: like that */ sign: string; /** which dolls: the one it is for, the one who made it */ pair: Pair; /** which box of paint */ paint: number; why: number; /** always five */ moments: Moment[]; last: string; letter: string; /** a song on YouTube, only its number there */ tune: string };
export const MOST = { name: 24, pet: 14, sign: 14, text: 46, last: 40, letter: 900, moments: 5, pics: 3 };
/** width by height of a photo, as it is cut */
export const SHAPE = .75;
/** all photos together, so that the link can still be sent */
const BYTES = 9000;

/** letters the way a person counts them, also in writing where one sign is made of several */
const signsOf = (s: string) => { try { return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((q) => q.segment); } catch { return Array.from(s); } };
const cut = (v: unknown, n: number) => (typeof v === "string" ? signsOf(v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "")).slice(0, n).join("").slice(0, n * 4) : "");
const number = (v: unknown, n: number, or = 0) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : or);
/** a name that fits onto one board */
export const short = (name: string) => { const n = name.trim(); return n.length > 12 ? n.split(/\s+/)[0] : n; };
/** the number of a song, out of any address somebody copies */
export const tuneOf = (s: string) => (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : /(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live|v)\/)([\w-]{11})(?![\w-])/.exec(s)?.[1] ?? "");
/** anything can be typed in an address, so everything is checked and cut to size. What was left empty says what it would have said */
export function tidy(v: Partial<Record<keyof Site, unknown>>): Site {
  let pics = 0; const line = (q: unknown, n: number) => cut(q, n).replace(/\s+/g, " ").trim(), m = Array.isArray(v.moments) ? (v.moments as (Moment | undefined)[]) : [], why = number(v.why, REASONS.length), r = REASONS[why], pair = Array.isArray(v.pair) ? v.pair : [];
  return {
    a: line(v.a, MOST.name), b: line(v.b, MOST.name), pet: line(v.pet, MOST.pet), sign: line(v.sign, MOST.sign), pair: [number(pair[0], DOLLS.length, 0), number(pair[1], DOLLS.length, 4)], paint: number(v.paint, PAINTS.length), why, last: line(v.last, MOST.last) || r.last, letter: cut(v.letter, MOST.letter).trim(), tune: typeof v.tune === "string" && /^[\w-]{11}$/.test(v.tune) ? v.tune : "",
    moments: r.moments.map(([k], i) => { const f = m[i], pic = f?.pic instanceof Uint8Array && f.pic.length > 40 && f.pic.length <= BYTES && pics++ < MOST.pics ? f.pic : null; return { kind: f && KINDS.includes(f.kind) ? f.kind : k, text: line(f?.text, MOST.text), pic }; }),
  };
}

/** names first, by themselves: the first page says them before anything else is there. What nobody has changed is only a 0 */
export async function pack(site: Site): Promise<string> {
  const s = tidy(site), r = REASONS[s.why], or = (a: string, b: string) => (a === b ? 0 : a), names = toB64(new TextEncoder().encode(JSON.stringify([s.a, s.b, s.pet || short(s.b)])));
  const words = new TextEncoder().encode(JSON.stringify([s.why, s.moments.map((f, i) => [or(f.text, r.moments[i][1]), f.kind === r.moments[i][0] ? 0 : KINDS.indexOf(f.kind) + 1, f.pic ? 1 : 0]), or(s.last, r.last), or(s.letter, r.letter), s.tune || 0, s.paint, s.pair, s.sign || 0])), small = await squeeze(words), body = small && small.length < words.length ? small : words;
  const pics = s.moments.map((f) => f.pic).filter((p): p is Uint8Array => !!p), all = new Uint8Array(3 + body.length + pics.reduce((n, p) => n + 2 + p.length, 0));
  all.set([body === words ? 0 : 1, body.length >> 8, body.length & 255]); all.set(body, 3); let at = 3 + body.length;
  for (const p of pics) { all.set([p.length >> 8, p.length & 255], at); all.set(p, at + 2); at += 2 + p.length; }
  return `${names}.${sealed(toB64(all))}`;
}
export async function unpack(code: string): Promise<Site | null> {
  try {
    const [names, data] = code.split("."), s = unsealed(data); if (!s || code.length > 26000 || names.length > 1200) return null;
    const [a, b, pet] = JSON.parse(new TextDecoder().decode(fromB64(names))) as unknown[], all = fromB64(s), n = (all[1] << 8) | all[2]; if (all[0] > 1 || 3 + n > all.length) return null;
    const body = all.slice(3, 3 + n), v = JSON.parse(new TextDecoder().decode(all[0] ? await unsqueeze(body) : body)) as unknown[]; if (!Array.isArray(v) || !Array.isArray(v[1])) return null;
    const why = number(v[0], REASONS.length), r = REASONS[why], or = (q: unknown, d: string) => (q === 0 || q === undefined ? d : q); let at = 3 + n;
    const moments = (v[1] as unknown[]).slice(0, MOST.moments).map((q, i) => { const f = Array.isArray(q) ? q : []; let pic: Uint8Array | null = null; if (f[2] && at + 2 <= all.length) { const l = (all[at] << 8) | all[at + 1]; pic = all.slice(at + 2, at + 2 + l); at += 2 + l; } return { text: or(f[0], r.moments[i][1]), kind: KINDS[Number(f[1]) - 1] ?? r.moments[i][0], pic }; });
    const site = tidy({ a, b, pet, sign: v[7], pair: v[6], paint: v[5], why, moments: moments as Moment[], last: or(v[2], r.last), letter: or(v[3], r.letter), tune: v[4] }); return site.a && site.b ? site : null;
  } catch { return null; }
}
export const siteLink = (code: string) => { const h = home(); return h && `${h}#u=${code}`; };
/** more: a thumb, an order, a bracelet, a tune or a dare that came along with it */
export type Made = { site: Site; code: string; more: { what: What; code: string } | null };
const KEYS: Record<string, What> = { d: "deed", o: "order", b: "bead", t: "tune", c: "carrom" };
export async function readSite(hash: string): Promise<Made | null> {
  const h = afterHash(hash, "u"); if (!h) return null; const [names, data, x] = h.split("."); if (!data) return null;
  const code = `${names}.${data}`, site = await unpack(code); if (!site) return null; const what = x ? KEYS[x[0]] : undefined;
  way.link = (at, w, c) => `${at}#u=${code}.${w[0]}${c}`; return { site, code, more: what && x ? { what, code: x.slice(1) } : null };
}

/** how small they may get: dots in a row, and how carefully they are written down */
const STEPS: [number, number][] = [[300, .78], [300, .66], [270, .62], [246, .58], [224, .56], [204, .52], [188, .50], [172, .46], [158, .44], [144, .42], [132, .38], [118, .34], [104, .30], [90, .26], [78, .22], [66, .18]];
const at = (from: HTMLCanvasElement, w: number) => { let src = from; while (src.width > w * 2.2) { const t = document.createElement("canvas"); t.width = Math.round(src.width / 2); t.height = Math.round(src.height / 2); const q = t.getContext("2d")!; q.imageSmoothingQuality = "high"; q.drawImage(src, 0, 0, t.width, t.height); src = t; } const c = document.createElement("canvas"); c.width = w; c.height = Math.round((w * from.height) / from.width); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); return c; };
const written = async (c: HTMLCanvasElement, q: number) => { for (const type of ["image/webp", "image/jpeg"]) { const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, q)); if (b && b.type === type) return b; } return null; };
/** photos become very small files, in the shape they were cut. All of them are equally good, and together they are not too large */
export async function shrink(list: HTMLCanvasElement[]): Promise<(Uint8Array | null)[]> {
  const all = async (k: number) => { const [w, q] = STEPS[k]; return Promise.all(list.map((c) => written(at(c, w), q))); }, fits = (b: (Blob | null)[]) => b.reduce((n, x) => n + (x?.size ?? 0), 0) <= BYTES; let lo = 0, hi = STEPS.length - 1, best: (Blob | null)[] | null = null;
  while (lo <= hi) { const k = (lo + hi) >> 1, b = await all(k); if (fits(b)) { best = b; hi = k - 1; } else lo = k + 1; }
  return Promise.all(list.map(async (_, i) => { const b = best?.[i]; return b ? new Uint8Array(await b.arrayBuffer()) : null; }));
}
export const picBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: b[0] === 0x52 && b[1] === 0x49 ? "image/webp" : "image/jpeg" });
