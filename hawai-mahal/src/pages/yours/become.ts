import { dress } from "../../bunch/colours";
import { drifting, feast, heroes, last, lanterns, letters, says, song, us, wall } from "../../content";
import { give } from "../../engine/assets";
import { writable } from "../../lib/pen";
import { wear } from "../../palace/palace";
import { replace, type Photo } from "../../photos";
import { measure } from "../../story/flight";
import { MIXES, WALLS } from "./look";
import { blobOf, pair, printed, worded } from "./print";
import { picBlob, type Made } from "./site";
import { REASONS } from "./words";

/** the palace that came with this link, or null: then it is ours */
export let guest: Made | null = null;
/** the plane can only write our letters */
const penned = (name: string, or: string) => (writable(name) ? name : or);
export const short = (name: string) => (name.length > 12 ? name.split(/\s+/)[0] : name);
/** nobody flies past fewer than three things */
const SPARE: [string, string][] = [["The two of us", "Two seats. Both taken."], ["22,000 times", "One balloon for every time I said it."], ["Right now", "You're reading this. I hope you're smiling."]];

/** the same house, but everything in it belongs to two other people. Before anything is built. */
export function become(made: Made) {
  guest = made; const { site: s } = made, r = REASONS[s.why], her = short(s.b); wear(WALLS[s.wall].paint); dress(MIXES[s.mix].mix); Object.assign(us, { from: s.a, her: s.b, pet: her, sky: penned(her, "You") }); feast.hello = r.hello ?? ""; document.title = `Hawai Mahal, for ${s.b}`;
  // our song stays ours: theirs, or the small music box
  Object.assign(song, s.tune ? { file: "", youtube: [s.tune], title: "the one you two picked" } : { box: true, title: "a small music box" });
  const some = s.moments.map((f, i) => ({ ...f, i })).filter((f) => f.pic || f.title), all = [...some, ...SPARE.slice(0, Math.max(0, 3 - some.length)).map(([title, text], i) => ({ title, text, pic: null, i: i + 3 }))].map((f, k) => ({ ...f, id: `g${k + 1}` }));
  for (const f of all) give(`/photos/${f.id}.webp`, async () => blobOf(await (f.pic ? printed(picBlob(f.pic)) : worded(f.title, f.i)))); give("/photos/both.webp", async () => blobOf(await pair(s.a, s.b)));
  const list: Photo[] = [...all.map((f) => ({ id: f.id, top: .1, note: f.text || f.title })), { id: "both", top: .1, note: `${s.b} and ${s.a}` }]; replace(list);
  // photos first, then the names, then the words
  const seen = all.filter((f) => f.pic).map((f) => f.id), best = [...seen, "both", ...all.filter((f) => !f.pic).map((f) => f.id)], fill = (l: string[], to: string[]) => l.splice(0, l.length, ...to);
  fill(heroes, all.map((f) => f.id)); fill(drifting, []); fill(lanterns, best.slice(0, 5)); last.photo = best[0]; last.deep = false; Object.assign(wall, { middle: best[0], left: best[1], right: best[2] }); measure();
  letters.forEach((l, i) => (l.photo = seen.length ? seen[i % seen.length] : "")); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: best[0] });
  says.night[0] = { ...says.night[0], text: "Far below, everybody is dancing.", sub: "From up here you can see it: it all turns around you." }; const end = says.heart[says.heart.length - 1]; end.text = s.last || r.last; end.sub = undefined;
}

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("hmm-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens a palace that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("hmm-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to where it was made, in the palace it was made from */
export function change() { const from = mark()?.from ?? ""; if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("hmm-open", "1"); } catch { /* then by hand */ } location.hash = from; }
export const workshop = () => { try { const w = sessionStorage.getItem("hmm-open") === "1"; sessionStorage.removeItem("hmm-open"); return w; } catch { return false; } };
