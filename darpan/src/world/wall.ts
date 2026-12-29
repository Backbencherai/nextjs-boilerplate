import { GLSL3, Matrix4, Object3D, Quaternion, RawShaderMaterial, Vector3, type IUniform, type Mesh, type Texture } from "three";
import { random } from "../lib/random";
import { along, arch, inside, type Point } from "./arch";
import { Flames, tremble } from "./flame";
import { ABOVE, BAND, BESIDE, COVE, dress, EDGE, FRONT, HALL, LONG, onto, OPENING, ROOF, Skin, VERT, WALL, type Light } from "./hall";
import { Niches, NAMES, NICHE, spot, type Cell } from "./niches";
import { Cut, Drawing } from "./ornament";
import { empty, Pieces, type Set3 } from "./pieces";

/* The wall she comes home to: the great arch, and around it eight niches. It is measured anew for every screen, so that everything
   is as large as it can be and nothing lies on anything else. */
const H = HALL, TOP = ABOVE + .19, BASE = .16, TALL = 1.36, SIDE = BESIDE + BAND + .025;
export type Plan = { cells: Cell[]; /** half of what one sees across, the lowest and the highest place one sees */ half: number; low: number; high: number; /** dots of the screen for a metre */ scale: number; stacked: boolean; key: string };
/** W, H: the screen; top, foot: what the page needs above and below for itself */
export function measure(W: number, HH: number, top: number, foot: number): Plan {
  const cells: Cell[] = [], stacked = W / HH < .95; let scale: number, high: number;
  if (stacked) {
    const cell = Math.min((W - 8) / 4, 172, (HH - top - foot) * .152), rows = 2 * TALL * cell; scale = Math.min(W / 2.70, (HH - top - foot - rows) / (TOP - BASE)); const s = cell / scale, rest = Math.max(0, HH - top - foot - rows - (TOP - BASE) * scale), gap = Math.min(rest * .24, 22) / scale;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) cells.push({ x: (c - 1.5) * Math.min(s * 1.12, ((W / scale) * .985) / 4), foot: BASE - gap * (r + .6) - r * TALL * s - 1.10 * s, s }); high = TOP + (top + (rest - gap * scale * 1.6) * .52) / scale;
  } else {
    scale = Math.min((HH - top - foot) / (TOP - BASE), W / 2 / (SIDE + 1.27)); const half = W / 2 / scale, s = Math.min(.895, (half - SIDE - .03) / 2), gap = Math.min(.16, (half - SIDE - 2 * s) / 3), y0 = .37, room = ABOVE - .05 - y0, up = Math.min(.12, (room - 2 * TALL * s) / 3); high = TOP + (top + Math.max(0, HH - top - foot - (TOP - BASE) * scale) * .5) / scale;
    for (let r = 0; r < 2; r++) for (const c of [-2, -1, 1, 2]) cells.push({ x: Math.sign(c) * (SIDE + gap + (Math.abs(c) - .5) * s + (Math.abs(c) - 1) * gap), foot: y0 + (room - 2 * TALL * s - up) / 2 + (1 - r) * (TALL * s + up) + .26 * s, s });
  }
  return { cells, half: W / 2 / scale, high, low: high - HH / scale, scale, stacked, key: `${W}x${HH}x${Math.round(top)}` };
}
const line = (c: Cell, out = 0): Point[] => arch(NICHE.a * c.s, c.foot, c.foot + NICHE.spring * c.s, c.foot + NICHE.tip * c.s, 7, .035 * c.s, out * c.s);
const plate = (c: Cell, r = 0): Point[] => { const w = (.462 - r) * c.s, y0 = c.foot - (.218 - r) * c.s, y1 = c.foot - (.058 + r) * c.s, q = .040 * c.s; return [[c.x - w + q, y0], [c.x + w - q, y0], [c.x + w, y0 + q], [c.x + w, y1 - q], [c.x + w - q, y1], [c.x - w + q, y1], [c.x - w, y1 - q], [c.x - w, y0 + q]]; };
const shift = (l: Point[], x: number): Point[] => l.map(([u, v]) => [u + x, v]), closed = (l: Point[], n = 6): Point[] => { const o: Point[] = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } o.push(l[0]); return o; };

