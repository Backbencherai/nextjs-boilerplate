import { arc, ball, circle, clamp, dice, disc, facing, K, lathe, mix, place, plate, round, TAU, turn, unit, wire, type Geo, type M, type V2, type V3 } from "./kit";
import { skin } from "./heart";
import type { Box } from "./parts";

/* The clockwork inside: wheels with real teeth that fit into each other, springs, screws, rubies, bridges. */
export const TOOTH = .00825;                 // the size of a tooth (radius = teeth * TOOTH / 2)
export const pitch = (teeth: number, m = TOOTH) => (teeth * m) / 2;
export const HOLE: V3 = [0, .06, 0];          // the round door in the middle

export function teeth(n: number, m = TOOTH): V2[] {
  const r = pitch(n, m), top = r + m * .92, foot = r - m * 1.1, p = TAU / n, out: V2[] = [];
  for (let i = 0; i < n; i++) for (const [t, q] of [[-.315, foot], [-.235, r], [-.13, r + m * .66], [0, top], [.13, r + m * .66], [.235, r], [.315, foot]] as V2[]) { const a = (i + t) * p; out.push([q * Math.cos(a), q * Math.sin(a)]); }
  return out;
}
/** the openings between spokes; twist bends the spokes */
export function windows(n: number, r1: number, r2: number, w: number, twist = 0, soft = .02): V2[][] {
  const out: V2[][] = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * TAU, a1 = ((k + 1) / n) * TAU, side = (r: number) => Math.asin(clamp(w / 2 / r, 0, .9)), p: V2[] = [], S = 7;
    const q = (r: number, a: number): V2 => { const t = a + twist * ((r - r1) / (r2 - r1)) ** 1.4; return [r * Math.cos(t), r * Math.sin(t)]; };
    const steps = (r: number) => Math.max(3, Math.round(((a1 - a0) * r) / .02));
    for (let i = 0; i <= steps(r1); i++) p.push(q(r1, mix(a0 + side(r1), a1 - side(r1), i / steps(r1)))); for (let i = 1; i < S; i++) { const r = mix(r1, r2, i / S); p.push(q(r, a1 - side(r))); }
    for (let i = steps(r2); i >= 0; i--) p.push(q(r2, mix(a0 + side(r2), a1 - side(r2), i / steps(r2)))); for (let i = S - 1; i > 0; i--) { const r = mix(r1, r2, i / S); p.push(q(r, a0 + side(r))); }
    out.push(round(p, soft, .7, 3));
  }
  return out;
}
export type Wheel = { n: number; m?: number; z?: number; h?: number; arms?: number; twist?: number; hub?: number; rim?: number; w?: number; face?: number; pin?: number; hole?: number };
/** a wheel lying in x and y with its own middle at 0 */
export function wheel(g: Geo, o: Wheel) {
  const m = o.m ?? TOOTH, r = pitch(o.n, m), h = o.h ?? .026, z = o.z ?? 0, rim = r - m * 1.1 - (o.rim ?? .026), hub = o.hub ?? Math.max(.022, r * .2), face = o.face ?? K.turned;
  const holes = o.arms && rim - hub > .03 ? windows(o.arms, hub, rim, o.w ?? .02, o.twist ?? 0, .012) : []; if (o.hole) holes.push(circle(o.hole, 40));
  plate(g, teeth(o.n, m), holes, z, z + h, .0022, { face, edge: K.gold });
  if (!o.hole) g.of(K.gold, () => disc(g, [[hub * .82, z + h], [hub * .82, z + h + .008], [hub * .7, z + h + .011], [hub * .3, z + h + .011]], 24));
  if (o.pin !== undefined) g.of(K.steel, () => { const q = Math.max(.007, hub * .28); disc(g, [[0, z - o.pin!], [q * .5, z - o.pin!], [q, z - o.pin! + .008], [q, z + h + o.pin! - .008], [q * .5, z + h + o.pin!], [0, z + h + o.pin!]], 14); });
}
export function screw(g: Geo, r = .026, h = .016, kind: number = K.blue, a = .7) {
  g.of(kind, () => {
    const s = r * .15, half = (d: number) => { const p: V2[] = []; const e = Math.asin(s / r); for (let i = 0; i <= 12; i++) { const t = d + mix(e, Math.PI - e, i / 12); p.push([r * Math.cos(t), r * Math.sin(t)]); } return p; };
    g.with(turn([0, 0, 1], a), () => { for (const d of [0, Math.PI]) plate(g, half(d), [], h * .4, h, r * .1, { back: false }); });
    disc(g, [[r * .98, 0], [r * .98, h * .42], [0, h * .42]], 20);
  });
  g.of(K.steel, () => disc(g, [[0, -r * 2.2], [r * .3, -r * 2.1], [r * .42, -r * 1.9], [r * .42, 0]], 10));
}
/** a ruby that carries an axle, set in gold */
export function jewel(g: Geo, r = .03, h = .012) {
  g.of(K.gold, () => disc(g, [[r, 0], [r, h], [r * .93, h + .003], [r * .8, h + .003], [r * .72, h * .7]], 24));
  g.of(K.ruby, () => disc(g, [[r * .74, h * .3], [r * .73, h * .7], [r * .55, h * 1.12], [r * .36, h * 1.1], [r * .2, h * .7], [r * .17, h * .1]], 22));
  g.of(K.steel, () => disc(g, [[r * .15, 0], [r * .15, h * .7], [r * .08, h * .95], [0, h]], 10));
}
/** the wheel that swings: a ring with little weights on it */
export function balance(g: Geo, r = .225) {
  plate(g, circle(r, 72), windows(3, .034, r - .03, .017, 0, .012), 0, .024, .003, { face: K.turned, edge: K.gold });
  for (let i = 0; i < 18; i++) { const a = ((i + .5) / 18) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0]; g.with(facing(d, [d[0] * r, d[1] * r, .012]), () => g.of(K.gold, () => disc(g, [[.006, -.004], [.006, .003], [.0105, .004], [.0115, .007], [.0115, .017], [.0095, .0195], [0, .0195]], 9))); }
  g.of(K.steel, () => disc(g, [[0, -.07], [.006, -.065], [.01, -.055], [.01, .05], [.006, .06], [0, .065]], 12));
  g.of(K.ruby, () => disc(g, [[.03, .024], [.03, .034], [.024, .038], [.01, .038]], 20));
}
/** the hair spring: r changes when it breathes */
export function hair(g: Geo, r0 = .022, r1 = .135, turns = 9) { const n = turns * 26; g.of(K.blue, () => wire(g, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * turns * TAU, r = mix(r0, r1, t); return [r * Math.cos(a), r * Math.sin(a), 0] as V3; }), .0019, 4, { up: [0, 0, 1], flat: 3.4, caps: false })); }
/** a coil spring standing on z */
export function coil(g: Geo, r = .035, h = .16, turns = 7, w = .006, kind: number = K.steel) { const n = turns * 18; g.of(kind, () => wire(g, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * turns * TAU; return [r * Math.cos(a), r * Math.sin(a), mix(-h / 2, h / 2, clamp((t - .06) / .88))] as V3; }), w, 7)); }
/** the anchor that says tick and tock */
export function anchor(g: Geo) { plate(g, curve([[-.085, .035], [-.07, .052], [-.045, .03], [-.012, .022], [0, .06], [.006, .12], [.018, .132], [.024, .115], [.014, .06], [.02, .02], [.05, .03], [.072, .052], [.088, .036], [.07, .012], [.03, -.012], [0, -.02], [-.03, -.012], [-.068, .012]], 4), [circle(.007, 12)], 0, .014, .0025, { face: K.straight, edge: K.steel }); for (const s of [-1, 1]) g.with(turn([0, 0, 1], s * .5, [s * .078, .04, .003]), () => g.of(K.ruby, () => plate(g, [[-.008, -.006], [.008, -.006], [.008, .03], [-.008, .024]], [], 0, .011, .0015))); }
export function pearl(g: Geo, r = .03) { g.of(K.pearl, () => ball(g, r, 18, 12)); }
/** a cut stone, its table towards her */
export function stone(g: Geo, r = .03, kind: number = K.stone, n = 8) {
  g.of(kind, () => {
    const ring = (q: number, z: number, o: number) => Array.from({ length: n }, (_, i) => { const a = ((i + o) / n) * TAU; return [q * r * Math.cos(a), q * r * Math.sin(a), z * r] as V3; });
    const flat = (a: V3, b: V3, c: V3) => { const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); g.tri(g.v(a, d), g.v(b, d), g.v(c, d)); };
    const T = ring(.56, .34, .5), S = ring(.8, .22, 0), G = ring(1, .02, .5), H = ring(1, -.04, .5), P = ring(.5, -.44, 0), c: V3 = [0, 0, -.84 * r], t: V3 = [0, 0, .34 * r];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; flat(t, T[i], T[j]); flat(T[i], S[j], T[j]); flat(T[i], S[i], G[i]); flat(T[i], G[i], S[j]); flat(S[j], G[i], G[j]); flat(G[i], H[i], G[j]); flat(G[j], H[i], H[j]); flat(H[i], P[j], H[j]); flat(H[i], P[i], P[j]); flat(P[i], c, P[j]); }
  });
}
/** a closed soft line through some points */
export function curve(p: V2[], n = 6): V2[] {
  const c = p.length, out: V2[] = [];
  for (let i = 0; i < c; i++) { const a = p[(i + c - 1) % c], b = p[i], d = p[(i + 1) % c], e = p[(i + 2) % c]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; const f = (j: 0 | 1) => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3); out.push([f(0), f(1)]); } }
  return out;
}
/** the outline of the heart in x and y */
export function outline(k = .86, n = 44): V2[] { const p: V2[] = []; for (let i = 0; i <= n; i++) { const q = skin(Math.PI / 2, mix(-1.52, 1.5, i / n)); p.push([q[0] * k, (q[1] - .02) * k + .02]); } for (let i = n; i >= 0; i--) { const q = skin(Math.PI / 2, mix(-1.52, 1.5, i / n)); p.push([-q[0] * k, (q[1] - .02) * k + .02]); } return p; }

