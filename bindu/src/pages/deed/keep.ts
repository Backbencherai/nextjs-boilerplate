import { signal } from "@preact/signals";
import { fromB64, sealed, toB64, unsealed } from "../../lib/b64";
import { load, save } from "../../lib/store";
import { holder, link, other, type Who } from "../two";

/* The paper is signed on two phones. There is no server: whoever presses a thumb on it first sends a link, the thumb travels
   inside it, and it comes back the same way with two thumbs on it. */
export type Sig = { /** the number this thumb grows from */ seed: number; at: number };
export type Signs = { a?: Sig; b?: Sig };
export const both = (s: Signs) => !!s.a && !!s.b;
/** the day below the heart: the day of the last thumb */
export const dayOf = (s: Signs) => new Date(Math.max(s.a?.at ?? 0, s.b?.at ?? 0) || Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const minute = (s?: Sig) => Math.floor((s?.at ?? 0) / 60000);
/** what this phone had and what came with a link; of two thumbs of one person the last one counts */
export function together(mine: Signs, came: Signs): Signs { const of = (w: Who) => (minute(came[w]) > minute(mine[w]) ? came[w] : mine[w]); return { a: of("a"), b: of("b") }; }
export type Came = { signs: Signs; fresh: Who[]; me: Who | null; owe: boolean };
export function arrive(mine: Signs, came: Signs, me: Who | null): Came {
  const signs = together(mine, came), fresh = (["a", "b"] as const).filter((w) => signs[w] && signs[w] !== mine[w]), one: Who | null = both(came) ? null : came.a ? "a" : came.b ? "b" : null;
  // one thumb was in it: whoever opens it is the other one, unless it was pressed right here
  if (one && fresh.includes(one)) me = other(one); return { signs, fresh, me, owe: both(signs) && !!one && me === other(one) };
}
export const signs = signal<Signs>(load<Signs>("bindu-deed", {})); signs.subscribe((s) => save("bindu-deed", s));
/** what just came with a link: these thumbs are pressed on the paper when it is opened */
export const came = signal<Came | null>(null);
/** everybody has one thumb, and it stays the same */
const thumbs = load<Partial<Record<Who, number>>>("bindu-thumbs", {});
export const seedOf = (w: Who) => { if (!thumbs[w]) { thumbs[w] = crypto.getRandomValues(new Uint32Array(1))[0] || 1; save("bindu-thumbs", thumbs); } return thumbs[w]!; };
const pack = (s: Signs) => { const l = (["a", "b"] as const).filter((w) => s[w]), b = new DataView(new ArrayBuffer(1 + l.length * 8)); b.setUint8(0, 16 | (s.a ? 1 : 0) | (s.b ? 2 : 0)); l.forEach((w, i) => { b.setUint32(1 + i * 8, s[w]!.seed); b.setUint32(5 + i * 8, minute(s[w])); }); return new Uint8Array(b.buffer); };
export function readSigns(code: string): Signs | null { try { const t = unsealed(code); if (!t || t.length > 60) return null; const u = fromB64(t), b = new DataView(u.buffer, u.byteOffset, u.length), f = b.getUint8(0), l = (["a", "b"] as const).filter((_, i) => f & (1 << i)); if (f >> 4 !== 1 || !l.length || u.length !== 1 + l.length * 8) return null; const out: Signs = {}; l.forEach((w, i) => { out[w] = { seed: b.getUint32(1 + i * 8), at: Math.min(Date.now() + 864e5, b.getUint32(5 + i * 8) * 60000) }; }); return out; } catch { return null; } }
export const signLink = (s: Signs) => link("deed", sealed(toB64(pack(s))));
export { holder };
