/* Where things are on the pictures, as parts of a card (0…1 across and down). */
type V4 = [number, number, number, number];
type Eyes = { at: [number, number][]; r: number };
/** marked on the painted sheets, which are 640 × 960 */
const eyes = (r: number, ...p: [number, number][]): Eyes => ({ at: p.map(([x, y]) => [x / 640, y / 960]), r: r / 960 });

/** the close picture of Vishnu's face, and the one of his eye: how much of the card it covers, and where in it the iris is */
export const FACE: { rect: V4 } = { rect: [230 / 640, 144 / 960, 422 / 640, 336 / 960] };
export const EYE = { w: 44 / 640, h: 33 / 960, x: 0.495, y: 0.412 };

/** everybody's eyes, and how big an iris is, in card heights; 0: the eyes are closed or turned away */
export const EYES: Record<string, Eyes> = {
  vishnu: eyes(5.4, [296.6, 240], [350.5, 239.7]),
  hanuman: eyes(5.4, [301, 244], [359, 244]),
  durga: eyes(4.4, [313, 257], [350, 257]),
  shiva: eyes(0, [303, 229], [351, 229]),
  ganesha: eyes(5.8, [264, 270], [374, 270]),
  lakshmi: eyes(4.6, [297, 250], [349, 250]),
  brahma: eyes(3.4, [295, 243], [350.2, 243]),
  saraswati: eyes(4.4, [300.2, 214.8], [344.6, 214.8]),
  radhakrishna: eyes(0, [255, 253], [299, 264], [349, 312], [378, 306]),
  ramsita: eyes(4, [220, 266], [258.3, 266.3], [409.7, 301.3], [443.7, 300.3]),
  kartikeya: eyes(4.3, [305.7, 307.5], [356, 307]),
};

/** the seed in its picture: how much of the height it fills, and where its middle is */
export const SEED = { tall: 0.72, mid: 0.5 };

/** the hollow in the picture of the ground, where the drop lands */
export const HOLLOW: [number, number] = [0.5, 0.655];

/** the gate: the doorway in its picture (left, top, right, bottom), the gap between its doors, and how deep they stand in the relief */
export const DOORWAY = { box: [0.28179, 0.37768, 0.71715, 0.9375] as V4, mid: 0.49947, deep: 0.3335 };

/** where the light stands in the two skies: behind the gate, and in heaven */
export const SUN: Record<"dusk" | "sea", [number, number]> = { dusk: [0.5, 0.593], sea: [0.5008, 0.488] };

/** the painted clouds: neighbours are never the same one */
export const CLOUDS = ["cloud", "cloud2", "cloud3"] as const;
