import { check, fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../lib/b64";
import type { Signs, Who } from "../lib/ink";
import { afterHash, home, readSigns, signCode } from "../lib/paper";
import { load, save } from "../lib/store";

/* ──────────────────────────────────────────────────────────────
   A little website somebody made for somebody. All of it, the names, the
   words, even a small photo, travels inside its own link: nothing is
   stored anywhere, so there is no account and nothing to pay for.
   ────────────────────────────────────────────────────────────── */

export const LOOKS = ["hearts", "letter", "stars", "ask", "movie", "tape"] as const;
export type Look = (typeof LOOKS)[number];

export type Site = {
  look: Look;
  /** who made it, and who it is for */
  a: string;
  b: string;
  /** what they call them */
  nick: string;
  /** one line, big */
  head: string;
  /** the letter, with empty lines between the parts */
  text: string;
  why: string[];
  /** together since, as 2024-02-14 */
  since: string;
  /** asked at the end */
  ask: string;
  color: number;
  paper: boolean;
  /** a photo of about 120 × 150, as a file */
  pic: Uint8Array | null;
};

export const COLORS = 5;
const MOST = { name: 24, head: 60, text: 900, why: 90, whys: 8, ask: 80, pic: 5200 };
export const LIMIT = MOST;

const cut = (v: unknown, n: number) => (typeof v === "string" ? Array.from(v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "")).slice(0, n).join("") : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(+new Date(v)) ? v : "");

/** anything can be typed in an address, so everything is checked and cut to size */
export function tidy(v: Partial<Record<keyof Site, unknown>>): Site {
  return {
    look: LOOKS.includes(v.look as Look) ? (v.look as Look) : "hearts",
    a: cut(v.a, MOST.name).trim(),
    b: cut(v.b, MOST.name).trim(),
    nick: cut(v.nick, MOST.name).trim(),
    head: cut(v.head, MOST.head).trim(),
    text: cut(v.text, MOST.text).trim(),
    why: (Array.isArray(v.why) ? v.why : []).map((w) => cut(w, MOST.why).trim()).filter(Boolean).slice(0, MOST.whys),
    since: date(v.since),
    ask: cut(v.ask, MOST.ask).trim(),
    color: Number.isInteger(v.color) && (v.color as number) >= 0 && (v.color as number) < COLORS ? (v.color as number) : 0,
    paper: v.paper !== false,
    pic: v.pic instanceof Uint8Array && v.pic.length && v.pic.length <= MOST.pic ? v.pic : null,
  };
}

export async function pack(site: Site): Promise<string> {
  const s = tidy(site);
  const words = new TextEncoder().encode(JSON.stringify([LOOKS.indexOf(s.look), s.a, s.b, s.nick, s.head, s.text, s.why, s.since, s.ask, s.color, s.paper ? 1 : 0]));
  const small = await squeeze(words);
  const body = small && small.length < words.length ? small : words;
  const all = new Uint8Array(3 + body.length + (s.pic?.length ?? 0));
  all.set([body === words ? 0 : 1, body.length >> 8, body.length & 255]);
  all.set(body, 3);
  if (s.pic) all.set(s.pic, 3 + body.length);
  return sealed(toB64(all));
}

export async function unpack(code: string): Promise<Site | null> {
  try {
    const s = unsealed(code);
    if (!s || s.length > 16000) return null;
    const all = fromB64(s);
    const n = (all[1] << 8) | all[2];
    if (all[0] > 1 || 3 + n > all.length) return null;
    const body = all.slice(3, 3 + n);
    const v = JSON.parse(new TextDecoder().decode(all[0] ? await unsqueeze(body) : body)) as unknown[];
    if (!Array.isArray(v)) return null;
    const site = tidy({ look: LOOKS[v[0] as number], a: v[1], b: v[2], nick: v[3], head: v[4], text: v[5], why: v[6], since: v[7], ask: v[8], color: v[9], paper: v[10] !== 0, pic: all.length > 3 + n ? all.slice(3 + n) : null });
    return site.a && site.b ? site : null;
  } catch {
    return null;
  }
}

/** where a made site lives: this address, with everything after the # */
export const siteLink = (code: string, signs?: Signs) => {
  const h = home();
  return h && `${h}#for=${code}${signs && (signs.a || signs.b) ? `.${signCode(signs)}` : ""}`;
};
export async function readSite(hash: string): Promise<{ site: Site; code: string; signs: Signs } | null> {
  const h = afterHash(hash, "for");
  if (h === null) return null;
  const [code, sign] = h.split(".");
  const site = await unpack(code);
  return site && { site, code, signs: (sign && readSigns(sign)) || {} };
}

/* what this device remembers of a made site: that it was opened before, who signed it, and who holds the device */
export type Seen = { signs: Signs; at: number; me?: Who | null };
const key = (code: string) => `made-${check(code)}${code.length}`;
export const seen = (code: string) => load<Seen | null>(key(code), null);
export const keepSeen = (code: string, s: Seen) => save(key(code), s);

/* the ones made on this device */
export type Mine = { id: number; at: number; site: Omit<Site, "pic"> & { pic: string | null } };
const MINE = "dos-made";
export const mine = () => load<Mine[]>(MINE, []);
export function keepMine(id: number, s: Site) {
  const m: Mine = { id, at: Date.now(), site: { ...s, pic: s.pic && toB64(s.pic) } };
  save(MINE, [m, ...mine().filter((x) => x.id !== id)].slice(0, 12));
}
export const dropMine = (id: number) => save(MINE, mine().filter((x) => x.id !== id));
export const fromMine = (m: Mine): Site => tidy({ ...m.site, pic: m.site.pic ? fromB64(m.site.pic) : null });

/** a photo from their phone, cut to 4 by 5 where they said and made very small */
export async function shrink(im: HTMLImageElement, at: { x: number; y: number; zoom: number }): Promise<Uint8Array | null> {
  const [w, h] = [120, 150];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  const k = Math.min(im.naturalWidth / w, im.naturalHeight / h) / at.zoom;
  const [sw, sh] = [w * k, h * k];
  // a big step down goes in halves, or it gets rough
  let src: CanvasImageSource = im;
  let [sx, sy, cw, ch] = [(im.naturalWidth - sw) * at.x, (im.naturalHeight - sh) * at.y, sw, sh];
  while (cw > w * 2.2) {
    const t = document.createElement("canvas");
    t.width = Math.round(cw / 2);
    t.height = Math.round(ch / 2);
    const q = t.getContext("2d")!;
    q.imageSmoothingQuality = "high";
    q.drawImage(src, sx, sy, cw, ch, 0, 0, t.width, t.height);
    [src, sx, sy, cw, ch] = [t, 0, 0, t.width, t.height];
  }
  g.imageSmoothingQuality = "high";
  g.drawImage(src, sx, sy, cw, ch, 0, 0, w, h);
  const out = async (type: string, q: number) => {
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, q));
    return b && b.type === type ? new Uint8Array(await b.arrayBuffer()) : null;
  };
  for (const type of ["image/webp", "image/jpeg"])
    for (const q of [0.72, 0.6, 0.48, 0.36, 0.25]) {
      const b = await out(type, q);
      if (!b) break;
      if (b.length <= 2700 || (q === 0.25 && b.length <= MOST.pic)) return b;
    }
  return null;
}
export function picUrl(b: Uint8Array) {
  const webp = b[0] === 0x52 && b[1] === 0x49;
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return `data:image/${webp ? "webp" : "jpeg"};base64,${btoa(s)}`;
}

/** what they are called on the page */
export const callName = (s: Site) => s.nick || s.b;
