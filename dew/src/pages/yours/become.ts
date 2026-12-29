import { them } from "../../app/guest";
import { feast, halves, letters, lights, main, pearls, quiet, says, song, us, visits, type Pearl } from "../../content";
import { give } from "../../engine/assets";
import { chosen } from "../../home/home";
import { load } from "../../lib/store";
import { replace, type Photo } from "../../photos";
import type { When } from "../../home/when";
import { blobOf, love, pair, PAIR, smooth, worded } from "./print";
import { HOURS, picBlob, short, type Made } from "./site";
import { REASONS } from "./words";

/** what came inside this link, or null: then all of this is ours */
export let guest: Made | null = null;
/** the light in every one of the five drops in the web */
export const LIT: When[] = ["rise", "dawn", "gold", "day", "lights"];
const ROUND: [number, number, number] = [.5, .5, .5];

/** the same garden, but everything in it belongs to two other people. Before anything is built */
export function become(made: Made) {
  guest = made; them.here = true; const { site: s } = made, r = REASONS[s.why], pet = s.pet || short(s.b); Object.assign(us, { from: s.a, her: s.b, pet }); feast.hello = r.hello ? `${r.hello}, ${pet}.` : ""; document.title = `Dew, for ${s.b}`;
  // our song stays ours: theirs, or the small music box
  Object.assign(song, s.tune ? { file: "", youtube: [s.tune], title: "the one you two picked" } : { box: true, title: "a small music box" });
  // the hour somebody has chosen for this garden, until the one who lives in it wants another one
  if (s.hour && load<string | null>("dew-hour", "?") === "?") chosen.value = HOURS[s.hour];
  const put = (id: string, make: () => Promise<HTMLCanvasElement>) => give(`/photos/${id}.webp`, async () => blobOf(await make()));
  const all = s.moments.map((f, i) => ({ ...f, id: `g${i + 1}` })); all.forEach((f, i) => put(f.id, () => (f.pic ? smooth(picBlob(f.pic)) : worded(f.title, LIT[i], 3 + i))));
  put("both", () => pair(short(s.a), short(s.b))); put("love", () => love("rise")); put("pet", () => worded(pet, "rise", 9)); put("n1", () => worded("You", "lights", 11)); put("n2", () => worded("Me", "lights", 12)); put("n3", () => worded("Us", "lights", 13));
  const list: Photo[] = [...all.map((f): Photo => ({ id: f.id, r: 1, round: ROUND, top: 0, note: f.text || f.title, said: !f.pic })), { id: "both", r: PAIR.r, said: true, round: [.5, .5, .40], note: `${s.b} and ${s.a}, on one window.` }, { id: "love", r: 1, said: true, round: ROUND, top: 0, note: "I only wanted to clean the window." }, { id: "pet", r: 1, said: true, round: ROUND, top: 0, note: "What I write on every misted glass." }];
  // photos first, wherever one of them can be
  const seen = all.filter((f) => f.pic).map((f) => f.id), at = (i: number, or: string) => (seen.length ? seen[i % seen.length] : or);
  pearls.splice(0, pearls.length, ...all.map((f): Pearl => (f.pic ? { id: f.id, text: f.text || undefined } : { id: f.id, text: f.text || undefined })), ...["love", at(0, "pet"), "both", at(1, "love"), "pet", at(2, "both"), "love"].map((id): Pearl => ({ id }))); visits.splice(0, visits.length, 0, 1, 2, 3, 4);
  Object.assign(halves, { id: "both", a: [...PAIR.a], b: [...PAIR.b], both: [...PAIR.both], light: 1 }); quiet.tall = quiet.wide = at(0, "pet"); main.first = at(0, "love"); main.ring = at(0, "love"); main.home = at(0, "both"); lights.splice(0, 3, at(1, "n1"), seen.length > 1 ? at(2, "n2") : "n2", "n3");
  replace([...list, ...lights.filter((id) => id[0] === "n").map((id): Photo => ({ id, r: 1, said: true, round: ROUND, top: 0, note: { n1: "You.", n2: "Me.", n3: "Us." }[id] ?? "" }))]);
  letters.forEach((l, i) => (l.photo = at(i, ""))); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: at(0, "both") });
  // these were only true for us
  Object.assign(says.rain[1], { text: "Every light we ever saw together", sub: "is still in there." }); const end = says.again[says.again.length - 1];
  if (r.ring) { const q = says.ring; q[2] = { ...q[2], from: .555, to: .635 }; q[3] = { ...q[3], from: .665, to: .745 }; q.push({ from: .775, to: .955, text: s.last }); end.text = "Good morning, {pet}."; end.sub = "Take your time. I'm right here."; } else { end.from = .70; end.text = s.last; }
}

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("dewy-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens one that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("dewy-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to where it was made */
export function change() { const from = mark()?.from ?? ""; try { sessionStorage.setItem("dewy-back", "1"); } catch { /* then from the first step */ } if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("dewy-open", "1"); } catch { /* then by hand */ } location.hash = from; }
/** somebody has just watched what they made, and only wants to send it now */
export const returned = () => { try { const w = sessionStorage.getItem("dewy-back") === "1"; sessionStorage.removeItem("dewy-back"); return w; } catch { return false; } };
export const workshop = () => { try { const w = sessionStorage.getItem("dewy-open") === "1"; sessionStorage.removeItem("dewy-open"); return w; } catch { return false; } };
