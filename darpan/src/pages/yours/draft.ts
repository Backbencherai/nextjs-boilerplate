import { shrink, tidy, type Site } from "./site";
import { REASONS } from "./words";

/* One of these while it is being made. The photos in it are still big. */
export type Piece = { title: string; text: string; /** the photo as it was cut, or nothing */ src: string };
export type Draft = { id: number; a: string; b: string; pet: string; hall: number; why: number; moments: Piece[]; last: string; letter: string; /** what was pasted as the song */ tune: string; /** what was written by hand; the rest changes with the occasion */ own: string[] };

export const start = (id = Date.now()): Draft => { const r = REASONS[0]; return { id, a: "", b: "", pet: "", hall: 0, why: 0, moments: r.moments.map(([title, text]) => ({ title, text, src: "" })), last: r.last, letter: r.letter, tune: "", own: [] }; };
/** another occasion brings other words, but never over something somebody has written */
export const reason = (d: Draft, why: number): Draft => { const r = REASONS[why], has = (k: string) => d.own.includes(k); return { ...d, why, last: has("last") ? d.last : r.last, letter: has("letter") ? d.letter : r.letter, moments: d.moments.map((f, i) => ({ ...f, title: has(`t${i}`) ? f.title : r.moments[i][0], text: has(`x${i}`) ? f.text : r.moments[i][1] })) }; };

/* These belong to the person with this phone and not to one of the pages they have made, so they lie outside of all halls. */
const get = <T,>(k: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T | null) ?? or; } catch { return or; } };
const set = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const okay = (d: Draft | null): d is Draft => !!d && typeof d.a === "string" && typeof d.b === "string" && typeof d.pet === "string" && typeof d.hall === "number" && Array.isArray(d.moments) && d.moments.length === 5 && Array.isArray(d.own) && !!REASONS[d.why];
/** the one on the table, and the ones that were finished on this phone */
export const table = () => { const d = get<Draft | null>("darpany-draft", null); return okay(d) ? d : start(); };
export const keepTable = (d: Draft) => set("darpany-draft", d);
export const built = () => { const l = get<Draft[]>("darpany-built", []); return Array.isArray(l) ? l.filter(okay) : []; };
/** the last six. When the phone has no room for that many photos, the oldest ones go */
export const keepBuilt = (d: Draft) => { for (let n = 6; n > 0; n--) if (set("darpany-built", [d, ...built().filter((q) => q.id !== d.id)].slice(0, n))) return; };
export const dropBuilt = (id: number) => set("darpany-built", built().filter((q) => q.id !== id));

const drawn = new Map<string, Promise<HTMLCanvasElement>>();
export const sheet = (src: string) => { let p = drawn.get(src); if (!p) drawn.set(src, (p = new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d")!.drawImage(im, 0, 0); ok(c); }; im.onerror = () => no(new Error("no picture")); im.src = src; }))); return p; };
const tiny = new Map<string, Promise<(Uint8Array | null)[]>>(), sign = (src: string) => `${src.length}${src.slice(-40)}`;
/** the small versions that travel, one for each of the five; the more photos, the smaller each of them */
export function small(d: Draft): Promise<(Uint8Array | null)[]> { const all = d.moments.map((f) => f.src), k = all.map((q) => (q ? sign(q) : "")).join("|"); let p = tiny.get(k); if (!p) tiny.set(k, (p = (async () => { const have = all.filter(Boolean), b = have.length ? await shrink(await Promise.all(have.map(sheet))) : []; let n = 0; return all.map((q) => (q ? (b[n++] ?? null) : null)); })().catch(() => all.map(() => null)))); return p; }
export const photosIn = (d: Draft) => d.moments.filter((f) => f.src).length;
export async function finish(d: Draft, tune: string): Promise<Site> { const p = await small(d); return tidy({ ...d, tune, moments: d.moments.map((f, i) => ({ title: f.title, text: f.text, pic: p[i] })) }); }