/** wheel b next to wheel a, in this direction: where it stands and how it has to be turned so that the teeth fit */
export type At = { x: number; y: number; n: number; m: number; phase: number; spin: number };
export function beside(a: At, dir: number, n: number, m = a.m): At {
  const d = pitch(a.n, a.m) + pitch(n, m), pa = TAU / a.n, pb = TAU / n;
  // a tooth of a sits at dir + k * pa - so b must have a gap there, seen from the other side
  const off = (((dir - a.phase) % pa) + pa) % pa / pa, phase = dir + Math.PI + (off - .5) * pb;
  return { x: a.x + d * Math.cos(dir), y: a.y + d * Math.sin(dir), n, m, phase, spin: (-a.spin * a.n) / n };
}
const stand = (w: At, z: number): M => turn([0, 0, 1], w.phase, [w.x, w.y, z]);

export function clock(b: Box) {
  const ring: At = { x: HOLE[0], y: HOLE[1], n: 80, m: TOOTH, phase: 0, spin: 1 }, R = pitch(80);
  // the plate everything is screwed to
  b.part("plate", place(0, 0, -.05), (g) => plate(g, outline(.86), [circle(R - .055, 72, HOLE[0], HOLE[1])], 0, .045, .008, { face: K.grain, edge: K.gold }));
  b.part("ring", stand(ring, .012), (g) => { wheel(g, { n: 80, hole: R - .05, h: .032, face: K.turned }); g.of(K.gold, () => disc(g, [[R - .018, .032], [R - .018, .046], [R - .024, .052], [R - .044, .052], [R - .05, .046], [R - .05, .02]], 80)); }, { spin: 1 });
  const barrel = beside(ring, 2.3, 66), A = beside(ring, -.7, 36), B = beside(ring, -2.05, 40);
  b.part("wheel", stand(barrel, .014), (g) => { wheel(g, { n: 66, h: .05, hub: .05, face: K.turned, pin: .05 }); }, { spin: barrel.spin });
  b.part("wheel", stand(A, .014), (g) => wheel(g, { n: 36, arms: 4, w: .018, pin: .12 }), { spin: A.spin });
  b.part("wheel", stand(B, .014), (g) => wheel(g, { n: 40, arms: 5, w: .015, pin: .12 }), { spin: B.spin });
  // second floor
  const m2 = .0066, A2: At = { ...A, n: 58, m: m2 }, c = beside(A2, -2.55, 14), C2: At = { ...c, n: 46, m: m2 }, d = beside(C2, 2.92, 12), D2: At = { ...d, n: 44, m: m2 };
  b.part("wheel", stand(A2, .07), (g) => wheel(g, { n: 58, m: m2, h: .016, arms: 5, twist: .5, w: .013, rim: .018 }), { spin: A.spin });
  b.part("wheel", stand(c, .07), (g) => { wheel(g, { n: 14, m: m2, h: .05, hub: .016, face: K.steel, pin: .06 }); }, { spin: c.spin });
  b.part("wheel", stand(C2, .108), (g) => wheel(g, { n: 46, m: m2, h: .016, arms: 5, twist: -.5, w: .012, rim: .016 }), { spin: c.spin });
  b.part("wheel", stand(d, .1), (g) => wheel(g, { n: 12, m: m2, h: .04, hub: .014, face: K.steel, pin: .06 }), { spin: d.spin });
  b.part("wheel", stand(D2, .134), (g) => wheel(g, { n: 44, m: m2, h: .014, arms: 4, w: .011, rim: .015 }), { spin: d.spin });
  // on top of the spring house: what one winds
  const ratchet: At = { x: barrel.x, y: barrel.y, n: 48, m: .0076, phase: 0, spin: 0 }, crownW = beside(ratchet, .34, 34);
  b.part("bridge", place(0, 0, .082), (g) => plate(g, curve([[-.66, .44], [-.69, .6], [-.62, .75], [-.46, .82], [-.28, .79], [-.12, .7], [-.03, .645], [.04, .66], [.1, .6], [.06, .5], [-.06, .47], [-.13, .42], [-.18, .33], [-.3, .27], [-.42, .26], [-.56, .31]], 6), [circle(.05, 24, barrel.x, barrel.y)], 0, .03, .006, { face: K.stripes, edge: K.gold }));
  b.part("wheel", stand(ratchet, .114), (g) => { wheel(g, { n: 48, m: .0076, h: .02, face: K.turned, hub: .045 }); g.with(place(0, 0, .03), () => screw(g, .034, .018, K.blue, .3)); }, { spin: -.35 });
  b.part("wheel", stand(crownW, .114), (g) => { wheel(g, { n: 34, m: .0076, h: .02, face: K.turned, hub: .04 }); g.with(place(0, 0, .03), () => screw(g, .028, .016, K.blue, 1.4)); }, { spin: (.35 * 48) / 34 });
  // the lower bridge
  b.part("bridge", place(0, 0, .158), (g) => plate(g, curve([[.5, -.2], [.44, -.13], [.35, -.14], [.26, -.25], [.13, -.33], [-.03, -.345], [-.16, -.3], [-.26, -.28], [-.35, -.34], [-.34, -.44], [-.25, -.5], [-.1, -.49], [.02, -.52], [.13, -.6], [.26, -.52], [.37, -.4], [.48, -.31]], 6), [], 0, .03, .006, { face: K.stripes, edge: K.gold }));
  // the balance: this is what ticks
  const bx = .43, by = .47, esc: V2 = [.555, .115];
  b.part("wheel", turn([0, 0, 1], .1, [esc[0], esc[1], .06]), (g) => { const n = 15, p: V2[] = []; for (let i = 0; i < n; i++) for (const [t, r] of [[0, .068], [.1, .072], [.52, .1], [.6, .099], [.62, .072], [.8, .067]] as V2[]) { const a = ((i + t) / n) * TAU; p.push([r * Math.cos(a), r * Math.sin(a)]); } plate(g, p, windows(4, .016, .056, .009, 0, .006), 0, .012, .002, { face: K.straight, edge: K.steel }); g.of(K.steel, () => disc(g, [[0, -.05], [.008, -.045], [.008, .09], [0, .095]], 10)); }, { spin: -3.2 });
  b.part("anchor", turn([0, 0, 1], .28, [.51, .235, .082]), anchor);
  b.part("balance", place(bx, by, .165), (g) => balance(g));
  b.part("hair", place(bx, by, .206), (g) => hair(g));
  b.part("bridge", place(0, 0, .222), (g) => plate(g, curve([[.75, .62], [.72, .73], [.62, .77], [.54, .7], [.49, .58], [.455, .53], [.4, .515], [.385, .46], [.42, .425], [.47, .43], [.51, .47], [.58, .53], [.68, .55]], 6), [], 0, .028, .006, { face: K.stripes, edge: K.gold }));
  for (const [x, y, z, r] of [[bx, by, .25, .03], [A.x, A.y, .188, .03], [c.x, c.y, .188, .026], [d.x, d.y, .188, .026], [B.x, B.y, .188, .03], [barrel.x - .19, barrel.y + .16, .112, .024], [esc[0], esc[1], -.004, .022]] as [number, number, number, number][]) b.part("jewel", place(x, y, z), (g) => jewel(g, r));
  const rnd = dice(17);
  for (const [x, y, z, r] of [[.665, .67, .25, .034], [.455, -.215, .188, .028], [-.295, -.445, .188, .026], [.15, -.545, .188, .026], [-.62, .53, .112, .028], [-.5, .75, .112, .028], [.045, .575, .112, .026], [-.25, .335, .112, .024], [.72, .33, -.004, .026], [-.68, .2, -.004, .026], [.02, -.72, -.004, .026], [-.45, -.2, -.004, .024]] as [number, number, number, number][]) b.part("screw", place(x, y, z), (g) => screw(g, r, r * .62, K.blue, rnd() * 3));
  // the back
  const E: At = { x: -.36, y: .2, n: 70, m: TOOTH, phase: 0, spin: .8 }, F = beside(E, -.35, 52), H = beside(F, .9, 44), J = beside(E, -1.35, 34);
  for (const [w, z, n, arms, tw] of [[E, -.085, 70, 6, .4], [F, -.085, 52, 5, -.4], [H, -.085, 44, 5, 0], [J, -.085, 34, 4, .3]] as [At, number, number, number, number][]) b.part("wheel", stand(w, z), (g) => wheel(g, { n, h: .026, arms, twist: tw, w: .018, pin: .05 }), { spin: w.spin });
  b.part("bridge", turn([0, 1, 0], Math.PI, [0, 0, -.13]), (g) => plate(g, curve([[-.62, .34], [-.5, .5], [-.3, .52], [-.12, .4], [.06, .36], [.24, .46], [.44, .5], [.58, .36], [.52, .16], [.34, .06], [.16, .1], [.02, .04], [-.02, -.16], [-.08, -.4], [-.2, -.46], [-.3, -.36], [-.3, -.1], [-.46, .1]], 6), [circle(.07, 28, .36, .24)], 0, .03, .007, { face: K.stripes, edge: K.gold }));
  for (const [x, y] of [[.44, .4], [-.4, .42], [.18, -.36]]) b.part("screw", turn([0, 1, 0], Math.PI, [x, y, -.16]), (g) => screw(g, .034, .02, K.blue, rnd() * 3));
}