export class Wall {
  readonly group = new Object3D(); readonly niches: Niches; readonly flames: Flames; plan!: Plan; private skin?: Mesh; private pieces?: Pieces; private readonly mat: RawShaderMaterial; readonly come; readonly low = { value: 0 }; readonly dull = { value: 0 }; private readonly way = { value: { x: .5, y: .35 } };
  constructor(readonly light: Light, maps: { relief: Texture; grain: Texture }, private readonly room: Record<string, IUniform>) {
    this.come = { value: { x: 0, y: 1.42, z: 0, w: 99 } as { x: number; y: number; z: number; w: number } }; this.mat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: WALL, uniforms: { ...light, uCome: this.come, uDull: this.dull, uRelief: { value: maps.relief }, uGrain: { value: maps.grain } } as never, side: 2 }); this.niches = new Niches(light as never); this.flames = new Flames(NAMES.length, light.uFocus as never, light.uDeep as never); this.flames.mesh.renderOrder = 8;
  }
  /** how far the round mirror leans back */ tip = .60;
  /** how much light one lamp gives to the wall, and from where */ glow = .034; off = .34; lift = .1;
  build(p: Plan) {
    if (this.plan?.key === p.key) return; this.plan = p; for (const o of [...this.group.children]) this.group.remove(o); this.skin?.geometry.dispose(); this.pieces?.mesh.geometry.dispose(); (this.pieces?.mesh.material as RawShaderMaterial | undefined)?.dispose();
    const X = p.half + .25, low = Math.min(-.1, p.low - .25), s = new Skin(), holes = p.cells.map((c) => shift(line(c), c.x)), F = BAND; this.low.value = low;
    // the wall itself with its nine openings, and the bend into the ceiling
    s.holed(-X, low, X, H.h, OPENING, ...holes); s.face(COVE, -X, 0, X, LONG, 1, 14, 3); s.face(ROOF, -X, H.bend, X, 3.6, 1, 1, 3); s.deep(OPENING, H.deep); s.sheet((a, t) => ({ p: new Vector3((a * 2 - 1) * H.a, H.foot, -t * H.deep), n: new Vector3(0, 1, 0), u: new Vector3(1, 0, 0), uv: [a * 2 * H.a, t * H.deep] }), 1, 1);
    s.bar(OPENING, .011); s.bar(OPENING, .008, -H.deep + .004); s.bar([[-X, H.foot], [X, H.foot]], .014); s.bar([[-X, H.h - .004], [X, H.h - .004]], .02); for (const y of [.290, .178]) s.bar([[-X, y], [X, y]], .009);
    for (const [i, c] of p.cells.entries()) {
      const k = c.s; s.deep(holes[i], .034); s.bar(holes[i], .013 * k); s.bar([[c.x - .474 * k, c.foot - .016 * k], [c.x + .474 * k, c.foot - .016 * k]], .021 * k, .002);
      // a frame around each of them, and a plate for its name
      s.bar(closed([[c.x - .485 * k, c.foot - .242 * k], [c.x + .485 * k, c.foot - .242 * k], [c.x + .485 * k, c.foot + 1.098 * k], [c.x - .485 * k, c.foot + 1.098 * k]], 4), .0062 * k); const o = plate(c), m: Point = [c.x, c.foot - .138 * k]; o.forEach((a, j) => { const b = o[(j + 1) % o.length]; s.sheet((u, t) => { const q: Point = [m[0] + (a[0] + (b[0] - a[0]) * u - m[0]) * t, m[1] + (a[1] + (b[1] - a[1]) * u - m[1]) * t]; return { p: new Vector3(q[0], q[1], .0035), n: new Vector3(0, 0, 1), u: new Vector3(1, 0, 0), uv: q }; }, 1, 1, 4); }); s.bar(closed(o), .0068 * k, .003);
    }
    { const w = .30, y0 = .190, y1 = .278, q = .020, o: Point[] = [[-w + q, y0], [w - q, y0], [w, y0 + q], [w, y1 - q], [w - q, y1], [-w + q, y1], [-w, y1 - q], [-w, y0 + q]], m: Point = [0, .234]; o.forEach((a, j) => { const b = o[(j + 1) % o.length]; s.sheet((u, t) => { const e: Point = [m[0] + (a[0] + (b[0] - a[0]) * u - m[0]) * t, m[1] + (a[1] + (b[1] - a[1]) * u - m[1]) * t]; return { p: new Vector3(e[0], e[1], .0035), n: new Vector3(0, 0, 1), u: new Vector3(1, 0, 0), uv: e }; }, 1, 1, 4); }); s.bar(closed(o), .0050, .003); }
    this.skin = s.mesh(this.mat);
    // everything that is made of small mirrors
    const all = empty(), free = (x: number, y: number, r: number, m = .5) => p.cells.every((c) => Math.abs(x - c.x) > m * c.s + r || y > c.foot + 1.105 * c.s + r || y < c.foot - .25 * c.s - r), one = new Drawing(3, (x, y, r) => !inside(EDGE, x, y) && !(Math.abs(x) < H.a + .01 && y < H.foot + .03) && Math.abs(x) < X - r && free(x, y, r)); dress(one, X);
    for (const q of [-1, 1]) one.band(q < 0 ? -X : BESIDE + F, ABOVE, X - BESIDE - F, F, 0, 1); one.band(-X, .234, 2 * X, .085, 0, 2);
    if (p.stacked) for (const q of [-1, 1]) one.diaper(q > 0 ? BESIDE + F + .02 : -X, .40, q > 0 ? X : -BESIDE - F - .02, ABOVE - .08, .30, .46); else for (const q of [-1, 1]) one.diaper(q > 0 ? BESIDE + F + .01 : -X, .38, q > 0 ? X : -BESIDE - F - .01, ABOVE - .08, .24, .37);
    if (low < .1) one.diaper(-X, low, X, .165, .24, .37); one.dust(-BESIDE, .40, BESIDE, ABOVE - .06, 2600); one.dust(-X, .40, -BESIDE - F, ABOVE, 900); one.dust(BESIDE + F, .40, X, ABOVE, 900); if (low < .1) one.dust(-X, low, X, .165, 900); onto(one.list, FRONT, all, 11);
    const gone = (v: number) => H.bend * (1 - Math.cos((v / LONG) * (Math.PI / 2))), two = new Drawing(5, (x, y, r) => y > r && y < LONG - r && Math.abs(x) < X - r); two.band(-X, .055, 2 * X, .085, 0, 3); two.diaper(-X, .12, X, LONG * .8, .345, .53); two.dust(-X, .1, X, LONG * .8, 500); onto(two.list, COVE, all, 12); void gone;
    // around every niche: pearls, drops, a rose in each corner
    for (const [i, c] of p.cells.entries()) {
      const k = c.s, own = new Drawing(31 + i, (x, y, r) => Math.abs(x - c.x) < .474 * k - r && y < c.foot + 1.088 * k - r && y > c.foot + .004 && !inside(shift(line(c, .016), c.x), x, y)); for (const a of along(line(c, .031), .0215 * k)) own.put(Cut.Round, a.x + c.x, a.y, .0078 * k); along(line(c, .062), .047 * k).forEach((a, j) => own.put(j % 2 ? Cut.Kite : Cut.Drop, a.x + c.x, a.y, (j % 2 ? .0085 : .0140) * k, (j % 2 ? .0130 : .0205) * k, a.a, j % 2 ? 1 + ((i + j) % 3) : 0));
      for (const q of [-1, 1]) { own.rose(c.x + q * .375 * k, c.foot + .990 * k, .088 * k, 12, 1 + (i % 3)); own.put(Cut.Mango, c.x + q * .262 * k, c.foot + 1.040 * k, q * .016 * k, .030 * k, q * 1.2, 2); own.put(Cut.Mango, c.x + q * .425 * k, c.foot + .868 * k, q * -.014 * k, .028 * k, q * .1, 2); } own.put(Cut.Petal, c.x, c.foot + 1.063 * k, .010 * k, .018 * k, Math.PI / 2, 1); own.dust(c.x - .474 * k, c.foot + .55 * k, c.x + .474 * k, c.foot + 1.09 * k, 1900 / (k * k), .0062 * k, .0036 * k); onto(own.list, FRONT, all, 40 + i);
      this.vault(c, all, i);
    }
    this.pieces = new Pieces(all, { ...this.light, ...this.room, uLow: this.low } as Record<string, IUniform>); this.pieces.u.uCome = this.come as never; this.pieces.u.uWay = this.way; (this.pieces.mesh.material as RawShaderMaterial).uniforms.uCome = this.come as never; (this.pieces.mesh.material as RawShaderMaterial).uniforms.uWay = this.way as never; this.pieces.mesh.renderOrder = 4;
    this.niches.place(p.cells); this.group.add(this.skin, this.pieces.mesh, this.niches.group, this.flames.mesh);
  }
  /** small mirrors in the dome of a niche, turned the way the dome is bent; and the glass of the old mirror itself */
  private vault(c: Cell, to: Set3, seed: number) {
    const { half, deep, dome, spring, wall, tilt } = NICHE, rnd = random(90 + seed), T = Math.cos(tilt), S = Math.sin(tilt), hole = shift(line(c, -.012), c.x), m = new Matrix4(), q = new Quaternion(), n = new Vector3(), u = new Vector3(), v = new Vector3(), at = (th: number, f: number) => { const x = -half * Math.cos(th) * Math.cos(f), y = wall * .8 + deep * Math.sin(th) * Math.cos(f), z = spring + dome * Math.sin(f); return { x, y, z, X: c.x + x * c.s, Y: c.foot + ((z * T + y * S) / T) * c.s }; };
    // what stands in front of the dome
    const who = NAMES[seed], hides = (x: number, y: number) => (who === "mirror" ? Math.hypot(x, y - .598) < .245 : who === "lantern" ? Math.abs(x) < .035 || Math.abs(x - .235) < .022 || (Math.abs(x) < .125 && y < .70) : who === "real" ? Math.abs(x) < .17 && y < .66 : false);
    const put = (th: number, f: number, cut: Cut, w: number, h: number, tint: number) => { const a = at(th, f), b = at(th + .01, f), X = (a.X - c.x) / c.s, Y = (a.Y - c.foot) / c.s; if (!inside(hole, a.X, a.Y) || hides(X, Y)) return; n.set(-a.x / (half * half), -(a.z - spring) / (dome * dome), (a.y - wall * .8) / (deep * deep)).normalize(); u.set(b.x - a.x, b.z - a.z, -(b.y - a.y)).normalize(); v.crossVectors(n, u); m.makeBasis(u, v, n); q.setFromRotationMatrix(m); to.at.push(a.X, a.Y, -.016); to.turn.push(q.x, q.y, q.z, q.w); to.form.push(w * c.s, h * c.s, cut, tint); to.luck.push(rnd(), rnd(), rnd(), rnd()); };
    const N = 11; for (let i = 0; i < N; i++) { const th = ((i + .5) / N) * Math.PI; if (th < .3 || th > Math.PI - .3) continue; put(th, .13, Cut.Round, .0135, .0135, 1 + (i % 3)); put(th, .33, Cut.Petal, .0125, .030, 0); for (const d of [-.055, .055]) put(th + d, .25, Cut.Round, .0062, .0062, 0); put(th, .56, Cut.Kite, .0115, .021, 0); put(th, .74, Cut.Round, .0078, .0078, 4); }
    for (let i = 1; i < N; i++) { const th = (i / N) * Math.PI; for (const f of [.10, .22, .34, .46, .58, .70, .82]) if (th > .3 && th < Math.PI - .3) put(th, f, Cut.Round, .0056, .0056, 0); }
    if (NAMES[seed] === "mirror") { const [X, Y] = spot(c, .5, .5725), a = this.tip; q.setFromAxisAngle(n.set(1, 0, 0), -a); to.at.push(X, Y, -.012); to.turn.push(q.x, q.y, q.z, q.w); to.form.push(.1480 * c.s, .1500 * c.s, Cut.Round, 0); to.luck.push(.5, .5, 0, 0); }
  }
  /** how far the wall has come out of the dark, from the middle of the arch */
  wave(r: number, soft = .6, far = .30) { this.come.value.w = r; this.way.value.x = soft; this.way.value.y = far; }
  /** wind: how much the small flames lean */
  tick(t: number, wind = 0) {
    const n = this.niches, f = this.light.uFire.value, on = n.on; this.flames.u.uT.value = t; const g = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; n.cells.forEach((c, i) => { const [x, y, z, size] = n.flame(i), w = on[i], k = tremble(t, i * 2.7), lean = wind + .10 * Math.sin(t * 1.3 + i * 1.9); this.flames.set(i, x, y, z, size, lean, lean * .5, (.35 + .65 * w) * k * (1 + .6 * Math.max(0, Math.sin(Math.min(1, w) * Math.PI))), w); const q = g[c.x < -.001 ? (this.plan.stacked && i > 3 ? 2 : 0) : this.plan.stacked && i > 3 ? 2 : 1]; q[0] += w; q[1] += w * x; q[2] += w * y; });
    g.forEach(([w, x, y], i) => f[i + 1].set(w ? x / w : 0, w ? y / w + this.lift : 0, this.off, w * this.glow * tremble(t, i * 5 + 1))); n.tick();
  }
}
