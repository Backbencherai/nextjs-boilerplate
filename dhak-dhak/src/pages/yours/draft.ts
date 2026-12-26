import { shrink, tidy, type Site } from "./site";
import { REASONS } from "./words";

/* A heart while it is being made. The photos in it are still big enough to be cut again. */
export type Piece = { title: string; text: string; /** the photo as it was cut, or nothing */ src: string };
export type Draft = { id: number; a: string; b: string; look: number; why: number; moments: Piece[]; before: string; after: string; letter: string; /** what was written by hand; the rest changes with the occasion */ own: string[] };

export const start = (id = Date.now()): Draft => ({ id, a: "", b: "", look: 0, why: 0, moments: REASONS[0].moments.map(([title, text]) => ({ title, text, src: "" })), before: REASONS[0].before, after: REASONS[0].after, letter: REASONS[0].letter, own: [] });
/** another occasion brings other words, but never over something somebody has written */
export const reason = (d: Draft, why: number): Draft => { const r = REASONS[why], has = (k: string) => d.own.includes(k); return { ...d, why, before: has("before") ? d.before : r.before, after: has("after") ? d.after : r.after, letter: has("letter") ? d.letter : r.letter, moments: d.moments.map((f, i) => ({ ...f, title: has(`t${i}`) ? f.title : r.moments[i][0], text: has(`x${i}`) ? f.text : r.moments[i][1] })) }; };

/* These belong to the person with this phone and not to one of the hearts, so they lie outside of all rooms. */
const get = <T,>(k: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T | null) ?? or; } catch { return or; } };
const set = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full, or switched off: then until the page closes */ } };
const okay = (d: Draft | null): d is Draft => !!d && Array.isArray(d.moments) && d.moments.length === 6 && Array.isArray(d.own) && !!REASONS[d.why];
/** the one on the table, and the ones that were finished on this phone */
export const table = () => { const d = get<Draft | null>("ddm-draft", null); return okay(d) ? d : start(); };
export const keepTable = (d: Draft) => set("ddm-draft", d);
export const built = () => get<Draft[]>("ddm-built", []).filter(okay);
export const keepBuilt = (d: Draft) => set("ddm-built", [d, ...built().filter((q) => q.id !== d.id)].slice(0, 6));
export const dropBuilt = (id: number) => set("ddm-built", built().filter((q) => q.id !== id));

const drawn = new Map<string, Promise<HTMLCanvasElement>>();
export const sheet = (src: string) => { let p = drawn.get(src); if (!p) drawn.set(src, (p = new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d")!.drawImage(im, 0, 0); ok(c); }; im.onerror = () => no(new Error("no picture")); im.src = src; }))); return p; };
const tiny = new Map<string, Promise<Uint8Array | null>>();
/** the small version that travels; the more photos, the smaller each of them */
export function small(src: string, of: number) { const k = `${of}${src.length}${src.slice(-60)}`; let p = tiny.get(k); if (!p) tiny.set(k, (p = sheet(src).then((c) => shrink(c, of)).catch(() => null))); return p; }
export const photosIn = (d: Draft) => d.moments.filter((f) => f.src).length;
export async function finish(d: Draft): Promise<Site> { const of = photosIn(d), moments = await Promise.all(d.moments.map(async (f) => ({ title: f.title, text: f.text, pic: f.src ? await small(f.src, of) : null }))); return tidy({ ...d, moments }); }
