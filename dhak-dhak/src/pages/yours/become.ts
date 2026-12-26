import { LAST, letter, letters, reel, says, song, us, wall } from "../../content";
import { wear } from "../../enamel";
import { give } from "../../engine/assets";
import { writable } from "../../lib/pen";
import { replace, type Photo } from "../../photos";
import { wrap } from "../../scenes/letter";
import { blobOf, both, engraved, lid, MID, plate, wires } from "./paint";
import { picBlob, type Made } from "./site";
import { REASONS } from "./words";

/** the heart that came with this link, or null: then it is ours */
export let guest: Made | null = null;
/** what the pen can write of a name; it only knows our letters */
export const penned = (name: string, or: string) => (writable(name) ? name : or);
/** a sentence without what the pen cannot write (little pictures); a sentence in other letters it cannot write at all */
export const told = (text: string, or = "") => { const t = [...text].filter((c) => writable(c)).join("").replace(/\s+/g, " ").trim(), n = (s: string) => [...s].filter((c) => /[\p{L}\p{N}]/u.test(c)).length; return t && n(t) >= n(text) * .7 ? t : or; };
export const short = (name: string) => (name.length > 11 ? name.split(/\s+/)[0] : name);
/** nobody gets a heart with fewer than three moments in it */
const SPARE: [string, string][] = [["The two of us", "Look at these two. No idea how lucky."], ["22,000 times", "One for every word on the drum."], ["Right now", "You're reading this. I hope you're smiling."]];
/** what the machine in chamber four writes for them */
export const machine = (a: string, b: string, before: string, after: string) => ({ hello: `${penned(short(b), "My love")},`, text: wrap(before, before.length > 98 ? 4 : before.length > 62 ? 3 : 2), word: penned(short(b), "You"), end: wrap(after, 2), sign: penned(a, "Yours") });

/** the same heart, but everything in it belongs to two other people. Before anything is built. */
export function become(made: Made) {
  guest = made; const { site: s } = made, why = REASONS[s.why] ?? REASONS[0]; wear(s.look); document.documentElement.classList.add("guest"); Object.assign(us, { from: s.a, her: s.b, pet: s.b }); Object.assign(song, { box: true, title: "A small music box" }); document.title = `Dhak Dhak, for ${s.b}`;
  // photos first, then the plates with words
  const all = [...s.moments, ...SPARE.slice(0, Math.max(0, 3 - s.moments.length)).map(([title, text]) => ({ title, text, pic: null }))].map((f, i) => ({ ...f, id: `g${i + 1}` })), seen = all.filter((f) => f.pic), said = all.filter((f) => !f.pic), first = seen[0], id = first?.id ?? "both";
  all.forEach((f) => { const pic = f.pic, kind = said.indexOf(f); give(`/photos/${f.id}.webp`, async () => blobOf(pic ? await engraved(picBlob(pic)) : await plate(f.title, s.look, Math.max(0, kind)))); });
  give("/photos/both.webp", async () => blobOf(await both(s.a, s.b, s.look))); const photo = first?.pic ? picBlob(first.pic) : null; let gold: ReturnType<typeof wires> | null = null; const lines = () => (gold ??= wires(photo, s.a, s.b));
  give("/photos/wire.webp", async () => blobOf((await lines()).wire, .86)); give("/photos/when.webp", async () => blobOf((await lines()).when, .9)); give("/photos/lid.webp", async () => blobOf(await lid(photo ? await engraved(photo, 768) : null, s.a, s.b, s.look)));
  const list: Photo[] = [...(first ? [] : [{ id: "both", top: .02, note: `${s.b} and ${s.a}` }]), ...seen.map((f) => ({ id: f.id, top: .1, note: f.text || f.title })), ...said.map((f) => ({ id: f.id, top: .2, note: f.text || f.title })), ...(first ? [{ id: "both", top: .02, note: `${s.b} and ${s.a}` }] : [])]; replace(list);
  Object.assign(LAST, { photo: id, wire: "wire", when: "when", heart: [...MID] });
  reel.splice(0, reel.length, { title: "Take\none", note: "", under: `${short(s.b)} and ${short(s.a)}\nin a few moments` }, ...all.map((f) => (f.pic ? { photo: f.id, note: f.text || f.title } : { title: fold(f.title), note: "", under: fold(f.text, 24) })), { title: "Again?", note: "", under: "it never gets old" });
  const four = [...seen, ...said].map((f) => f.id); wall.splice(0, wall.length, ...[0, 1, 2, 3].map((i) => four[i] ?? "both"));
  Object.assign(letter, machine(s.a, s.b, told(s.before, why.before), told(s.after, why.after)), { photo: (seen[1] ?? seen[0])?.id ?? "both" });
  letters.forEach((l, i) => (l.photo = seen.length ? seen[i % seen.length].id : "")); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: first?.id ?? "both" });
  says.into[1] = { ...says.into[1], text: "I kept us in the middle." }; says.dance[0] = { ...says.dance[0], text: "In here the music never stops.", sub: "Nobody wants to go home." };
}
/** short lines for a card */
const fold = (s: string, max = 11) => { const out: string[] = []; let l = ""; for (const w of s.split(/\s+/)) { const t = l ? `${l} ${w}` : w; if (l && t.length > max) { out.push(l); l = w; } else l = t; } return [...out, l].join("\n"); };

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("ddm-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens a heart that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("ddm-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to the bench, in the heart where it stood */
export function change() { const from = mark()?.from ?? ""; if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("ddm-open", "1"); } catch { /* then by hand */ } location.hash = from; }
export const workshop = () => { try { const w = sessionStorage.getItem("ddm-open") === "1"; sessionStorage.removeItem("ddm-open"); return w; } catch { return false; } };
