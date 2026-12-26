/* All our photos, in the order in which they hang in the frame, each with a few words. long: taken with the phone on its side. */
export type Photo = { id: string; note: string; long?: boolean; /** where a square piece of it begins, so that both faces are in it (0 at the top) */ top?: number; /** width by height, when it is not cut for one of the two frames */ r?: number };
export const photos: Photo[] = [
  { id: "042", top: .05, note: "Your hand found my heart all by itself." }, { id: "038", note: "Red light. Neither of us stopped.", long: true }, { id: "kiss", top: .06, note: "You were already smiling." }, { id: "040", top: .02, note: "I was supposed to watch my steps. I watched you." },
  { id: "054", top: .12, note: "Radha and Krishna. Nobody had to act." }, { id: "014", top: .1, note: "My shoulder. Your seat. Reserved." }, { id: "058", top: .12, note: "Both of us behaving." }, { id: "059", top: .11, note: "That lasted four seconds." }, { id: "062", top: .14, note: "You lost it. I win." },
  { id: "039", note: "17 October. Dark outside, bright in here.", long: true }, { id: "053", top: .15, note: "Shiv and Parvati. Some roles are easy." }, { id: "hands", top: .295, note: "Best thing I ever held." }, { id: "041", top: .14, note: "You came dressed as a whole festival." }, { id: "046", note: "You in front, me right behind you. Always.", long: true },
  { id: "061", top: .13, note: "I call this my best face." }, { id: "060", top: .08, note: "No adults in this photo." }, { id: "063", top: .1, note: "That wink should be illegal." }, { id: "016", top: .11, note: "Eyes closed. I still knew where you were." }, { id: "049", note: "Two heads, one thought.", long: true }, { id: "037", note: "Far apart, same screen. Best call of the day.", long: true },
  { id: "064", top: .1, note: "\u201cLast one\u201d, you said." }, { id: "015", top: .11, note: "So many lights, and I looked at you." }, { id: "044", note: "No plan. No filter. Just us.", long: true }, { id: "047", top: .25, note: "Half a face each. One full photo." }, { id: "056", top: .18, note: "My favourite sound has a photo." }, { id: "043", note: "Blurry photo. Very clear case.", long: true },
  { id: "050", note: "A whole page of us. The glue still holds.", r: .563 }, { id: "051", note: "Paper remembers too.", r: .563 }, { id: "052", note: "Cut, glued, kept.", r: .564 }, { id: "055", note: "The page I read when I miss you.", r: .563 }, { id: "057", top: .18, note: "I went off script." }, { id: "048", note: "Surprise attack. Worth it.", long: true }, { id: "069", note: "We clean up well.", long: true },
];

export const TALL = 874 / 1240, LONG = 1.6625;
const by = new Map(photos.map((p) => [p.id, p])); /** a photo somebody else brings along (a heart that was made for another two) */
export const known = (id: string) => by.has(id); export const photo = (id: string): Photo => by.get(id) ?? { id, note: "" };
export function replace(list: Photo[]) { photos.splice(0, photos.length, ...list); by.clear(); for (const p of list) by.set(p.id, p); }
export const ratio = (id: string) => { const p = photo(id); return p.r ?? (p.long ? LONG : TALL); };
/* For these there is a second file: what lies behind the two, so that one can look around them a little. The two themselves
   are one solid layer and never change. In the photos of the garba night it also knows where the little lamps are, and the rhythm of each. */
const DEEP = new Set("014 015 016 038 039 040 041 042 043 044 046 047 048 049 053 054 056 057 058 059 060 061 062 063 064 069 kiss".split(" ")), LAMPS = new Set("040 041 042".split(" "));
/** how many parts that file has, or 0 */
export const deep = (id: string) => (by.has(id) && DEEP.has(id) ? (LAMPS.has(id) ? 5 : 3) : 0);
/** instant photos come in two shapes, and both faces fit into them */
export const INSTANT = { tall: .742, long: 1.597 }; export const instant = (id: string) => (ratio(id) > 1.1 ? INSTANT.long : INSTANT.tall);
/** the part of a photo that fills this shape (left, top, width, height from 0 to 1), with both faces in it */
export function crop(id: string, want: number): [number, number, number, number] { const r = ratio(id), p = photo(id); if (r > want) { const w = want / r; return [(1 - w) / 2, 0, w, 1]; } const h = r / want, free = 1 - h, k = p.top ?? .12; return [0, Math.min(free, k * (free / Math.max(.001, 1 - r))), 1, h]; }
/** the same for CSS object-position */
export const place = (id: string, want = 1) => { const [x, y, w, h] = crop(id, want); return `${w < 1 ? ((x / (1 - w)) * 100).toFixed(1) : 50}% ${h < 1 ? ((y / (1 - h)) * 100).toFixed(1) : 50}%`; };
