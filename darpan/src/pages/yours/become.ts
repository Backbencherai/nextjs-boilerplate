import { them } from "../../app/guest";
import { feast, letters, main, row, says, song, splinters, us, type Seen } from "../../content";
import { give } from "../../engine/assets";
import { replace, type Photo } from "../../photos";
import { paint } from "../../world/lacquer";
import { blobOf, love, pair, smooth, worded } from "./print";
import { picBlob, SHAPE, short, type Made } from "./site";
import { REASONS } from "./words";

/** what came inside this link, or null: then all of this is ours */
export let guest: Made | null = null;
/** the round part of a photo that was cut here: whoever cut it has seen this circle */
export const RING: [number, number, number] = [.5, .46, .47];

/** the same hall, but everything in it belongs to two other people. Before anything is built */
export function become(made: Made) {
  guest = made; them.here = true; const { site: s } = made, r = REASONS[s.why], pet = s.pet || short(s.b); Object.assign(us, { from: s.a, her: s.b, pet, fromOld: "", herOld: "" }); feast.hello = r.hello ? `${r.hello}, ${pet}.` : ""; document.title = `Darpan, for ${s.b}`; paint(s.hall);
  // our song stays ours: theirs, or the small music box
  Object.assign(song, s.tune ? { file: "", youtube: [s.tune], title: "the one you two picked" } : { box: true, title: "a small music box" });
  const put = (id: string, make: () => Promise<HTMLCanvasElement>) => give(`/photos/${id}.webp`, async () => blobOf(await make()));
  const all = s.moments.map((f, i) => ({ ...f, id: `g${i + 1}` })); all.forEach((f, i) => put(f.id, () => (f.pic ? smooth(picBlob(f.pic)) : worded(f.title, s.hall, 3 + i))));
  put("both", () => pair(short(s.a), short(s.b), s.hall)); put("love", () => love(s.hall)); put("pet", () => worded(pet, s.hall, 9)); if (r.ring) put("ask", () => worded(s.last, s.hall, 12));
  const sheet = (id: string, note: string): Photo => ({ id, r: SHAPE, round: RING, top: .4, said: true, note });
  // photos first, wherever one of them can be; the drawn ones between them
  const seen = all.filter((f) => f.pic).map((f) => f.id), n = seen.length, at = (i: number, or: string) => seen[i] ?? or;
  replace([...all.filter((f) => f.pic).map((f): Photo => ({ id: f.id, r: SHAPE, round: RING, top: .3, note: f.text || f.title || `${s.b} and ${s.a}.` })), sheet("both", `${s.b} and ${s.a}, written with one light.`), ...all.filter((f) => !f.pic).map((f) => sheet(f.id, f.text || f.title)), sheet("love", "I only had a match and my hand was shaking."), sheet("pet", "What it says on the inside of my head."), ...(r.ring ? [sheet("ask", s.last)] : [])]);
  Object.assign(main, { arch: at(0, "both"), hand: at(1, at(0, "love")), wall: at(2, "love"), scope: at(n > 1 ? 1 : 0, "both"), garba: [at(2, at(0, "both")), at(1, "love"), n > 2 ? at(0, "pet") : "pet"], whole: at(n - 1, "both"), day: at(1, at(0, "both")) });
  const pool = [...seen, "both", ...seen, ...all.filter((f) => !f.pic).map((f) => f.id), "love", ...seen, "pet"]; splinters.splice(0, splinters.length, ...Array.from({ length: 20 }, (_, i) => pool[(i * 3) % pool.length]));
  // five that say something, and one behind each of them
  const quiet = ["both", at(1, "love"), "pet", at(0, "love"), r.ring ? "ask" : at(2, "both")]; row.splice(0, row.length, ...all.flatMap((f, i): Seen[] => [{ id: f.id, text: f.text || undefined }, { id: quiet[i], echo: r.ring && i === 4 }]));
  letters.forEach((l, i) => (l.photo = n ? seen[i % n] : undefined)); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: at(0, "both") });
  // these were only true for us
  says.names[0].sub = "Cut into old silver, so that nobody can ever wipe it off."; says.names[2].sub = "Written with light. Nothing else would do."; Object.assign(says.garba[0], { text: "One evening,", sub: "a thousand little mirrors, all dancing." });
  const end = says.morning[says.morning.length - 1]; if (r.ring) { Object.assign(says.endless[says.endless.length - 1], { from: .925, to: .99, text: "Take your time." }); end.sub = "I'm right here."; } else end.text = s.last;
}

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("darpany-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens one that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("darpany-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to where it was made */
export function change() { const from = mark()?.from ?? ""; try { sessionStorage.setItem("darpany-back", "1"); } catch { /* then from the first step */ } if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("darpany-open", "1"); } catch { /* then by hand */ } location.hash = from; }
const once = (k: string) => { try { const w = sessionStorage.getItem(k) === "1"; sessionStorage.removeItem(k); return w; } catch { return false; } };
/** somebody has just watched what they made, and only wants to send it now */
export const returned = () => once("darpany-back");
export const workshop = () => once("darpany-open");
