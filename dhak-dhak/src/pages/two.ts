import { signal } from "@preact/signals";
import { us } from "../content";
import type { Who } from "../lib/ink";
import { load, save } from "../lib/store";

/* The two of them, and how things travel from one phone to the other. There is no server: everything is inside the link. */
export const names = (): Record<Who, string> => ({ a: us.from, b: us.her });
export const other = (w: Who): Who => (w === "a" ? "b" : "a");
/** whose phone this is, as soon as anybody knows */
export const holder = signal<Who | null>(load<Who | null>("dd-me", null)); holder.subscribe((w) => save("dd-me", w));
/** where this site lives, or null when it is only a file on a computer: then there is nothing to send */
export const home = () => (location.protocol.startsWith("http") ? location.origin + location.pathname : null);
/** what stands behind the address; a heart that came inside a link takes itself along */
export const way = { link: (h: string, what: "sign" | "beat" | "order", code: string) => `${h}#${what}=${code}` };
export const link = (what: "sign" | "beat" | "order", code: string) => { const h = home(); return h && way.link(h, what, code); };
/** what stands after #name= in the address, whatever an app did to it on the way */
export function afterHash(hash: string, name: string): string | null { if (!hash.startsWith(`#${name}=`)) return null; const h = hash.slice(name.length + 2); try { return decodeURIComponent(h); } catch { return h; } }
