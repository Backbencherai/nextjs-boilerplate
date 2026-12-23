/* Where things are on the pictures, as parts of a card (0…1 across and down). */
type V4 = [number, number, number, number];

/** the close picture of Vishnu's face */
export const FACE: { rect: V4 } = { rect: [230 / 640, 144 / 960, 422 / 640, 336 / 960] };
/** the eye the camera falls into: its middle, the radius of the iris (in card heights), how deep it lies */
export const EYE: { iris: [number, number, number]; deep: number } = { iris: [350 / 640, 240 / 960, 0.0068], deep: 0.42 };

/** everybody's eyes: left x, y, right x, y */
export const EYES: Record<string, V4> = {
  vishnu: [297 / 640, 241 / 960, 350 / 640, 240 / 960],
  hanuman: [301 / 640, 244 / 960, 359 / 640, 244 / 960],
  durga: [313 / 640, 257 / 960, 350 / 640, 257 / 960],
  shiva: [303 / 640, 229 / 960, 351 / 640, 229 / 960],
  ganesha: [0.413, 0.281, 0.584, 0.281],
  lakshmi: [0.464, 0.26, 0.545, 0.26],
};
