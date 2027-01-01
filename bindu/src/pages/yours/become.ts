import { flat } from "../../app/director";
import { them } from "../../app/guest";
import { feast, letters, main, song, us } from "../../content";
import { file, give } from "../../engine/assets";
import { replace, type Photo } from "../../photos";
import { repaint } from "../../world/wood";
import { blobOf, smooth } from "./print";
import { picBlob, SHAPE, short, type Made } from "./site";
import { painted, shot, type Kind } from "./toys";
import { REASONS } from "./words";

/** what came inside this link, or null: then all of this is ours */
export let guest: Made | null = null;
/** the round part of a photo that was cut here: whoever cut it has seen this circle */
export const RING: [number, number, number] = [.5, .46, .47];

/** the same table, but everything on it belongs to two other people. Before anything is built */
export function become(made: Made) {
  guest = made; them.here = true; const { site: s } = made, r = REASONS[s.why], pet = s.pet || short(s.b); Object.assign(us, { from: s.a, her: s.b, pet, sign: s.sign || pet }); feast.hello = r.hello ? `${r.hello}, ${pet}.` : ""; document.title = `Bindu, for ${s.b}`; repaint(s.paint); main.last = s.last; main.pair = s.pair;
  // our song stays ours: theirs, or the small music box
  Object.assign(song, s.tune ? { file: "", youtube: [s.tune], title: "The one you two picked" } : { box: true, title: "a small music box" });
  // pictures: their photos, and where there is none, a photo of two dolls
  const toy = (id: string, kind: Kind) => give(`/photos/${id}.webp`, async () => (flat.value ? null : await shot(kind, s.pair, undefined, 960).catch(() => null)) ?? blobOf(painted(kind, s.pair)));
  const five = s.moments.map((f, i) => ({ ...f, id: `g${i + 1}` })); five.forEach((f) => { if (f.pic) { const b = f.pic; give(`/photos/${f.id}.webp`, async () => blobOf(await smooth(picBlob(b)))); } else toy(f.id, f.kind); }); toy("both", "both");
  const real = five.filter((f) => f.pic).map((f) => f.id), toys = five.filter((f) => !f.pic).map((f) => f.id), n = real.length, all = five.map((f) => f.id);
  const one = (f: (typeof five)[number]): Photo => ({ id: f.id, r: SHAPE, round: RING, top: .3, note: f.text || `${s.b} and ${s.a}.` }); replace([...five.filter((f) => f.pic).map(one), ...five.filter((f) => !f.pic).map(one), { id: "both", r: SHAPE, round: RING, top: .3, note: "A very good likeness." }]);
  const own = (i: number, or: string) => real[i] ?? or; Object.assign(main, { board: own(0, "both"), turns: [...real, ...toys, "both"], book: own(2, n ? "both" : all[4]), between: [all[0], all[1], all[2]], walls: [[all[3], own(0, "both")], [all[1], all[4]], ["both", all[2]], [own(1, all[3]), all[0]]], dance: [own(0, "both"), all[4], own(1, all[2])], rain: own(1, own(0, "both")), end: own(0, s.why === 5 ? all[4] : "both") });
  const lie = [...real, ...toys, "both"]; Object.keys(main.under).forEach((k, i) => { main.under[k] = lie[(i + 1) % lie.length]; }); letters.forEach((l, i) => { l.photo = lie[i % lie.length]; }); if (s.letter) letters.unshift({ when: "", own: true, text: s.letter.split(/\n+/).map((q) => q.trim()).filter(Boolean), photo: own(0, "both") });
  // the camera takes them before the film begins: then nothing stumbles over it later
  them.early = () => Promise.all([...toys, "both"].map((id) => file(`/photos/${id}.webp`).catch(() => null)));
}

/* Whoever made it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("binduy-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens one that has just been made */
export function look(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("binduy-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to where it was made */
export function change() { const from = mark()?.from ?? ""; try { sessionStorage.setItem("binduy-back", "1"); } catch { /* then from the first step */ } if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("binduy-open", "1"); } catch { /* then by hand */ } location.hash = from; }
const once = (k: string) => { try { const w = sessionStorage.getItem(k) === "1"; sessionStorage.removeItem(k); return w; } catch { return false; } };
/** somebody has just watched what they made, and only wants to send it now */
export const returned = () => once("binduy-back");
export const workshop = () => once("binduy-open");
