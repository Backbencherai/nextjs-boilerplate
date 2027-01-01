import { signal } from "@preact/signals";
import { us } from "../content";
import { load, save } from "../lib/store";

/* The two of them, and how things travel from one phone to the other. There is no server: everything is inside the link. */
/** a: who made this, b: who it was made for */
export const names = (): Record<Who, string> => ({ a: us.from, b: us.her });
export const other = (w: Who): Who => (w === "a" ? "b" : "a");
export type Who = "a" | "b";
/** whose phone this is, as soon as anybody knows */
export const holder = signal<Who | null>(load<Who | null>("bindu-me", null)); holder.subscribe((w) => save("bindu-me", w));
/** where this site lives, or null when it is only a file on a computer: then there is nothing to send */
export const home = () => (location.protocol.startsWith("http") ? location.origin + location.pathname : null);
export type What = "deed" | "order" | "bead" | "tune" | "carrom";
/** what stands behind the address; a board that came inside a link takes itself along */
export const way = { link: (h: string, what: What, code: string) => `${h}#${what}=${code}` };
export const link = (what: What, code: string) => { const h = home(); return h && way.link(h, what, code); };
/** what stands after #name= in the address, whatever an app did to it on the way */
export function afterHash(hash: string, name: string): string | null { if (!hash.startsWith(`#${name}=`)) return null; const h = hash.slice(name.length + 2); try { return decodeURIComponent(h); } catch { return h; } }
/** the page has no address yet: it is only a file on a computer or a phone */
export const NOWHERE = "This works as soon as the website is online. Right now it's only a file.";
