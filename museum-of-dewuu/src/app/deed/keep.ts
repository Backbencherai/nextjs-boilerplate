import { signal } from "@preact/signals";
import { deed, us } from "../../content";
import { fromB64, sealed, toB64, unsealed } from "../../lib/b64";
import { packSigns, unpackSigns, type Sig, type Signs, type Who } from "../../lib/ink";
import { load, save } from "../../lib/store";

/* The deed is signed on two phones. There is no server: whoever signs first sends a link, the
   signature travels inside it, and it comes back the same way with two on it. */

export type Paper = { a: string; b: string; under: [string, string]; top: string; title: string; text: string; no: string };
export const ours = (): Paper => ({ a: us.from, b: us.her, under: deed.under, top: deed.top, title: deed.title, text: deed.text, no: deed.no });

export const other = (w: Who): Who => (w === "a" ? "b" : "a");
export const both = (s: Signs) => !!s.a && !!s.b;
/** the day it says on the paper: the day of the last signature */
export const dayOf = (s: Signs, or = Date.now()) => Math.max(s.a?.at ?? 0, s.b?.at ?? 0) || or;

const minute = (s?: Sig) => Math.floor((s?.at ?? 0) / 60000);
/** what this phone had and what came with a link; of two signatures of one person the last one counts */
export function together(mine: Signs, came: Signs): Signs {
  const of = (w: Who) => (minute(came[w]) > minute(mine[w]) ? came[w] : mine[w]);
  return { a: of("a"), b: of("b") };
}
export type Came = { signs: Signs; fresh: Who[]; me: Who | null; owe: boolean };
export function arrive(mine: Signs, came: Signs, me: Who | null): Came {
  const signs = together(mine, came);
  const fresh = (["a", "b"] as const).filter((w) => signs[w] && signs[w] !== mine[w]);
  const one: Who | null = both(came) ? null : came.a ? "a" : came.b ? "b" : null;
  // one name was on it: whoever opens it is the other one, unless it was signed right here
  if (one && fresh.includes(one)) me = other(one);
  return { signs, fresh, me, owe: both(signs) && !!one && me === other(one) };
}

export const signs = signal<Signs>(load<Signs>("mu-paper", {}));
export const holder = signal<Who | null>(load<Who | null>("mu-me", null));
signs.subscribe((s) => save("mu-paper", s));
holder.subscribe((w) => save("mu-me", w));
/** what just came with a link: these signatures write themselves when the paper is opened */
export const came = signal<Came | null>(null);

export const signCode = (s: Signs) => sealed(toB64(packSigns(s)));
export function readSigns(code: string): Signs | null {
  try { const s = unsealed(code); if (!s || s.length > 4000) return null; const r = unpackSigns(fromB64(s)); return r.a || r.b ? r : null; } catch { return null; }
}
/** where this site lives, or null when it is only a file on a computer: then there is nothing to send */
export const home = () => (location.protocol.startsWith("http") ? location.origin + location.pathname : null);
export const signLink = (s: Signs) => { const h = home(); return h && way.sign(h, s); };
/** how the deed travels: by itself, or together with the museum it belongs to */
export const way = { sign: (h: string, s: Signs) => `${h}#sign=${signCode(s)}` };
/** what stands after #name= in the address, whatever an app did to it on the way */
export function afterHash(hash: string, name: string): string | null {
  if (!hash.startsWith(`#${name}=`)) return null;
  const h = hash.slice(name.length + 2);
  try { return decodeURIComponent(h); } catch { return h; }
}
