import { dance, film, galaxies, laws, letters, moments, plot, reasons, song, sunLetter, universe, us, worlds } from "../../content";
import { give } from "../../engine/assets";
import { setLight } from "../../engine/hue";
import { photos, shape } from "../../photos";
import { arrive, came, holder, signs } from "../laws/keep";
import { blobOf, depth, free, heartSign, starlight, wordArt } from "./paint";
import { nameOf, picBlob, type Frame, type Made } from "./site";
import { DANCE, NUMBERS, REASONS, REASONS_WHY } from "./words";

/** the universe that came with this link, or null: then it is ours */
export let guest: Made | null = null;

/** next to a galaxy there is not much room */
const near = (name: string) => (name.length > 12 ? name.split(/\s+/)[0] : name);
/** nobody gets a universe with fewer than three moments in it */
const SPARE: [string, string][] = [["The two of us", "Out of 8 billion people."], ["22,000 times", "One for every star in here."], ["Right now", "You are reading this. I hope you are smiling."]];

/** the same sky, but everything in it belongs to two other people. Before anything is built. */
export function become(made: Made) {
  guest = made; const { site: s } = made, why = REASONS[s.why] ?? REASONS[0], hue = s.look; setLight(hue); document.documentElement.classList.add("guest");
  Object.assign(us, { from: s.a, her: s.b, pet: s.b }); Object.assign(universe, { name: nameOf(s.word), rows: [[s.word, "VERSE"], [`${s.word}VERSE`]], since: "" }); document.title = universe.name; Object.assign(song, { box: true, title: "A small music box", why: "" }); galaxies.splice(0, 2, near(s.b), near(s.a));

  const frames: Frame[] = [...s.frames, ...SPARE.slice(0, Math.max(0, 3 - s.frames.length)).map(([title, text]) => ({ title, text, pic: null }))], ids = frames.map((_, i) => `g${i + 1}`); let k = 0;
  photos.length = 0; for (const id of Object.keys(moments)) delete moments[id];
  frames.forEach((f, i) => { const id = ids[i], pic = f.pic, title = f.title || "Us", kind = k; if (!pic) k++; give(`/photos/${id}.webp`, async () => blobOf(pic ? await starlight(picBlob(pic), i + 3) : await wordArt(title, hue, kind))); give(`/photos/${id}-d.webp`, () => blobOf(depth(!!pic))); shape(id, .8, .5, pic ? .44 : .5); photos.push(id); moments[id] = { title, text: f.text }; });
  // one more place, for later
  give("/photos/g0.webp", async () => blobOf(await free(hue))); give("/photos/g0-d.webp", () => blobOf(depth(false))); shape("g0", .8, .5, .5); photos.push("g0"); moments.g0 = { title: "To be continued", text: "This place is still free. It is for everything we have not done yet." };

  const seen = ids.filter((_, i) => frames[i].pic), first = seen[0]; give("/photos/sign.webp", async () => blobOf(await heartSign(s.a, s.b, hue))); shape("sign", 1100 / 860, .5, .5);
  Object.assign(plot, { roof: false, drawn: first ?? "sign", hall: ids, dancers: [...seen, ...ids.filter((q) => !seen.includes(q))].slice(0, 3) });
  film.galaxies[2] = { ...film.galaxies[2], text: first ? "I would know this face from any distance." : "It is written in the stars now. Everybody can see it." };
  film.landing.length = 0; film.away.splice(0, 9, { at: .3, for: 3.3, text: why.end[0], big: true, low: true }, { at: 4, for: 4.6, text: why.end[1], big: true, low: true, right: true });
  reasons.splice(0, reasons.length, ...REASONS_WHY); dance.splice(0, dance.length, ...DANCE); letters.length = 0;
  Object.assign(sunLetter, { photo: first ?? "", hello: `Dear ${s.b},`, text: s.letter.split(/\n+/).map((t) => t.trim()).filter(Boolean), sign: s.a, under: "" });
  laws.list[4] = `The last bite belongs to ${s.b}.`; laws.no = "No. 1 of 1";
  Object.assign(worlds.garba, { name: "The Dance" }); worlds.moments.line = `${NUMBERS[frames.length] ?? "Many"} moments of us, and you can fly through all of them.`;
  Object.assign(worlds.earth, { name: "Earth", line: "8 billion people down there. These two lights are you and me.", go: "Make them blink" });
  Object.assign(worlds.letters, { name: "A letter", line: "It came a very long way, and it is addressed to you.", go: "Open it" });
}

/** the laws of a universe that came with a link have the signatures in the same link */
export function lawsOf(made: Made) { const c = arrive(signs.value, made.signs, holder.value); if (c.fresh.length) came.value = c; signs.value = c.signs; holder.value = c.me; return c; }

/* Whoever built it and is only looking whether it is right. Remembered until the tab is closed. */
type Built = { code: string; from: string };
const mark = (): Built | null => { try { return JSON.parse(sessionStorage.getItem("dvm-builder") ?? "null") as Built | null; } catch { return null; } };
export const builder = () => !!guest && mark()?.code === guest.code;
/** opens a universe that has just been built */
export function flyThrough(code: string) { const here = location.hash.startsWith("#u=") ? location.hash.slice(1) : ""; try { sessionStorage.setItem("dvm-builder", JSON.stringify({ code, from: here } satisfies Built)); } catch { /* then without the way back */ } location.hash = `u=${code}`; }
/** back to the workshop, in the universe where it stood */
export function change() { const from = mark()?.from ?? ""; if (!from) { location.hash = "make"; return; } try { sessionStorage.setItem("dvm-open", "1"); } catch { /* then by hand */ } location.hash = from; }
export const workshop = () => { try { const w = sessionStorage.getItem("dvm-open") === "1"; sessionStorage.removeItem("dvm-open"); return w; } catch { return false; } };
