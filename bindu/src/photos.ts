/* All our photos, each with a few words. long: taken with the phone on its side. Which part of a photo matters was decided by
   hand for every single one: no face may ever be cut off. */
export type Photo = { id: string; note: string; long?: boolean; /** where a square piece of it begins, so that both faces are in it (0 at the top) */ top?: number; /** width by height, when it is not one of the two usual shapes */ r?: number; /** no photo at all, only words on a sheet of paper */ said?: boolean; /** round piece: the middle (parts of its width and height) and the radius (parts of its width) */ round?: [number, number, number] };
export const photos: Photo[] = [
  { id: "038", note: "Flash on. Nobody blinked.", long: true }, { id: "042", top: .05, note: "Your hand found the loudest spot.", round: [.50, .40, .42] }, { id: "kiss", top: .06, note: "I have no idea what was behind us.", round: [.55, .39, .34] }, { id: "014", top: .1, note: "This shoulder is taken.", round: [.52, .50, .48] },
  { id: "040", top: .02, note: "I came for the music. Sure.", round: [.60, .36, .42] }, { id: "058", top: .12, note: "The one we can show our parents.", round: [.52, .52, .48] }, { id: "059", top: .11, note: "Kiss, loading.", round: [.52, .54, .48] }, { id: "062", top: .14, note: "You laughed first. I win.", round: [.52, .53, .48] },
  { id: "054", top: .12, note: "Even the peacock feather approved.", round: [.50, .43, .34] }, { id: "039", note: "Dark garden. We brought the light.", long: true, round: [.52, .50, .30] }, { id: "hands", top: .295, note: "My favourite place to be.", round: [.42, .76, .34] }, { id: "041", top: .14, note: "So many lights. I was looking at one.", round: [.50, .50, .42] },
  { id: "046", note: "You take up the whole picture. Good.", long: true, round: [.47, .50, .30] }, { id: "060", top: .15, note: "Our official portrait.", round: [.50, .56, .48] }, { id: "053", top: .15, note: "The snake stayed calm. I didn't.", round: [.52, .43, .34] }, { id: "063", top: .15, note: "That wink did some damage.", round: [.52, .55, .48] },
  { id: "016", top: .11, note: "Eyes closed. Still found you.", round: [.52, .50, .48] }, { id: "049", note: "Best seat in the house.", long: true, round: [.46, .50, .30] }, { id: "037", note: "Guess which window I was looking at.", long: true }, { id: "061", top: .13, note: "Peace. Until dessert.", round: [.52, .54, .48] },
  { id: "064", top: .13, note: "Nobody talked. Nothing was missing.", round: [.52, .55, .48] }, { id: "015", top: .11, note: "You leaned in. I forgot the question.", round: [.52, .50, .48] }, { id: "047", top: .25, note: "Half and half. One whole." }, { id: "056", top: .18, note: "Target: cheek. Direct hit.", round: [.51, .55, .49] },
  { id: "044", note: "Shaky hands. Steady us.", long: true, round: [.48, .50, .30] }, { id: "043", note: "Out of focus. I'd still know you anywhere.", long: true, round: [.50, .50, .30] }, { id: "050", note: "Glue everywhere. No regrets.", r: .563 }, { id: "051", note: "Four small proofs.", r: .563 },
  { id: "052", note: "We ran out of tape, never of us.", r: .564 }, { id: "055", note: "I know this page by heart.", r: .563 }, { id: "057", top: .18, note: "Your laugh, unedited.", round: [.51, .55, .49] }, { id: "048", note: "Surprise attack. Zero defence.", long: true, round: [.48, .50, .30] }, { id: "069", note: "Two nice outfits. One nice evening.", long: true },
];
export const TALL = 874 / 1240, LONG = 1320 / 794;
const by = new Map(photos.map((p) => [p.id, p])); export const known = (id: string) => by.has(id); export const photo = (id: string): Photo => by.get(id) ?? { id, note: "" };
/** a page that was made for somebody brings its own */
export function replace(list: Photo[]) { photos.splice(0, photos.length, ...list); by.clear(); for (const p of list) by.set(p.id, p); }
export const round = (id: string): [number, number, number] => photo(id).round ?? [.5, .45, .42];
/** the ones of which a round piece looks good */
export const rounds = () => photos.filter((p) => p.round).map((p) => p.id);
export const ratio = (id: string) => { const p = photo(id); return p.r ?? (p.long ? LONG : TALL); };
/** instant photos come in two shapes, and both faces fit into them */
export const INSTANT = { tall: .742, long: 1.597 }; export const instant = (id: string) => (ratio(id) > 1.1 ? INSTANT.long : INSTANT.tall);
/** the part of a photo that fills this shape (left, top, width, height from 0 to 1), with both faces in it */
export function crop(id: string, want: number): [number, number, number, number] { const r = ratio(id), p = photo(id); if (r > want) { const w = want / r; return [(1 - w) / 2, 0, w, 1]; } const h = r / want, free = 1 - h, k = p.top ?? .12; return [0, Math.min(free, k * (free / Math.max(.001, 1 - r))), 1, h]; }
/** the same for CSS object-position */
export const place = (id: string, want = 1) => { const [x, y, w, h] = crop(id, want); return `${w < 1 ? ((x / (1 - w)) * 100).toFixed(1) : 50}% ${h < 1 ? ((y / (1 - h)) * 100).toFixed(1) : 50}%`; };
