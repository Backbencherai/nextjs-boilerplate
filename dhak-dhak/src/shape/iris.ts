import { blade, BLADES } from "./clock";
import { circle, disc, K, plate, TAU, turn, type M } from "./kit";
import type { Box } from "./parts";

/* The doors between the chambers: eleven blades of steel in a golden ring, like the inside of a camera. */
export { BLADES };
/** the blades, for a door with radius R lying in x and y */
export function iris(b: Box, R: number, o: { ring?: boolean } = {}) {
  for (let i = 0; i < BLADES; i++) b.part("blade", turn([0, 0, 1], (i / BLADES) * TAU, [0, 0, 0]), (g) => blade(g, R));
  if (o.ring !== false) b.part("frame", turn([0, 0, 1], 0), (g) => { plate(g, circle(R * 1.16, 96), [circle(R * .985, 96)], -.05, .02, .012, { face: K.turned, edge: K.gold }); g.of(K.gold, () => disc(g, [[R * 1.02, .02], [R * 1.02, .045], [R * .995, .052], [R * .975, .045], [R * .975, -.04]], 96)); for (let i = 0; i < 22; i++) { const a = ((i + .5) / 22) * TAU; g.with([1, 0, 0, 0, 1, 0, 0, 0, 1, Math.cos(a) * R * 1.09, Math.sin(a) * R * 1.09, .02], () => g.of(K.gold, () => disc(g, [[R * .03, 0], [R * .03, R * .01], [R * .018, R * .022], [0, R * .025]], 12))); } });
}
/** how far a blade turns until the door is wide open */
export const WIDE = 1.2;
/** where blade i is when the door is open this much. Every blade turns around a pin on the ring; they lie on each other like cards */
export function bladeAt(i: number, R: number, open: number): M {
  const a = (i / BLADES) * TAU, w = -WIDE * open, c = Math.cos(a), s = Math.sin(a), px = (R + .02) * Math.cos(.02), py = (R + .02) * Math.sin(.02), cw = Math.cos(w), sw = Math.sin(w), lean = .012;
  // turn around the pin (px, py), lean a little so that one end is under the next blade, then go to its place in the circle
  const x = px - (cw * px - sw * py), y = py - (sw * px + cw * py), m = [cw, sw, lean * sw, -sw, cw, lean * cw, 0, 0, 1, x, y, 0];
  return [c * m[0] - s * m[1], s * m[0] + c * m[1], m[2], c * m[3] - s * m[4], s * m[3] + c * m[4], m[5], 0, 0, 1, c * m[9] - s * m[10], s * m[9] + c * m[10], 0];
}
