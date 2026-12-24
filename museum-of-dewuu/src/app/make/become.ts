import { catalogue, curator, deed, labels, lines, museum, song, us, works, type Magic } from "../../content";
import { give } from "../../engine/assets";
import { LANGUAGES } from "../../lib/languages";
import { lanterns, photos, shape } from "../../photos";
import { arrive, came, holder, signs } from "../deed/keep";
import { blank, blobOf, depth, KIND, lantern, painting, wordArt } from "./paint";
import { picBlob, type Made } from "./site";

/** the museum that came with this link, or null: then it is ours */
export let guest: Made | null = null;

const MAGIC: Magic[] = ["bulbs", "hearts", "spangles", "feathers", "streaks", "snow"];
const FROM = ["Not for sale.", "Private collection, both of us.", "On loan from the heart.", "Please do touch.", "Insured for everything I have.", "Same artist, still in love."];
/** GRANDMA becomes Grandma, O'NEIL becomes O'Neil */
export const written = (word: string) => word.toLowerCase().replace(/(^|[ &.'-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** the same palace, but everything in it belongs to two other people. Before anything is built. */
export function become(made: Made) {
  guest = made; const { site: s, code } = made, name = `The Museum of ${written(s.word)}`;
  Object.assign(us, { from: s.a, her: s.b, pet: s.b, total: "" }); Object.assign(museum, { word: s.word, name }); document.title = name;
  Object.assign(song, { box: true, title: "A small music box", why: "" });

  const ids = s.frames.map((_, i) => `g${i + 1}`), hang = (id: string) => [{ photo: id, w: 1.64, h: 2.05, y: 2.5, lamp: true }]; let k = 0;
  works.length = photos.length = lanterns.length = 0; for (const id of Object.keys(catalogue)) delete catalogue[id];
  s.frames.forEach((f, i) => {
    const id = ids[i], pic = f.pic, kind = k % 4, title = f.title || "Untitled", medium = pic ? "Oil on canvas, painted after a photo" : KIND[kind]; if (!pic) k++;
    give(`/photos/${id}.webp`, async () => blobOf(pic ? await painting(picBlob(pic), i + 3) : await wordArt(title, s.look, kind))); give(`/photos/${id}-d.webp`, () => blobOf(depth(!!pic)));
    shape(id, 0.8); photos.push(id); catalogue[id] = { title, medium, text: f.text }; works.push({ no: String(i + 1), title, medium, text: f.text, credit: i ? FROM[i % FROM.length] : `Gift of ${s.a}.`, hang: hang(id), magic: MAGIC[i % MAGIC.length] });
  });
  // one more hook, for later
  give("/photos/g0.webp", () => blobOf(blank())); give("/photos/g0-d.webp", () => blobOf(depth(false))); shape("g0", 0.8);
  works.push({ no: String(ids.length + 1), title: "Reserved", medium: "Blank canvas, and all the time in the world", text: "These walls are for the years we have not had yet. There is plenty of room.", credit: "Please bring your own pictures.", hang: hang("g0"), magic: "hearts" });

  // the lanterns: the pictures, and I love you in every language there is
  for (let i = 0, p = 0; i < 28; i++) {
    if (i % 5 === 1 && p < ids.length) { lanterns.push(ids[p++]); continue; }
    const id = `l${i}`, l = LANGUAGES[(i * 7 + code.length) % LANGUAGES.length]; lanterns.push(id); shape(id, 288 / 352, 0.5, 0.5); give(`/photos/${id}.webp`, () => blobOf(lantern(l.text, l.lang)));
  }

  for (const id of Object.keys(labels)) if (Number(id) <= 12 || id.startsWith("11") || id.startsWith("12")) delete labels[id];
  for (const w of works) labels[w.no] = w;
  Object.assign(labels, {
    "13": { ...labels["13"], no: String(works.length + 1) }, "13b": { ...labels["13b"], no: String(works.length + 1) },
    "14": { no: String(works.length + 2), title: "One Lantern for Every Thought of You", medium: "Paper, fire, and a great many languages", text: "Follow them. All of them say the same thing." },
  });
  lines["14b"] = "Every single one of them is a thought of you."; lines.name = "Open one night only. Every night.";
  Object.assign(curator, { text: [`Dear ${s.b},`, ...s.letter.split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean)], sign: s.a });
  Object.assign(deed, { no: "No. 1 of 1" });
}

/** the deed of a museum that came with a link has the signatures in the same link */
export function deedOf(made: Made) { const c = arrive(signs.value, made.signs, holder.value); if (c.fresh.length) came.value = c; signs.value = c.signs; holder.value = c.me; return c; }
/** whoever built it and is only looking whether it is right */
export const builder = () => { try { return !!guest && sessionStorage.getItem("mu-builder") === guest.code; } catch { return false; } };