/** a door made of blades. open: 0 closed, 1 wide open. One blade; the others are the same, turned */
export const BLADES = 11;
export function blade(g: Geo, R: number) {
  // a sickle along the ring; its inner line runs through the middle of the door, so eleven of them close it completely
  const p: V2[] = [], n = 30; for (let i = 0; i <= n; i++) { const t = bladeAngle(i / n); p.push([(R + .02) * Math.cos(t), (R + .02) * Math.sin(t)]); }
  for (let i = n; i >= 0; i--) { const t = bladeAngle(i / n), q = R + .02 - R * 1.07 * Math.sin(Math.PI * clamp((i / n) * .98 + .01)) ** .62; p.push([q * Math.cos(t), q * Math.sin(t)]); }
  plate(g, p, [], 0, .006, .0022, { face: K.blade, edge: K.blade });
}
const bladeAngle = (k: number) => k * 2.05 - .12;
export { arc, lathe };

/** little things that fly about when it opens: every one of them has a place inside */
export function crumbs(b: Box) {
  const r = dice(5), spot = (): V3 => { const a = r() * TAU, q = Math.sqrt(r()) * .5; return [q * Math.cos(a), .05 + q * Math.sin(a) * .9, (r() - .5) * .3]; }, any = (): M => turn(unit([r() - .5, r() - .5, r() - .5]), r() * 6, spot());
  for (let i = 0; i < 26; i++) b.part("pearl", any(), (g) => pearl(g, .018 + r() * .016));
  for (let i = 0; i < 18; i++) b.part("stone", any(), (g) => stone(g, .02 + r() * .018, i % 3 ? K.stone : K.ruby));
  for (let i = 0; i < 22; i++) b.part("bolt", any(), (g) => screw(g, .016 + r() * .008, .012, i % 2 ? K.blue : K.gold, r() * 3));
  for (let i = 0; i < 12; i++) { const n = 10 + Math.floor(r() * 16); b.part("cog", any(), (g) => wheel(g, { n, m: .0062, h: .014, arms: n > 16 ? 4 : 0, w: .009, hub: .014, rim: .012, face: i % 3 ? K.turned : K.steel, pin: .03 })); }
  for (let i = 0; i < 6; i++) b.part("coil", any(), (g) => coil(g, .02 + r() * .012, .1 + r() * .06, 6, .0045, i % 2 ? K.steel : K.gold));
}
