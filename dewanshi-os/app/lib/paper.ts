import { forever, us } from "../content";
import { fromB64, sealed, toB64, unsealed } from "./b64";
import { packSigns, unpackSigns, type Ink, type Sig, type Signs, type Who } from "./ink";
import { load, save } from "./store";

/* ──────────────────────────────────────────────────────────────
   The paper two people sign, each on their own phone. There is no server:
   whoever signs first sends a link, the signature is inside it, and it
   comes back the same way with two on it.
   ────────────────────────────────────────────────────────────── */

export type Tone = { main: string; light: string; deep: string; soft: string; mid: string; dark: string; paper: [string, string] };
export const ROSY: Tone = { main: "#d92b54", light: "#ee4a70", deep: "#b81f45", soft: "#8a5f69", mid: "#6d4953", dark: "#2b1620", paper: ["#fffdf8", "#fdf0ea"] };

/** the same paper in somebody else's colours */
export const toneOfDeed = (c: { main: string; deep: string; ink: string; paper: [string, string] }): Tone => ({ main: c.main, light: c.main, deep: c.deep, soft: c.deep, mid: c.ink, dark: c.ink, paper: c.paper });

export type Deed = {
  /** a signs on the left, b on the right */
  a: string;
  b: string;
  /** what stands under each name */
  am: string;
  bm: string;
  top: string;
  title: string;
  says: string;
  text: [string, string, string];
  no: string;
  /** thirty photos, a heart of words, or one photo written in words */
  art: "photos" | "words" | HTMLImageElement;
  tone: Tone;
};

export const ours: Deed = {
  a: us.from,
  b: us.her,
  am: forever.paper.under[0],
  bm: forever.paper.under[1],
  top: forever.paper.top,
  title: forever.paper.title,
  says: forever.paper.says,
  text: forever.paper.text,
  no: forever.paper.no,
  art: "photos",
  tone: ROSY,
};

/** the day it says on the paper: the day of the last signature */
export const dayOf = (s: Signs, or = Date.now()) => Math.max(s.a?.at ?? 0, s.b?.at ?? 0) || or;
export const bothOn = (s: Signs) => !!s.a && !!s.b;
export const other = (w: Who): Who => (w === "a" ? "b" : "a");

/** a link only knows the minute a signature was made */
const minute = (s?: Sig) => Math.floor((s?.at ?? 0) / 60000);
/** What this device had, and what came with a link. A signature that is known here stays the way it was
    drawn; of two different ones the last one counts, so a real one takes the place of a try */
export function together(mine: Signs, came: Signs): Signs {
  const of = (w: Who) => (minute(came[w]) > minute(mine[w]) ? came[w] : mine[w]);
  return { a: of("a"), b: of("b") };
}
/** A link with signatures was opened here: what is on the paper now, what is new about it, who holds
    this device, and whether the other one still has to get it back */
export function arrive(mine: Signs, came: Signs, me: Who | null) {
  const signs = together(mine, came);
  const fresh = (["a", "b"] as const).filter((w) => signs[w] && signs[w] !== mine[w]);
  const one: Who | null = bothOn(came) ? null : came.a ? "a" : came.b ? "b" : null;
  // one name was on it: whoever opens it is the other one, unless it was signed right here
  if (one && fresh.includes(one)) me = other(one);
  return { signs, fresh, me, owe: bothOn(signs) && !!one && me === other(one) };
}

const KEY = "dos-paper";
const ME = "dos-me";
export function ourSigns(): Signs {
  const s = load<Signs | null>(KEY, null);
  if (s) return s;
  // before, only one of them could sign here
  const old = load<{ ink: Ink; typed?: boolean; at: number } | null>("dos-sign", null);
  return old ? { b: old } : {};
}
export const keepSigns = (s: Signs) => save(KEY, s);
/** who holds this phone, once it is known */
export const holder = () => load<Who | null>(ME, null);
export const keepHolder = (w: Who) => save(ME, w);
/** an empty paper, for whoever signs next */
export function newPaper() {
  save(KEY, {});
  save(ME, null);
}

export const signCode = (s: Signs) => sealed(toB64(packSigns(s)));
/** what stands after #name=, whatever an app did to it on the way */
export function afterHash(hash: string, name: string): string | null {
  if (!hash.startsWith(`#${name}=`)) return null;
  const h = hash.slice(name.length + 2);
  try {
    return decodeURIComponent(h);
  } catch {
    return h;
  }
}
export function readSigns(code: string): Signs | null {
  try {
    const s = unsealed(code);
    if (!s || s.length > 4000) return null;
    const r = unpackSigns(fromB64(s));
    return r.a || r.b ? r : null;
  } catch {
    return null;
  }
}

/** where this site lives, or null when it is only a file on a computer: then there is nothing to send */
export const home = () => (typeof location !== "undefined" && location.protocol.startsWith("http") ? location.origin + location.pathname : null);
export const signLink = (s: Signs) => {
  const h = home();
  return h && `${h}#sign=${signCode(s)}`;
};
