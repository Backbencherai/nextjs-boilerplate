import { ball, circle, disc, K, lathe, place, plate, round, TAU, turn, wire, type Geo, type M, type V2, type V3 } from "./kit";
import { jewel, screw, wheel, windows } from "./clock";
import type { Box } from "./parts";

/* The second machine: a reel of cards, the way people watched the very first films. Turn the crank and they fall, one after the other. */
export const CARD = { w: .47, h: .69, hub: .115, n: 64 }, HUB_Y = .985;
const along = (x: number, y: number, z: number, back = false): M => (back ? [0, 0, 1, 0, 1, 0, -1, 0, 0, x, y, z] : [0, 0, -1, 0, 1, 0, 1, 0, 0, x, y, z]);
const flat: M = [1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0];
const oval = (a: number, b: number, n = 72): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.abs(c) ** .8, b * Math.sign(s) * Math.abs(s) ** .8]; });
const ringOf = (g: Geo, a: number, b: number, y: number, q: number, k: number = K.gold) => g.of(k, () => wire(g, oval(a, b).map(([x, z]) => [x, y, z] as V3), q, 8, { closed: true, up: [0, 1, 0] }));

export function reel(b: Box) {
  const Y = HUB_Y, X = CARD.w / 2 + .075;
  b.part("base", place(), (g) => {
    g.with(flat, () => { plate(g, oval(.62, .50), [], 0, .05, .014, { face: K.white, edge: K.white }); plate(g, oval(.54, .43), [], .05, .12, .018, { face: K.white, edge: K.white }); plate(g, oval(.47, .37), [], .12, .135, .005, { face: K.rose, edge: K.gold }); });
    ringOf(g, .605, .485, .056, .010, K.milled); ringOf(g, .525, .415, .124, .007); for (const p of oval(.565, .452, 64)) g.with(place(p[0], .055, p[1]), () => g.of(K.pearl, () => ball(g, .0125, 9, 6)));
  });
  // two lyres that carry the axle, and grow into the frame around the picture
  for (const s of [-1, 1]) b.part("stand", along(s * X, 0, 0, s < 0), (g) => {
    const p: V2[] = [[-.23, .13], [.23, .13], [.215, .19], [.125, .26], [.075, .42], [.105, .60], [.060, .76], [.062, .90], [.085, Y], [.058, Y + .075], [.030, Y + .12], [.024, 1.80], [.034, 1.845], [.0, 1.88], [-.034, 1.845], [-.024, 1.80], [-.030, Y + .12], [-.058, Y + .075], [-.085, Y], [-.062, .90], [-.060, .76], [-.105, .60], [-.075, .42], [-.125, .26], [-.215, .19]];
    plate(g, round(p, .05, .25, 5), [circle(.036, 24, 0, .60), round([[-.10, .175], [.10, .175], [.045, .265], [0, .39], [-.045, .265]], .03, .3, 5)], -.014, .014, .006, { face: K.rose, edge: K.gold }); g.with(place(0, Y, .014), () => jewel(g, .046, .013)); for (const x of [-.17, .17]) g.with(place(x, .157, .014), () => screw(g, .017, .010, K.blue, x * 9));
    g.with(place(0, 1.80, .014), () => screw(g, .015, .010, K.blue, .6));
  });
  // the bar at the top, with a small crown and the finger that holds the next picture
  b.part("bar", place(0, 1.838, -.004), (g) => {
    g.of(K.gold, () => { wire(g, Array.from({ length: 25 }, (_, i) => { const t = i / 24, x = (t - .5) * 2 * X; return [x, .045 * Math.sin(t * Math.PI) + .010 * Math.sin(t * Math.PI * 4), 0] as V3; }), .0135, 10); });
    g.with(place(0, .052, 0), () => { g.of(K.gold, () => lathe(g, [[.0, -.012], [.03, -.010], [.034, 0], [.022, .010], [.018, .022], [.027, .034], [.020, .042], [0, .043]], 24)); g.with(place(0, .066, 0), () => g.of(K.ruby, () => ball(g, .024, 18, 12))); for (const s of [-1, 1]) g.with(place(s * .062, .004, 0), () => g.of(K.pearl, () => ball(g, .0165, 14, 9))); for (const s of [-1, 1]) g.with(place(s * .102, -.006, 0), () => g.of(K.pearl, () => ball(g, .012, 12, 8))); });
    g.of(K.straight, () => g.with(turn([1, 0, 0], .32, [0, .035, .006]), () => plate(g, [[-.014, -.052], [.014, -.052], [.010, 0], [-.010, 0]], [], 0, .004, .001)));
  });
  // the hub all cards are clamped in
  b.part("hub", place(0, Y, 0), (g) => {
    g.with(along(0, 0, 0), () => { g.of(K.gold, () => disc(g, [[.03, -CARD.w / 2 - .03], [.142, -CARD.w / 2 - .03], [.150, -CARD.w / 2 - .024], [.150, -CARD.w / 2 - .010], [.140, -CARD.w / 2 - .004], [CARD.hub - .004, -CARD.w / 2 - .004], [CARD.hub - .004, CARD.w / 2 + .004], [.140, CARD.w / 2 + .004], [.150, CARD.w / 2 + .010], [.150, CARD.w / 2 + .024], [.142, CARD.w / 2 + .03], [.03, CARD.w / 2 + .03]], 96)); g.of(K.steel, () => disc(g, [[0, -X - .05], [.020, -X - .046], [.020, X + .13], [0, X + .134]], 16)); });
    for (const s of [-1, 1]) g.with(along(s * (CARD.w / 2 + .030), 0, 0, s < 0), () => { plate(g, circle(.128, 64), windows(6, .045, .108, .016, .4, .008), 0, .008, .003, { face: K.turned, edge: K.gold }); for (let i = 0; i < 6; i++) { const a = ((i + .5) / 6) * TAU; g.with(place(Math.cos(a) * .118, Math.sin(a) * .118, .008), () => g.of(K.gold, () => disc(g, [[.007, 0], [.006, .004], [0, .005]], 10))); } });
  });
  // crank and gear on the right
  b.part("gear", along(X + .040, Y, 0), (g) => { wheel(g, { n: 60, m: .0085, h: .018, arms: 5, w: .024, twist: .5, rim: .028, hub: .05, face: K.rose }); }, { spin: 1 });
  b.part("crank", along(X + .100, Y, 0), (g) => { plate(g, round([[-.028, -.04], [.028, -.04], [.019, .19], [.028, .235], [0, .265], [-.028, .235], [-.019, .19]], .018, .3, 4), [], 0, .018, .005, { face: K.turned, edge: K.gold }); g.with(place(0, 0, .018), () => screw(g, .028, .015, K.blue, .2)); g.of(K.steel, () => g.with(place(0, .228, 0), () => disc(g, [[.009, .016], [.009, .04]], 12))); g.with(place(0, .228, .04), () => { g.of(K.gold, () => disc(g, [[.017, 0], [.020, .007], [.015, .013]], 20)); g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, .055], () => g.of(K.pearl, () => ball(g, .031, 20, 14, { sy: 1.35 }))); g.of(K.gold, () => disc(g, [[.013, .092], [.010, .100], [0, .104]], 16)); }); }, { spin: 1 });
  // two small lamps that look at the picture
  for (const s of [-1, 1]) b.part("lamp", place(s * (X + .012), 1.66, .03), (g) => {
    g.of(K.gold, () => wire(g, [[0, 0, 0], [s * .012, .015, .06], [s * .004, .05, .14], [-s * .028, .075, .20]], .0065, 8)); g.with(turn([1, 0, 0], .5, [-s * .032, .066, .215]), () => { g.of(K.gold, () => lathe(g, [[.012, .034], [.018, .030], [.030, .010], [.046, -.018], [.048, -.022]], 24)); g.of(K.gold, () => lathe(g, [[.046, -.021], [.028, .008], [.012, .026]], 24)); g.with(place(0, -.004, 0), () => g.of(K.lamp, () => ball(g, .017, 14, 10))); });
  });
}
