import { fromB64, sealed, toB64, unsealed } from "../../lib/b64";
import { LAC as L } from "../../world/wood";
import type { Who } from "../two";

/* What stands on a bracelet, and what it is made of. */
export const MOST = 12, HEART = "\u2665";
/** the colours of a bracelet: three for the round beads, one for the thin ones between them, one for the letters and the string, and the paper it lies on */
export type Set_ = { name: string; balls: [number, number, number]; thin: number; ink: number; sheet: number; rim: number };
export const SETS: Set_[] = [
  { name: "Rani", balls: [L.pink, L.plum, L.cream], thin: L.turmeric, ink: L.plum, sheet: L.mint, rim: L.cream },
  { name: "Mango", balls: [L.turmeric, L.orange, L.cream], thin: L.leaf, ink: L.coffee, sheet: L.sky, rim: L.cream },
  { name: "Peacock", balls: [L.teal, L.indigo, L.turmeric], thin: L.turmeric, ink: L.indigo, sheet: L.pink, rim: L.cream },
  { name: "Garden", balls: [L.leaf, L.lemon, L.mint], thin: L.cream, ink: L.leaf, sheet: L.lilac, rim: L.cream },
  { name: "Rain", balls: [L.sky, L.indigo, L.cream], thin: L.cream, ink: L.indigo, sheet: L.turmeric, rim: L.cream },
  { name: "Wood", balls: [L.wood, L.coffee, L.cream], thin: L.turmeric, ink: L.coffee, sheet: L.teal, rim: L.turmeric },
];
const clusters = (t: string) => { const S = (Intl as { Segmenter?: new (l: string, o: object) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter; return S ? Array.from(new S("hi", { granularity: "grapheme" }).segment(t), (s) => s.segment) : Array.from(t); };
/** every heart is the same heart, and other small pictures do not fit on wood */
const plain = (t: string) => t.normalize("NFC").replace(/(?:\u2763|[\u2764\u2665\u2661\u{1F493}-\u{1F49F}\u{1F90D}\u{1F90E}\u{1F5A4}\u{1F9E1}\u{1FA75}-\u{1FA77}])\uFE0F?(?:\u200D[\u{1F525}\u{1FA79}])?/gu, HEART).replace(/\p{Extended_Pictographic}[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]*/gu, (c) => (c === HEART ? c : "")).replace(/[\u{1F1E6}-\u{1F1FF}\uFE0F]/gu, "").replace(/\s+/g, " ").replace(/^ /, "");
/** what may stand in the field: as many letters as there are beads for them */
export const fits = (text: string) => clusters(plain(text)).slice(0, MOST).join("");
/** one bead for every letter. A space is a round one */
export const cells = (text: string) => clusters(plain(text).toLocaleUpperCase("en")).slice(0, MOST);
export type Made = { text: string; set: number; who: Who | null; at: number };
/** small enough for a link: who made it, which colours, what it says */
export const write = (m: Made) => sealed(`${m.who ?? "b"}${m.set}${toB64(new TextEncoder().encode(m.text))}`);
export function read(code?: string | null): Made | null { const s = code ? unsealed(code) : null, m = s ? /^([ab])(\d)([\w-]*)$/.exec(s) : null; if (!m) return null; try { return { who: m[1] as Who, set: Math.min(SETS.length - 1, +m[2]), text: fits(new TextDecoder().decode(fromB64(m[3]))), at: Date.now() }; } catch { return null; } }
