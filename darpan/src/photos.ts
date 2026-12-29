/* All our photos, each with a few words. long: taken with the phone on its side. Which part of a photo is the important one was
   cut by hand: no face may ever be cut off. */
export type Photo = { id: string; note: string; long?: boolean; /** where a square piece of it begins, so that both faces are in it (0 at the top) */ top?: number; /** width by height, when it is not one of the two usual shapes */ r?: number; /** no photo at all, only words on a misted window */ said?: boolean; /** round piece for a drop: the middle (parts of its width and height) and the radius (parts of its width) */ round?: [number, number, number] };
export const photos: Photo[] = [
  { id: "038", note: "Red light, and nobody stopped smiling.", long: true, round: [.60, .50, .30] }, { id: "042", top: .05, note: "Your hand, my heart. It has been loud ever since.", round: [.50, .40, .42] }, { id: "kiss", top: .06, note: "Everything behind us went out of focus.", round: [.55, .38, .30] }, { id: "014", top: .1, note: "This shoulder has one regular guest.", round: [.53, .50, .47] },
  { id: "040", top: .02, note: "You came as the whole festival.", round: [.60, .36, .42] }, { id: "058", top: .12, note: "Both of us behaving. Somebody frame it.", round: [.58, .57, .42] }, { id: "059", top: .11, note: "A kiss and a peace sign. Our foreign policy.", round: [.53, .55, .46] }, { id: "062", top: .14, note: "I want this laugh as my alarm.", round: [.58, .55, .42] },
  { id: "054", top: .12, note: "Radha and Krishna. Nobody had to act much.", round: [.50, .43, .30] }, { id: "039", note: "A dark garden, and we were the lamp.", long: true, round: [.52, .50, .30] }, { id: "hands", top: .295, note: "Fits. Checked many times.", round: [.42, .76, .34] }, { id: "041", top: .14, note: "Best seat of the whole night: next to you.", round: [.50, .50, .42] },
  { id: "046", note: "You in front, me right behind. Works for me.", long: true, round: [.47, .50, .30] }, { id: "060", top: .15, note: "Certified grown-ups.", round: [.50, .54, .48] }, { id: "053", top: .15, note: "Shiv and Parvati, for one evening.", round: [.52, .43, .30] }, { id: "063", top: .15, note: "That wink. I needed a minute.", round: [.56, .55, .44] },
  { id: "016", top: .11, note: "Eyes closed. Exactly where you belong.", round: [.53, .50, .47] }, { id: "049", note: "Leaning. The best sport there is.", long: true, round: [.46, .50, .30] }, { id: "037", note: "Two small windows, one evening.", long: true }, { id: "061", top: .13, note: "World peace, starting here.", round: [.58, .55, .42] },
  { id: "064", top: .13, note: "No faces, no jokes. Just us.", round: [.55, .55, .45] }, { id: "015", top: .11, note: "So many lights, and only one of them was you.", round: [.53, .50, .47] }, { id: "047", top: .25, note: "Half your face, half of mine. One whole photo." }, { id: "056", top: .18, note: "I know this laugh with my eyes shut.", round: [.52, .55, .47] },
  { id: "044", note: "Somewhere between two places. My favourite place.", long: true, round: [.48, .50, .30] }, { id: "043", note: "Out of focus. Completely sure.", long: true, round: [.50, .50, .30] }, { id: "050", note: "A whole page of us. The glue is still holding.", r: .563 }, { id: "051", note: "Paper keeps what phones forget.", r: .563 },
  { id: "052", note: "Cut out by hand, one by one.", r: .564 }, { id: "055", note: "The page I read most.", r: .563 }, { id: "057", top: .18, note: "Aimed for the cheek. Direct hit.", round: [.52, .55, .47] }, { id: "048", note: "Caught in the act.", long: true, round: [.48, .50, .30] }, { id: "069", note: "We can do elegant, too.", long: true },
];
export const TALL = 874 / 1240, LONG = 1320 / 794;
const by = new Map(photos.map((p) => [p.id, p])); export const known = (id: string) => by.has(id); export const photo = (id: string): Photo => by.get(id) ?? { id, note: "" };
/** a page that was made for somebody brings its own */
export function replace(list: Photo[]) { photos.splice(0, photos.length, ...list); by.clear(); for (const p of list) by.set(p.id, p); }
export const round = (id: string): [number, number, number] => photo(id).round ?? [.5, .45, .42];
/** the ones that fit into a drop */
export const drops = () => photos.filter((p) => p.round).map((p) => p.id);
export const ratio = (id: string) => { const p = photo(id); return p.r ?? (p.long ? LONG : TALL); };
/** instant photos come in two shapes, and both faces fit into them */
export const INSTANT = { tall: .742, long: 1.597 }; export const instant = (id: string) => (ratio(id) > 1.1 ? INSTANT.long : INSTANT.tall);
/** the part of a photo that fills this shape (left, top, width, height from 0 to 1), with both faces in it */
export function crop(id: string, want: number): [number, number, number, number] { const r = ratio(id), p = photo(id); if (r > want) { const w = want / r; return [(1 - w) / 2, 0, w, 1]; } const h = r / want, free = 1 - h, k = p.top ?? .12; return [0, Math.min(free, k * (free / Math.max(.001, 1 - r))), 1, h]; }
/** the same for CSS object-position */
export const place = (id: string, want = 1) => { const [x, y, w, h] = crop(id, want); return `${w < 1 ? ((x / (1 - w)) * 100).toFixed(1) : 50}% ${h < 1 ? ((y / (1 - h)) * 100).toFixed(1) : 50}%`; };
