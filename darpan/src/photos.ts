/* All our photos, each with a few words. long: taken with the phone on its side. Which part of a photo is the important one was
   cut by hand: no face may ever be cut off. */
export type Photo = { id: string; note: string; long?: boolean; /** where a square piece of it begins, so that both faces are in it (0 at the top) */ top?: number; /** width by height, when it is not one of the two usual shapes */ r?: number; /** no photo at all, only words on a sheet of paper */ said?: boolean; /** round piece for a drop: the middle (parts of its width and height) and the radius (parts of its width) */ round?: [number, number, number] };
export const photos: Photo[] = [
  { id: "038", note: "The flash went off. We were already shining.", long: true }, { id: "042", top: .05, note: "Your hand is on my heart. It noticed.", round: [.50, .40, .42] }, { id: "kiss", top: .06, note: "Behind us there was a whole evening. I couldn't tell you a thing about it.", round: [.55, .39, .34] }, { id: "014", top: .1, note: "My shoulder has never been this famous.", round: [.52, .50, .48] },
  { id: "040", top: .02, note: "Everyone came for the music. I came with you.", round: [.60, .36, .42] }, { id: "058", top: .12, note: "One decent photo. For the parents.", round: [.52, .52, .48] }, { id: "059", top: .11, note: "Half kiss, half peace talks.", round: [.52, .54, .48] }, { id: "062", top: .14, note: "You laughed. I'm calling that a win.", round: [.52, .53, .48] },
  { id: "054", top: .12, note: "Dressed as the oldest love story there is.", round: [.50, .43, .34] }, { id: "039", note: "Not much light out there. We brought our own.", long: true, round: [.52, .50, .30] }, { id: "hands", top: .295, note: "Two hands, no plans to let go.", round: [.42, .76, .34] }, { id: "041", top: .14, note: "All those lights, and I stood next to the right one.", round: [.50, .50, .42] },
  { id: "046", note: "I've got your back. Literally.", long: true, round: [.47, .50, .30] }, { id: "060", top: .15, note: "Two very serious people.", round: [.50, .50, .49] }, { id: "053", top: .15, note: "Shiv and Parvati. The snake was very polite about it.", round: [.52, .43, .34] }, { id: "063", top: .15, note: "You winked. I still have it.", round: [.52, .55, .48] },
  { id: "016", top: .11, note: "Eyes closed, and I still knew exactly where you were.", round: [.52, .50, .48] }, { id: "049", note: "Some people have a favourite chair. I have this.", long: true, round: [.46, .50, .30] }, { id: "037", note: "Two screens, and it still counted as together.", long: true }, { id: "061", top: .13, note: "Peace. Until somebody says who's cuter.", round: [.52, .54, .48] },
  { id: "064", top: .13, note: "Quiet. The good kind.", round: [.52, .55, .48] }, { id: "015", top: .11, note: "You leaned in. The rest of the day could wait.", round: [.52, .50, .48] }, { id: "047", top: .25, note: "Half of you, half of me. It adds up." }, { id: "056", top: .18, note: "I aimed for the cheek. You laughed. Perfect.", round: [.51, .55, .49] },
  { id: "044", note: "Blurry, because nobody could hold still.", long: true, round: [.48, .50, .30] }, { id: "043", note: "Out of focus. Not about you, though.", long: true, round: [.50, .50, .30] }, { id: "050", note: "One page wasn't enough. We tried anyway.", r: .563 }, { id: "051", note: "Little paper proofs that all of this is real.", r: .563 },
  { id: "052", note: "Scissors, glue, and a lot of you.", r: .564 }, { id: "055", note: "The page I know by heart.", r: .563 }, { id: "057", top: .18, note: "Look at you laughing. I'd do it again.", round: [.51, .55, .49] }, { id: "048", note: "Nobody said cheese. I had a better idea.", long: true, round: [.48, .50, .30] }, { id: "069", note: "Dressed up, and still us.", long: true },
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
