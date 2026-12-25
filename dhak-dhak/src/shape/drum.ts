import { COMB, COUNT, DRUM } from "./drum-size";
import { PINS } from "./pins";
import { ball, circle, disc, type Geo, K, lathe, mix, place, plate, round, TAU, turn, wire, type M, type V2, type V3 } from "./kit";
import { jewel, screw, wheel, windows, beside, type At } from "./clock";
import type { Box } from "./parts";

/* The first machine: a music box whose drum has "I love you" in 117 languages on it, and wheels that count every one of them.
   It stands on the table (y = 0 is the table), its axle runs from left to right. */
/** lies along x instead of z */
const along = (x: number, y: number, z: number, back = false): M => (back ? [0, 0, 1, 0, 1, 0, -1, 0, 0, x, y, z] : [0, 0, -1, 0, 1, 0, 1, 0, 0, x, y, z]);
const box = (w: number, h: number, r = .05): V2[] => round([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, .5, 6);
/** a rounded slab lying on the table */
const slab = (g: Geo, w: number, d: number, y0: number, y1: number, r: number, bevel: number, face: number, edge = face) => g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0], () => plate(g, box(w, d, r), [], y0, y1, bevel, { face, edge }));
const rim = (g: Geo, w: number, d: number, y: number, r: number, q: number, k: number = K.gold) => g.of(k, () => wire(g, box(w, d, r).map(([x, z]) => [x, y, z] as V3), q, 8, { closed: true, up: [0, 1, 0] }));

