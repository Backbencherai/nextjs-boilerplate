import { ball, disc, K, lathe, place, TAU, turn, wire, type Geo, type M, type V2, type V3 } from "./kit";
import type { Box } from "./parts";

/* The third machine: a lamp in a pot with holes, as it stands in the middle of every garba, and six couples who dance around it. */
export const PAIRS = 6, RING = .84, SIZE = 1.42;
/** her skirt and his kurta: how wide they are at which height */
export const SKIRT: V2[] = [[.136, .008], [.131, .018], [.118, .046], [.096, .088], [.071, .128], [.050, .158]], KURTA: V2[] = [[.066, .036], [.064, .05], [.056, .10], [.049, .148], [.047, .178]];
export const widthAt = (p: V2[], h: number) => { for (let i = 1; i < p.length; i++) if (h <= p[i][1] || i === p.length - 1) { const a = p[i - 1], b = p[i], t = (h - a[1]) / (b[1] - a[1]); return { r: a[0] + (b[0] - a[0]) * t, slope: (b[0] - a[0]) / (b[1] - a[1]) }; } return { r: 0, slope: 0 }; };
const arm = (g: Geo, p: V3[], r = .0062) => { wire(g, p, (t) => r * (1 - .35 * t), 7); g.with(place(...p[p.length - 1]), () => ball(g, r * 1.15, 8, 6)); };

function she(g: Geo) {
  g.of(K.enamel, () => lathe(g, SKIRT, 40)); g.of(K.milled, () => lathe(g, [[.120, .0], [.137, .0], [.139, .004], [.136, .009]], 48)); g.of(K.dark, () => lathe(g, [[.136, .009], [.10, .02], [0, .03]], 24));
  g.of(K.gold, () => { lathe(g, [[.050, .158], [.053, .163], [.047, .170], [.036, .178]], 28); lathe(g, [[.036, .178], [.034, .188], [.040, .204], [.045, .218], [.044, .231], [.035, .243], [.016, .250], [.0125, .262]], 26); });
  g.with(place(0, .283, .002), () => g.of(K.gold, () => ball(g, .0245, 18, 13, { sy: 1.14 }))); g.with(place(0, .292, -.010), () => g.of(K.dark, () => ball(g, .0245, 16, 11, { sy: 1.02 }))); g.with(place(0, .285, -.035), () => g.of(K.dark, () => ball(g, .0135, 12, 9))); g.with(place(0, .302, .022), () => g.of(K.ruby, () => ball(g, .0042, 8, 6)));
  g.of(K.gold, () => { arm(g, [[.040, .232, 0], [.068, .236, .012], [.088, .262, .022], [.082, .302, .024]]); arm(g, [[-.040, .232, 0], [-.066, .218, .014], [-.090, .226, .030], [-.106, .252, .036]]); });
  // her scarf
  g.of(K.enamel, () => wire(g, [[-.028, .246, .022], [.004, .214, .040], [.034, .178, .034], [.058, .140, .010], [.086, .098, -.02]], .0052, 7, { flat: 2.6 }));
}
function he(g: Geo) {
  g.of(K.dark, () => { for (const s of [-1, 1]) g.with(place(s * .024, 0, 0), () => lathe(g, [[.013, .0], [.0135, .03], [.015, .05]], 14)); }); g.of(K.gold, () => { for (const s of [-1, 1]) g.with(place(s * .024, 0, .008), () => ball(g, .0145, 12, 8, { sy: .55 })); });
  g.of(K.blue, () => { lathe(g, KURTA, 34); lathe(g, [[.047, .178], [.051, .205], [.052, .226], [.046, .242], [.030, .254], [.017, .259]], 30); }); g.of(K.milled, () => lathe(g, [[.052, .034], [.067, .033], [.069, .037], [.066, .041]], 40)); g.of(K.gold, () => { lathe(g, [[.0475, .176], [.0505, .179], [.0505, .184], [.049, .187]], 34); lathe(g, [[.017, .259], [.013, .264], [.0125, .272]], 18); wire(g, [[0, .252, .022], [0, .222, .051], [0, .186, .049]], .0022, 6); });
  g.with(place(0, .292, .002), () => g.of(K.gold, () => ball(g, .0245, 18, 13, { sy: 1.16 }))); g.with(place(0, .304, -.004), () => g.of(K.dark, () => ball(g, .0262, 16, 11, { sy: .92 })));
  g.of(K.blue, () => { arm(g, [[.046, .238, 0], [.072, .252, .012], [.080, .284, .020], [.066, .316, .022]], .0072); arm(g, [[-.046, .238, 0], [-.074, .226, .014], [-.098, .238, .028], [-.112, .266, .030]], .0072); });
}
/** where couple i stands after the ring has turned by a */
export function pairAt(i: number, a: number, who: 0 | 1, y0: number): M {
  const t = (i / PAIRS) * TAU + a, own = -a * 2.2 + i * 1.7, x = Math.cos(t) * RING + Math.cos(own) * .125 * (who ? -1 : 1), z = Math.sin(t) * RING + Math.sin(own) * .125 * (who ? -1 : 1), face = -own + (who ? Math.PI / 2 : -Math.PI / 2), hop = Math.abs(Math.sin(a * 6 + i)) * .018, lean = .09 * Math.sin(a * 6 + i * 2);
  const c = Math.cos(face), s = Math.sin(face), cl = Math.cos(lean), sl = Math.sin(lean), S = SIZE; return [c * cl * S, sl * S, -s * cl * S, -c * sl * S, cl * S, s * sl * S, s * S, 0, c * S, x, y0 + hop, z];
}
export function dancers(b: Box) {
  b.part("pot", place(), (g) => {
    g.of(K.gold, () => lathe(g, [[0, 0], [.30, 0], [.31, .008], [.30, .018], [.275, .026], [.265, .05], [.20, .075], [.17, .09], [.155, .115], [.165, .13]], 64)); g.of(K.milled, () => lathe(g, [[.298, .004], [.314, .006], [.314, .014], [.298, .018]], 72));
    const p: V2[] = [[.150, .125], [.215, .165], [.262, .225], [.282, .295], [.272, .365], [.232, .425], [.178, .462]]; g.of(K.lace, () => lathe(g, p, 72)); g.of(K.gold, () => lathe(g, [[.178, .462], [.152, .474], [.142, .496], [.152, .520], [.176, .534], [.180, .542], [.172, .548], [.140, .540], [.120, .515], [0, .505]], 60)); g.of(K.milled, () => lathe(g, [[.174, .456], [.186, .462], [.180, .472], [.168, .474]], 60));
    // the small lamp on top
    g.with(place(0, .535, 0), () => { g.of(K.gold, () => lathe(g, [[0, -.02], [.05, -.015], [.092, .012], [.100, .030], [.092, .034], [.080, .022], [.04, .004], [0, .002]], 40)); g.with(place(0, .060, 0), () => g.of(K.lamp, () => ball(g, .017, 14, 12, { sy: 2.3 }))); });
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; g.with(place(.2885 * Math.cos(a), .036, .2885 * Math.sin(a)), () => g.of(K.pearl, () => ball(g, .0098, 9, 6))); }
  });
  for (let i = 0; i < PAIRS; i++) { b.part("she", place(), she); b.part("he", place(), he); }
}
export { disc, turn };
