import { them } from "../../app/guest";
import { chain, feast, finale, garba, letters, says, shown, song, us, type Fall } from "../../content";
import { give } from "../../engine/assets";
import { replace, type Photo } from "../../photos";
import { dress, dyes, wears } from "./look";
import { blobOf, medal, pair, smooth, tiled, worded } from "./print";
import { picBlob, type Made } from "./site";
import { REASONS } from "./words";

/** what came inside this link, or null: then all of this is ours */
export let guest: Made | null = null;
export const short = (name: string) => (name.length > 12 ? name.split(/\s+/)[0] : name);
const HOW: Fall["how"][] = ["up", "left", "right", "down", "slant"];

/** the same desert, but everything in it belongs to two other people. Before anything is built */
export function become(made: Made) {
  guest = made; them.here = true; const { site: s } = made, r = REASONS[s.why], her = short(s.b), k = s.look, w = wears[k], own = { dyes: dyes[k], field: w.field }; dress(k); Object.assign(us, { from: s.a, her: s.b, pet: her }); feast.hello = r.hello ? `${r.hello}, ${her}.` : ""; document.title = `Ek Hi, for ${s.b}`;
  // our song stays ours: theirs, or the small music box
  Object.assign(song, s.tune ? { file: "", youtube: [s.tune], title: "the one you two picked" } : { box: true, title: "a small music box" });
  chain.words.splice(0, chain.words.length, "hi", ...s.chain);
  // every picture exists twice: smooth for the tiles that fall, and made of tiles for the rooms
  const two = (id: string, make: () => Promise<HTMLCanvasElement>, nx = 125, flat = .42) => { let p: Promise<HTMLCanvasElement> | null = null; const from = () => (p ??= make()); give(`/photos/${id}-t.webp`, async () => blobOf(await from())); give(`/photos/${id}.webp`, async () => blobOf(tiled(await from(), 880, nx, flat))); };
  const all = s.moments.map((f, i) => ({ ...f, i, id: `g${i + 1}` })); for (const f of all) if (f.pic) two(f.id, () => smooth(picBlob(f.pic!))); else two(f.id, () => worded(f.title, f.i, own), 49, 0);
  two("both", () => pair({ a: s.a, b: s.b, c: [w.a, w.b], ink: w.gold }), 125, .2); two("ring", () => medal(s.a, s.b, { field: w.field, gold: w.gold }), 125, .2);
  const list: Photo[] = [...all.map((f): Photo => ({ id: f.id, top: .1, note: f.text || f.title, small: true })), { id: "both", top: .2, note: `${s.b} and ${s.a}`, small: true }, { id: "ring", top: .15, note: "Everything turns around you.", small: true }];
  shown.splice(0, shown.length, ...all.map((f, i): Fall => ({ id: f.id, how: HOW[i], text: f.text || f.title })));
  // photos first; whoever has none gets the two tiles in the morning sun
  const seen = all.filter((f) => f.pic).map((f) => f.id); garba.photo = seen[1] ?? "ring"; finale.tall = finale.wide = seen[0] ?? "both"; replace(seen[1] ? list.filter((p) => p.id !== "ring") : list);
  letters.forEach((l, i) => (l.photo = seen.length ? seen[i % seen.length] : "")); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: seen[0] ?? "both" });
  // these were only true for us
  says.title[1] = { ...says.title[1], text: "It didn't stop.", sub: "22,000 tiles, and every one of them means you." }; says.garba[0] = { ...says.garba[0], text: "Then it got dark.", sub: "For about a second." }; says.garba[1] = { ...says.garba[1], text: "One lamp for every time I thought of you." }; says.last[0] = { ...says.last[0], sub: "22,000 tiles, and nobody is in a hurry." }; const end = says.held[says.held.length - 1]; end.text = s.last; end.sub = undefined;
}

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("ehy-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens one that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("ehy-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to where it was made */
export function change() { const from = mark()?.from ?? ""; if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("ehy-open", "1"); } catch { /* then by hand */ } location.hash = from; }
export const workshop = () => { try { const w = sessionStorage.getItem("ehy-open") === "1"; sessionStorage.removeItem("ehy-open"); return w; } catch { return false; } };