export function drum(b: Box) {
  const { r: R, len, y: Y } = DRUM, h = len / 2;
  b.part("base", place(), (g) => {
    slab(g, 1.72, 1.16, 0, .05, .16, .012, K.dark); rim(g, 1.70, 1.14, .056, .15, .010, K.milled); slab(g, 1.62, 1.06, .05, .135, .13, .018, K.dark); rim(g, 1.60, 1.04, .137, .12, .007); slab(g, 1.50, .94, .135, .150, .09, .005, K.grain, K.gold);
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.with(place(x * .69, .150, z * .41), () => g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0], () => screw(g, .028, .018, K.blue, x + z)));
  });
  // two bridges that carry the axle
  for (const s of [-1, 1]) b.part("stand", along(s * (h + .062), 0, 0, s < 0), (g) => {
    const p: V2[] = [[-.30, .15], [.30, .15], [.285, .24], [.17, .33], [.125, .50], [.150, .66], [.105, .80], [0, .845], [-.105, .80], [-.150, .66], [-.125, .50], [-.17, .33], [-.285, .24]];
    plate(g, round(p, .06, .3, 5), [circle(.058, 28, 0, Y), circle(.038, 20, 0, .43)], -.022, .022, .008, { face: K.stripes, edge: K.gold }); g.with(place(0, Y, .022), () => jewel(g, .058, .016));
    for (const x of [-.22, .22]) g.with(place(x, .195, .022), () => screw(g, .022, .013, K.blue, x * 9));
  });
  b.part("drum", place(0, Y, 0), (g) => {
    const seg = 156, F = (u: number): V3 => [0, Math.sin(u), Math.cos(u)];
    g.of(K.words, () => { const at: number[] = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, n = F(a); for (const x of [-h, h]) at.push(g.v([x, n[1] * R, n[2] * R], n, x / len + .5, i / seg)); } for (let i = 0; i < seg; i++) { const j = i * 2; g.quad(at[j], at[j + 1], at[j + 3], at[j + 2]); } });
    // rings that hold the words, and the pins that play the song
    for (const s of [-1, 1]) g.with(along(s * h, 0, 0, s < 0), () => { g.of(K.gold, () => disc(g, [[R - .002, -.004], [R + .014, 0], [R + .018, .012], [R + .012, .024], [R - .02, .026], [R - .035, .012], [R - .11, .012], [R - .12, .018]], 120)); plate(g, circle(R - .115, 72), windows(6, .075, R - .15, .03, .35, .02), 0, .018, .004, { face: K.turned, edge: K.gold }); g.of(K.steel, () => disc(g, [[.028, 0], [.028, .10], [.02, .108], [0, .108]], 16)); g.of(K.gold, () => disc(g, [[.07, .018], [.07, .034], [.055, .042], [.03, .042]], 28)); });
    for (const x of [-1, 1]) g.with(along(x * len / 6, 0, 0), () => g.of(K.milled, () => disc(g, [[R, -.007], [R + .006, -.004], [R + .006, .004], [R, .007]], 120)));
    g.of(K.gold, () => { for (const { k, a } of PINS) { const x = (k + .5) / COMB * (len - .06) - (len - .06) / 2, n = F(a), c = Math.cos(a), t = Math.sin(a); g.with([1, 0, 0, 0, c, -t, n[0], n[1], n[2], x, n[1] * R, n[2] * R], () => disc(g, [[.0052, 0], [.0042, .013], [0, .0145]], 6)); } });
  });
  // the comb: every tooth is a note
  const cy = Y - .30, cz = R * .905;
  b.part("bed", place(0, 0, 0), (g) => { g.with(place(0, cy - .012, cz + .255), () => { g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0], () => plate(g, box(len, .13, .02), [], -.006, .022, .005, { face: K.straight, edge: K.gold })); for (const x of [-.5, -.17, .17, .5]) g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, x, .022, 0], () => screw(g, .026, .014, K.blue, x * 7)); }); for (const x of [-.48, 0, .48]) g.with(place(x, .15, cz + .255), () => g.of(K.gold, () => lathe(g, [[.045, 0], [.05, .012], [.028, .03], [.024, cy - .19], [.034, cy - .172], [.034, cy - .162]], 24))); });
  for (let i = 0; i < COMB; i++) { const w = (len - .06) / COMB, x = (i + .5) * w - (len - .06) / 2, l = mix(.262, .206, i / COMB); b.part("tooth", place(x, cy, cz + .20), (g) => g.of(K.straight, () => g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0], () => plate(g, [[-w * .42, -.004], [w * .42, -.004], [w * .42, l * .7], [w * .16, l], [-w * .16, l], [-w * .42, l * .7]], [], 0, .0085, .0016)))); }
  // the gears on the left, a spring that drives it all
  const big: At = { x: 0, y: Y, n: 72, m: .0136, phase: 0, spin: 1 }, small = beside(big, -2.5, 16), up: At = { ...small, n: 52, m: .0088, phase: small.phase }, fly = beside(up, -.9, 18), gx = -h - .125;
  const stand = (w: At, x: number): M => { const c = Math.cos(w.phase), s = Math.sin(w.phase); return [0, s, c, 0, c, -s, -1, 0, 0, x, w.y, w.x]; };
  b.part("gear", stand(big, gx + .012), (g) => { wheel(g, { n: 72, m: .0136, h: .024, arms: 6, w: .03, twist: .4, rim: .04, hub: .07 }); g.with(place(0, 0, .03), () => screw(g, .036, .02, K.blue, .4)); }, { spin: 1 });
  b.part("gear", stand(small, gx + .004), (g) => wheel(g, { n: 16, m: .0136, h: .04, face: K.steel, pin: .05 }), { spin: small.spin }); b.part("gear", stand(up, gx - .042), (g) => wheel(g, { n: 52, m: .0088, h: .016, arms: 5, w: .018, rim: .02 }), { spin: small.spin });
  b.part("gear", stand(fly, gx - .046), (g) => { wheel(g, { n: 18, m: .0088, h: .024, face: K.steel, pin: .03 }); }, { spin: fly.spin });
  // the crank on the right
  b.part("crank", along(h + .155, Y, 0), (g) => { plate(g, round([[-.034, -.05], [.034, -.05], [.024, .25], [.034, .30], [0, .335], [-.034, .30], [-.024, .25]], .02, .3, 4), [], 0, .022, .006, { face: K.turned, edge: K.gold }); g.with(place(0, 0, .022), () => screw(g, .034, .018, K.blue, .2)); g.of(K.steel, () => g.with(place(0, .29, 0), () => disc(g, [[.011, .02], [.011, .05]], 12))); g.with(place(0, .29, .05), () => { g.of(K.gold, () => disc(g, [[.02, 0], [.024, .008], [.018, .016]], 20)); g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, .062], () => g.of(K.ruby, () => ball(g, .036, 20, 14, { sy: 1.35 }))); g.of(K.gold, () => disc(g, [[.016, .102], [.012, .112], [0, .116]], 16)); }); }, { spin: 1 });
  counter(b);
}
/** five ivory wheels in a golden house */
function counter(b: Box) {
  const { y, z, r, w } = COUNT, n = DRUM.digits, W = n * w + .05, tilt = turn([1, 0, 0], -.26, [0, y, z]);
  b.part("house", tilt, (g) => {
    // a front with a window, two round ends, a lid
    plate(g, box(W + .10, .335, .06), [box(W - .03, .205, .018)], r + .002, r + .024, .008, { face: K.turned, edge: K.gold }); g.of(K.milled, () => wire(g, box(W - .012, .223, .024).map(([a, c]) => [a, c, r + .025] as V3), .006, 8, { closed: true, up: [0, 0, 1] })); rimZ(g, W + .075, .31, r + .025, .05, .005);
    for (const s of [-1, 1]) g.with(along(s * (W / 2 + .03), 0, 0, s < 0), () => plate(g, round([[-r - .02, -.16], [r + .02, -.16], [r + .02, .16], [-r - .02, .16]], .05, .3, 5), [], 0, .014, .004, { face: K.stripes, edge: K.gold }));
    g.with([1, 0, 0, 0, 0, -1, 0, 1, 0, 0, .152, 0], () => plate(g, box(W + .06, r * 2 + .02, .02), [], 0, .012, .004, { face: K.turned, edge: K.gold }));
    for (const x of [-1, 1]) for (const v of [-1, 1]) g.with(place(x * (W / 2 + .018), v * .132, r + .024), () => screw(g, .016, .01, K.blue, x + v));
    g.of(K.dark, () => g.with(place(0, 0, 0), () => plate(g, box(W, .29, .02), [], -r - .01, -r, .002)));
  });
  for (const s of [-1, 1]) b.part("post", place(s * (W / 2 - .02), 0, z - .14), (g) => g.of(K.gold, () => lathe(g, [[.05, .15], [.055, .162], [.028, .19], [.0195, .24], [.0195, .60], [.030, .615], [.030, .635], [.0195, .65], [.0165, 1.13], [.026, 1.15], [.026, 1.17], [.014, 1.19], [.014, 1.24]], 24)));
  for (let i = 0; i < n; i++) b.part("digit", tilt, (g) => { const x0 = (i - n / 2) * w + .006, x1 = x0 + w - .012, seg = 60; g.of(K.digit, () => { const at: number[] = []; for (let k = 0; k <= seg; k++) { const a = (k / seg) * TAU, d: V3 = [0, Math.sin(a), Math.cos(a)]; for (const [x, u] of [[x0, 0], [x1, 1]]) at.push(g.v([x, d[1] * r * .97, d[2] * r * .97], d, u, k / seg + .05)); } for (let k = 0; k < seg; k++) { const j = k * 2; g.quad(at[j], at[j + 1], at[j + 3], at[j + 2]); } }); g.with(along(x1, 0, 0), () => g.of(K.gold, () => disc(g, [[r * .97, -.002], [r * 1.0, .001], [r * 1.0, .008], [r * .9, .011]], 60))); });
}
const rimZ = (g: Geo, w: number, h: number, z: number, r: number, q: number) => g.of(K.gold, () => wire(g, box(w, h, r).map(([a, c]) => [a, c, z] as V3), q, 8, { closed: true, up: [0, 0, 1] }));
