import { load, save } from "../../lib/store";
import { letters, shrink, tidy, type Site } from "./site";
import { REASONS } from "./words";

/* A museum while it is being built. The photos in it are still big enough to be cut again. */
export type Piece = { title: string; text: string; /** the photo as it was cut, or nothing */ src: string };
export type Draft = { id: number; a: string; b: string; word: string; look: number; why: number; frames: Piece[]; letter: string; /** what was written by hand; the rest changes with the occasion */ own: string[] };

export const start = (id = Date.now()): Draft => ({ id, a: "", b: "", word: "", look: 1, why: 0, frames: REASONS[0].frames.map(([title, text]) => ({ title, text, src: "" })), letter: REASONS[0].letter, own: [] });
/** another occasion brings other words, but never over something somebody has written */
export const reason = (d: Draft, why: number): Draft => ({ ...d, why, letter: d.own.includes("letter") ? d.letter : REASONS[why].letter, frames: d.frames.map((f, i) => ({ ...f, title: d.own.includes(`t${i}`) ? f.title : REASONS[why].frames[i][0], text: d.own.includes(`x${i}`) ? f.text : REASONS[why].frames[i][1] })) });
export const wordOf = (d: Draft) => (d.own.includes("word") ? d.word : letters(d.b.split(/\s+/)[0] ?? ""));

const okay = (d: Draft | null): d is Draft => !!d && Array.isArray(d.frames) && d.frames.length === 6 && Array.isArray(d.own) && !!REASONS[d.why];
/** the one on the table, and the ones that were finished on this phone */
export const table = () => { const d = load<Draft | null>("mu-draft", null); return okay(d) ? d : start(); };
export const keepTable = (d: Draft) => save("mu-draft", d);
export const built = () => load<Draft[]>("mu-built", []).filter(okay);
export const keepBuilt = (d: Draft) => save("mu-built", [d, ...built().filter((q) => q.id !== d.id)].slice(0, 6));
export const dropBuilt = (id: number) => save("mu-built", built().filter((q) => q.id !== id));

const drawn = new Map<string, Promise<HTMLCanvasElement>>();
const sheet = (src: string) => { let p = drawn.get(src); if (!p) drawn.set(src, (p = new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d")!.drawImage(im, 0, 0); ok(c); }; im.onerror = () => no(new Error("no picture")); im.src = src; }))); return p; };
const tiny = new Map<string, Promise<Uint8Array | null>>();
/** the small version that travels; the more photos, the smaller each of them */
export function small(src: string, of: number) { const k = `${of}${src.length}${src.slice(-60)}`; let p = tiny.get(k); if (!p) tiny.set(k, (p = sheet(src).then((c) => shrink(c, of)).catch(() => null))); return p; }
export const photosIn = (d: Draft) => d.frames.filter((f) => f.src).length;
export async function finish(d: Draft): Promise<Site> {
  const of = photosIn(d), frames = await Promise.all(d.frames.map(async (f) => ({ title: f.title, text: f.text, pic: f.src ? await small(f.src, of) : null })));
  return tidy({ ...d, word: wordOf(d), frames });
}
