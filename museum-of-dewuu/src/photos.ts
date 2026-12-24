/* What the photos look like: width divided by height, and the point between the two faces
   (from the left, from the top), so that a crop never cuts anybody off. */
const SHAPE: Record<string, [number, number, number]> = {
  "014": [0.563, 0.57, 0.42], "015": [0.563, 0.57, 0.42], "016": [0.563, 0.57, 0.42],
  "038": [1.508, 0.6, 0.3], "039": [1.547, 0.57, 0.37], "040": [0.75, 0.55, 0.23],
  "041": [0.666, 0.46, 0.47], "042": [0.75, 0.49, 0.34], "043": [1.137, 0.53, 0.44],
  "044": [2.171, 0.55, 0.42], "046": [0.563, 0.68, 0.45], "047": [0.461, 0.6, 0.4],
  "048": [2.171, 0.40, 0.52], "049": [2.171, 0.42, 0.5], "050": [0.563, 0.5, 0.4],
  "051": [0.563, 0.5, 0.4], "052": [0.563, 0.5, 0.4], "053": [0.563, 0.48, 0.58],
  "054": [0.563, 0.5, 0.56], "055": [0.563, 0.5, 0.4], "056": [0.461, 0.46, 0.47],
  "057": [0.461, 0.46, 0.47], "058": [0.461, 0.6, 0.5], "059": [0.461, 0.5, 0.47],
  "060": [0.461, 0.53, 0.5], "061": [0.461, 0.6, 0.44], "062": [0.461, 0.59, 0.48],
  "063": [0.461, 0.6, 0.4], "064": [0.461, 0.63, 0.38], "069": [1.294, 0.43, 0.42],
};
/** taken with the phone on its side. In the hall that is the joke, but on a lantern both sit upright: the same picture, turned */
export const LYING = "046", UPRIGHT = "046-up";
SHAPE[UPRIGHT] = [1.777, 0.45, 0.32];
/** one more picture: its shape, and the point between the faces */
export const shape = (id: string, r: number, x = 0.5, y = 0.42) => { SHAPE[id] = [r, x, y]; };
/** all thirty, in the order of the catalogue */
export const photos = ["042", "040", "041", "038", "039", "053", "054", "044", "043", "059", "058", "061", "062", "060", "063", "064", "046", "050", "051", "052", "016", "049", "015", "047", "056", "048", "069", "014", "057", "055"];
/** the ones that fly on lanterns */
export const lanterns = [...photos];
export const ratio = (id: string) => SHAPE[id]?.[0] ?? 0.75;
export const focus = (id: string) => [SHAPE[id]?.[1] ?? 0.5, SHAPE[id]?.[2] ?? 0.42] as const;

export type Crop = [number, number, number, number];
/** the part of a photo that fills a shape (left, top, width, height from 0 to 1) with both faces in it */
export function crop(id: string, want: number, close = 1): Crop {
  const r = ratio(id), [x, y] = focus(id);
  const w = (r > want ? want / r : 1) * close, h = (r > want ? 1 : r / want) * close;
  const at = (f: number, part: number, mid: number) => Math.min(1 - part, Math.max(0, f - part * mid));
  return [at(x, w, 0.5), at(y, h, 0.46), w, h];
}
/** the same for CSS object-position */
export function facePos(id: string, box = 1) {
  const r = ratio(id), [x, y] = focus(id);
  const at = (f: number, big: number) => Math.round(Math.min(1, Math.max(0, (f * big - 0.5) / (big - 1 || 1))) * 1000) / 10;
  return r > box ? `${at(x, r / box)}% 50%` : `50% ${at(y, box / r)}%`;
}
