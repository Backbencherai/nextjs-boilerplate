/* Which part of a photo is the important one. Cut by hand: no face may ever be cut off. */
/** round crop for a drop: the middle (parts of its width and height) and the radius (parts of its width) */
const ROUND: Record<string, [number, number, number]> = {
  "014": [.53, .50, .47], "015": [.53, .50, .47], "016": [.53, .50, .47], "038": [.60, .50, .30], "039": [.52, .50, .30], "040": [.60, .36, .42], "041": [.50, .50, .42], "042": [.50, .40, .42], "043": [.50, .50, .30], "044": [.48, .50, .30], "046": [.47, .50, .30], "048": [.48, .50, .30], "049": [.46, .50, .30], "053": [.52, .43, .30], "054": [.50, .43, .30], kiss: [.55, .38, .30],
  "056": [.52, .55, .47], "057": [.52, .55, .47], "058": [.58, .57, .42], "059": [.53, .55, .46], "060": [.50, .54, .48], "061": [.58, .55, .42], "062": [.58, .55, .42], "063": [.56, .55, .44], "064": [.55, .55, .45], hands: [.42, .76, .34],
};
export const round = (id: string): [number, number, number] => ROUND[id] ?? [.5, .45, .42];
export const drops = Object.keys(ROUND);
