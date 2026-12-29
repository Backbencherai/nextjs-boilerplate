import { WHENS, type When } from "../../home/when";
import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import { afterHash, home, way, type What } from "../two";
import { REASONS } from "./words";

/* All of this, made by somebody for somebody else. The names, the words, the small photos: everything travels inside its own
   link. Nothing is stored anywhere, so there is no account and nothing to pay. */
export type Moment = { title: string; text: string; pic: Uint8Array | null };
export type Site = { a: string; b: string; /** what the dew writes. Empty: the first name */ pet: string; /** which hour it is in the garden; 0 is the one outside */ hour: number; why: number; /** always five */ moments: Moment[]; last: string; letter: string; /** a song on YouTube, only its number there */ tune: string };
export const MOST = { name: 24, pet: 14, title: 26, text: 64, last: 48, letter: 900, moments: 5, pics: 3 };
export const HOURS: (When | null)[] = [null, ...WHENS.map(([w]) => w)];
/** all photos together, so that the link can still be sent */
const BYTES = 9000;

/** letters the way a person counts them, also in writing where one sign is made of several */
const signsOf = (s: string) => { try { return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((q) => q.segment); } catch { return Array.from(s); } };
const cut = (v: unknown, n: number) => (typeof v === "string" ? signsOf(v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "")).slice(0, n).join("").slice(0, n * 4) : "");
const number = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
/** a name that fits on a leaf */
export const short = (name: string) => { const n = name.trim(); return n.length > 12 ? n.split(/\s+/)[0] : n; };
/** the number of a song, out of any address somebody copies */
export const tuneOf = (s: string) => (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : /(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live|v)\/)([\w-]{11})(?![\w-])/.exec(s)?.[1] ?? "");
/** anything can be typed in an address, so everything is checked and cut to size. What was left empty says what it would have said */
export function tidy(v: Partial<Record<keyof Site, unknown>>): Site {
  let pics = 0; const line = (q: unknown, n: number) => cut(q, n).replace(/\s+/g, " ").trim(), m = Array.isArray(v.moments) ? (v.moments as (Moment | undefined)[]) : [], why = number(v.why, REASONS.length), r = REASONS[why];
  return {
    a: line(v.a, MOST.name), b: line(v.b, MOST.name), pet: line(v.pet, MOST.pet), hour: number(v.hour, HOURS.length), why, last: line(v.last, MOST.last) || r.last, letter: cut(v.letter, MOST.letter).trim(), tune: typeof v.tune === "string" && /^[\w-]{11}$/.test(v.tune) ? v.tune : "",
    moments: r.moments.map(([t], i) => { const f = m[i], pic = f?.pic instanceof Uint8Array && f.pic.length > 40 && f.pic.length <= BYTES && pics++ < MOST.pics ? f.pic : null; return { title: line(f?.title, MOST.title) || (pic ? "" : t), text: line(f?.text, MOST.text), pic }; }),
  };
}

/** names first, by themselves: the first page writes them on the glass before anything else is there. What nobody has changed is only a 0 */
export async function pack(site: Site): Promise<string> {
  const s = tidy(site), r = REASONS[s.why], or = (a: string, b: string) => (a === b ? 0 : a), names = toB64(new TextEncoder().encode(JSON.stringify([s.a, s.b, s.pet || short(s.b)])));
  const words = new TextEncoder().encode(JSON.stringify([s.why, s.moments.map((f, i) => [or(f.title, r.moments[i][0]), or(f.text, r.moments[i][1]), f.pic ? 1 : 0]), or(s.last, r.last), or(s.letter, r.letter), s.tune || 0, s.hour])), small = await squeeze(words), body = small && small.length < words.length ? small : words;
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
    const moments = (v[1] as unknown[]).slice(0, MOST.moments).map((q, i) => { const f = Array.isArray(q) ? q : []; let pic: Uint8Array | null = null; if (f[2] && at + 2 <= all.length) { const l = (all[at] << 8) | all[at + 1]; pic = all.slice(at + 2, at + 2 + l); at += 2 + l; } return { title: or(f[0], r.moments[i][0]), text: or(f[1], r.moments[i][1]), pic }; });
    const site = tidy({ a, b, pet, hour: v[5], why, moments: moments as Moment[], last: or(v[2], r.last), letter: or(v[3], r.letter), tune: v[4] }); return site.a && site.b ? site : null;
  } catch { return null; }
}
export const siteLink = (code: string) => { const h = home(); return h && `${h}#u=${code}`; };
/** more: a signature, an order, something written on the window, or the other half of a picture that came along with it */
export type Made = { site: Site; code: string; more: { what: What; code: string } | null };
const KINDS: Record<string, What> = { d: "deed", o: "order", m: "mist", s: "side" };
export async function readSite(hash: string): Promise<Made | null> {
  const h = afterHash(hash, "u"); if (!h) return null; const [names, data, x] = h.split("."); if (!data) return null;
  const code = `${names}.${data}`, site = await unpack(code); if (!site) return null; const kind = x ? KINDS[x[0]] : undefined;
  way.link = (at, what, c) => `${at}#u=${code}.${what[0]}${c}`; return { site, code, more: kind && x ? { what: kind, code: x.slice(1) } : null };
}

/** how small they may get: dots in a row, and how carefully they are written down */
const STEPS: [number, number][] = [[320, .78], [320, .66], [288, .62], [264, .58], [240, .56], [220, .52], [204, .50], [188, .46], [172, .44], [156, .42], [144, .38], [128, .34], [112, .30], [98, .26], [84, .22], [72, .18]];
const at = (from: HTMLCanvasElement, w: number) => { let src = from; while (src.width > w * 2.2) { const t = document.createElement("canvas"); t.width = Math.round(src.width / 2); t.height = Math.round(src.height / 2); const q = t.getContext("2d")!; q.imageSmoothingQuality = "high"; q.drawImage(src, 0, 0, t.width, t.height); src = t; } const c = document.createElement("canvas"); c.width = c.height = w; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, w, w); return c; };
const written = async (c: HTMLCanvasElement, q: number) => { for (const type of ["image/webp", "image/jpeg"]) { const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, q)); if (b && b.type === type) return b; } return null; };
/** photos become very small files, as square as they were cut. All of them are equally good, and together they are not too large */
export async function shrink(list: HTMLCanvasElement[]): Promise<(Uint8Array | null)[]> {
  const all = async (k: number) => { const [w, q] = STEPS[k]; return Promise.all(list.map((c) => written(at(c, w), q))); }, fits = (b: (Blob | null)[]) => b.reduce((n, x) => n + (x?.size ?? 0), 0) <= BYTES; let lo = 0, hi = STEPS.length - 1, best: (Blob | null)[] | null = null;
  while (lo <= hi) { const k = (lo + hi) >> 1, b = await all(k); if (fits(b)) { best = b; hi = k - 1; } else lo = k + 1; }
  return Promise.all(list.map(async (_, i) => { const b = best?.[i]; return b ? new Uint8Array(await b.arrayBuffer()) : null; }));
}
export const picBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: b[0] === 0x52 && b[1] === 0x49 ? "image/webp" : "image/jpeg" });
