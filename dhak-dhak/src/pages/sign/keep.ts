import { signal } from "@preact/signals";
import { fromB64, sealed, toB64, unsealed } from "../../lib/b64";
import { packSigns, unpackSigns, type Sig, type Signs, type Who } from "../../lib/ink";
import { load, save } from "../../lib/store";
import { holder, link, other } from "../two";

/* The gold plate is signed on two phones. There is no server: whoever writes first sends a link, the name travels
   inside it, and it comes back the same way with two names in it. */
export const both = (s: Signs) => !!s.a && !!s.b;
/** the day it says on the plate: the day of the last name */
export const dayOf = (s: Signs) => new Date(Math.max(s.a?.at ?? 0, s.b?.at ?? 0) || Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const minute = (s?: Sig) => Math.floor((s?.at ?? 0) / 60000);
/** what this phone had and what came with a link; of two names of one person the last one counts */
export function together(mine: Signs, came: Signs): Signs { const of = (w: Who) => (minute(came[w]) > minute(mine[w]) ? came[w] : mine[w]); return { a: of("a"), b: of("b") }; }
export type Came = { signs: Signs; fresh: Who[]; me: Who | null; owe: boolean };
export function arrive(mine: Signs, came: Signs, me: Who | null): Came {
  const signs = together(mine, came), fresh = (["a", "b"] as const).filter((w) => signs[w] && signs[w] !== mine[w]), one: Who | null = both(came) ? null : came.a ? "a" : came.b ? "b" : null;
  // one name was in it: whoever opens it is the other one, unless it was written right here
  if (one && fresh.includes(one)) me = other(one); return { signs, fresh, me, owe: both(signs) && !!one && me === other(one) };
}
export const signs = signal<Signs>(load<Signs>("dd-plate", {})); signs.subscribe((s) => save("dd-plate", s));
/** what just came with a link: these names write themselves when the plate is opened */
export const came = signal<Came | null>(null);
export function readSigns(code: string): Signs | null { try { const s = unsealed(code); if (!s || s.length > 4000) return null; const r = unpackSigns(fromB64(s)); return r.a || r.b ? r : null; } catch { return null; } }
export const signLink = (s: Signs) => link("sign", sealed(toB64(packSigns(s))));
export { holder };
