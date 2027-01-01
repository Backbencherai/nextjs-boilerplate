import { ratio } from "../../photos";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { PRINT, Thing, drawn, type Block } from "../../world/things";
import { FEET, SHAPES, type Shape } from "../../world/toys";
import { LAC as L, type Piece } from "../../world/wood";
import { Place, block } from "../place";
import { clamp, ease, mix, ramp, type Script } from "../script";
import { MOOD, tint } from "../mood";
import { frame, type View } from "../view";

/* A dolls' house. Whoever lives there has only pictures of the same two on the walls. */
const W = 17.5, H = 14.4, D = 10, T = .8, ROWS = 4, Z = 2.7, LEDGE = 2.5;
/** who hangs where: from the left to the right, from the top down */
export const WALLS = [["015", "046"], ["063", "044"], ["037", "061"], ["060", "043"]];
const PAPER: [string, string, string][] = [["#f6d98a", "#f0a60c", "dots"], ["#cfe6d6", "#1f7f45", "leaves"], ["#f6c6cf", "#6c2c5e", "stripes"], ["#cfe3f1", "#22408f", "dots"], ["#f8e6bb", "#e8701a", "fans"], ["#d9cfee", "#6c2c5e", "leaves"], ["#d2ead9", "#0f8480", "stripes"], ["#fbe3a4", "#22408f", "fans"]];
/** in which second of its way through the house it is where */
const ROOM = 1.72, FALL = .46;
export class House extends Place {
  mood = MOOD.golden;
  private rows: Thing[] = []; private roof!: Thing; private pics: Block[] = []; private grown = 0; private toys: { l: ReturnType<Place["s"]["t"]["lot"]>; list: { p: Piece; row: number; y: number }[] }[] = []; private knocked = -1;
  protected async make() {
    const { t, fine } = this.s, walls = [L.cream, L.cream, L.cream, L.cream], rims = [[L.teal, L.turmeric], [L.orange, L.sky], [L.indigo, L.pink], [L.leaf, L.turmeric]];
    for (let r = 0; r < ROWS; r++) {
      const pic = drawn(W * 2 * 26, H * 26, (g) => { g.scale(26, 26); for (const c of [0, 1]) { const [a, b, how] = PAPER[r * 2 + c]; g.save(); g.beginPath(); g.rect(c * W, 0, W, H); g.clip(); g.fillStyle = a; g.fillRect(c * W, 0, W, H); g.fillStyle = b; g.strokeStyle = b; g.globalAlpha = .34; g.lineWidth = .12; for (let y = 0; y < 9; y++) for (let x = 0; x < 11; x++) { const X = c * W + x * 1.75 + (y % 2) * .87, Y = y * 1.75 + .4; g.save(); g.translate(X, Y); if (how === "dots") { g.beginPath(); g.arc(0, 0, .2, 0, 7); g.fill(); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.arc(0, .42, .08, 0, 7); g.fill(); } } else if (how === "leaves") { g.rotate((x + y) % 2 ? .7 : -.7); g.beginPath(); g.moveTo(0, -.55); g.quadraticCurveTo(.4, 0, 0, .55); g.quadraticCurveTo(-.4, 0, 0, -.55); g.fill(); } else if (how === "stripes") { if (y === 0) g.fillRect(-.28 - (0 * y), -2, .56, 20); } else { for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(0, .8, i * .29, Math.PI, 0); g.stroke(); } } g.restore(); } g.restore(); } });
      const s = work((w) => { // floor, two walls, one in the middle with a gate, a back with wallpaper
        w.move({ x: r % 2 ? 1.6 : -1.6, y: 0 }, (q) => q.box(W * 2 - 3.2, T, D, .1, 3)); /* the hole is at the other end */ w.move({ x: r % 2 ? -W + .05 : W - .05, y: 0 }, (q) => q.box(.9, T, D, .1, 3)); w.move({ x: r % 2 ? -W + 1.6 : W - 1.6, z: -D / 2 + 1.1 }, (q) => q.box(3, T, 2.2, .08, 3));
        for (const x of [-W - T / 2, W + T / 2]) w.move({ x }, (q) => q.box(T, H, D + .5, .12, 0)); w.move({ z: -D / 2 - .2 }, (q) => q.box(W * 2, H, .4, .05, 0)); w.move({ x: 0, z: -D / 2 + 1.5 }, (q) => q.box(.7, H, 3, .08, 0)); w.move({ x: 0, y: H - 2.2 }, (q) => q.box(.7, 2.2, D - .1, .08, 0));
        w.page((u, v) => [(u - .5) * W * 2, v * H, -D / 2 + .03], 2, 1); w.move({ y: -.15, z: D / 2 + .32 }, (q) => q.box(W * 2 + T * 2 + .5, 1.05, .6, .14, 1)); w.move({ y: T, z: -D / 2 + .22 }, (q) => q.box(W * 2, .75, .3, .05, 2)); for (const c of [-1, 1]) { w.move({ x: c * (W / 2 + .2), y: T + LEDGE - .34, z: -D / 2 + 1.35 }, (q) => q.box(W - 1.3, .34, 2.1, .08, 2)); for (const e of [-1, 1]) w.move({ x: c * (W / 2 + .2) + e * 6, y: T + .1, z: -D / 2 + 1.2 }, (q) => q.box(.4, LEDGE - .4, 1.5, .06, 3)); }
        // the keys one rolls over
        for (let i = 0; i < 18; i++) { const x = -W + 1.9 + i * 1.86; if (Math.abs(x) < .6 || (r % 2 ? x < -W + 3.4 : x > W - 3.4)) continue; w.move({ x, y: T, z: Z }, (q) => q.box(1.45, .26, 3.1 + 1.5 * ((i * 7) % 18) / 18, .08, 10 + [0, 1, 2, 4, 5, 6, 7, 10][(i + r * 3) % 8])); } }, fine);
      const a = new Thing(s, t.shared, [walls[r], rims[r][0], rims[r][1]], r === ROWS - 1 ? [17, 9] : null, { frag: PRINT, more: { uPic: { value: pic }, uSize: { value: [1, 1, .92, 0] } } }); t.add(a); this.own(a); this.rows.push(a);
      for (const c of [0, 1]) { const id = WALLS[r][c], b = await block(this.s, id, ratio(id) > 1 ? 86 : 51); b.turn.y = c ? -.05 : .05; this.pics.push(b); this.own(b); } }
    this.roof = new Thing(work((w) => { w.box(W * 2 + T * 2 + 1.2, .8, D + 1.4, .16, 1); w.move({ y: .8 }, (q) => q.roof(W * 2 + 2.2, 8.2, D + .6, .16, [0, 2, 2, 0, 0])); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) w.move({ x: s * (1.7 + i * 2.05), y: 8.9 - i * .92, z: D / 2 + .55, rx: Math.PI / 2 }, (q) => q.turn([[0, 0], [.62, 0, .05, 1], [.55, .25, .1], [0, .3]], 14)); w.move({ x: -8.9, y: 2.6, z: 0 }, (q) => { q.turn([[1.45, 0, 0, 1], [1.9, 0, .05, 1], [1.9, 6.1, .05], [2.25, 6.1, .06, 2], [2.25, 6.9, .08], [1.5, 6.9, .06], [1.45, 5.8]], 26); }); w.move({ x: 0, y: 3.9, z: D / 2 + .5, rx: Math.PI / 2 }, (q) => q.turn([[0, 0], [1.5, 0, .05, 2], [1.4, .3, .08], [1.05, .32, .03, 14], [0, .34]], 26)); }, fine), t.shared, [L.orange, L.turmeric, L.pink], null); t.add(this.roof); this.own(this.roof);
    // what stands around in the rooms, and around the house
    const in_: [Shape, number, number, number, [number, number, number], number][] = [["pot", 0, -4.6, 3.6, [L.sky, L.turmeric, L.indigo], 1.1], ["leaf", 1, -12.2, 0, [L.leaf, L.mint, 0], 1.2], ["lamp", 2, 13.6, 2.2, [L.pink, L.turmeric, 0], 1.3], ["bird", 3, -12.6, 0, [L.lemon, L.orange, L.teal], 1.2], ["girl", 0, -15.2, -1.6, [L.pink, L.indigo, L.black], 1.15], ["boy", 2, 14.4, -.6, [L.lemon, L.indigo, L.black], 1.1], ["lattu", 1, -3.0, -1, [L.mint, L.plum, L.turmeric], 1.1], ["stack", 3, -4.2, -1.6, [L.mint, 0, 0], .95]];
    for (const k of new Set(in_.map((q) => q[0]))) { const list = in_.filter((q) => q[0] === k).map(([, row, x, z, c, s]) => ({ row, y: 0, p: { x: this.o.x + x, z: this.o.z - 2.4 + z * .25, y: -50, s, c, turn: -x * .02 } as Piece })); const l = t.lot(SHAPES[k](fine), list.map((q) => q.p), FEET[k]); this.toys.push({ l, list }); this.own(l); }
    const out: [Shape, number, number, number, [number, number, number]][] = [["ball", -26, 1, 1.9, [L.leaf, L.leaf, 0]], ["cone", -33, -4, 1.8, [L.teal, L.turmeric, 0]], ["ball", 27, -2, 1.7, [L.mint, L.mint, 0]], ["cone", 34, 2, 1.9, [L.leaf, L.olive, 0]], ["palm", -42, -2, 2.0, [L.leaf, L.teal, L.coffee]], ["palm", 43, -5, 2.0, [L.leaf, L.teal, L.coffee]], ["auto", 29, 9, 1.5, [L.leaf, L.turmeric, L.cream]], ["peacock", -29, 9, 1.5, [L.indigo, L.teal, L.turmeric]], ["kite", 33, -9, 3.6, [L.sky, L.turmeric, L.pink]], ["ball", -50, -9, 3.0, [L.leaf, L.leaf, 0]], ["cone", 58, -8, 3.2, [L.teal, L.turmeric, 0]], ["cone", -64, -14, 3.4, [L.leaf, L.olive, 0]]];
    for (const k of new Set(out.map((q) => q[0]))) { const m = t.lot(SHAPES[k](fine), out.filter((q) => q[0] === k).map(([, x, z, s, c]) => ({ x: this.o.x + x, z: this.o.z + z, s, c, at: .3 + Math.abs(x) * .03, hop: 8, from: [this.o.x + x * 1.4, this.o.z + z + 6] as [number, number] })), FEET[k], { clock: this.clock }); this.own(m); }
    for (const [x, z, s] of [[-41, -14, 4.6], [50, -18, 5.6], [-78, -30, 6.2], [86, -34, 6.6]] as const) { const q = new Thing(SHAPES.cloud(fine), t.shared, [L.cream], [s, s * 8]); q.at.copy(this.at(x, 0, z)); q.s = s; q.glow.value.set(.62, .56, .46); q.put(); t.add(q); this.own(q); }
    const P: [number, number, number][] = [], y = (r: number) => (ROWS - 1 - r) * H + T + .26; this.path = []; for (let r = 0; r < ROWS; r++) { const d = r % 2 ? -1 : 1; P.length = 0; P.push([-d * (r ? W - 1.7 : 8.9), y(r), Z], [d * (W - 1.7), y(r), Z]); this.path.push(P.slice(0, 2) as never); } this.put();
  }
  private path: [number, number, number][][] = [];
  papers(i: number) { const { floor } = this.s.t, { x, z } = this.o; floor.sheet(i, { x, z: z + 1, w: 54, h: 20, turn: -.02, color: paper(L.olive).lerp(paper(L.mint), .55), up: .07 }); floor.sheet(i + 1, { x: x - 9, z: z + 18, w: 4, h: 14, turn: .04, color: paper(L.cream), up: .05 }); }
  /** how high the house has grown out of the floor: each storey pushes the others up */
  private put() {
    const g = this.grown, up = (r: number) => (g - 1 - r) * H, { x, z } = this.o; this.rows.forEach((a, r) => { a.at.set(x, Math.max(-60, up(r) < -H ? -200 : up(r)), z); a.put(); }); this.roof.at.set(x, g * H, z); this.roof.put();
    this.pics.forEach((b, i) => { const r = i >> 1, c = i % 2; b.at.set(x + (c ? 1 : -1) * (W / 2 + .2) + (b.w < 9 && r % 2 ? 0 : 0), up(r) < -H + .1 ? -200 : up(r) + T + LEDGE, z - D / 2 + 1.5); b.turn.x = -.03 + Math.sin(g * 9 + i) * .03 * (g < ROWS ? 1 : 0); b.put(); }); for (const q of this.toys) q.list.forEach((e, i) => q.l.set(i, { y: up(e.row) < -H + .1 ? -200 : up(e.row) + T }));
  }
  tick(dt: number) { if (this.grown < ROWS || this.knocked < 0) { this.put(); if (this.grown >= ROWS) this.knocked = 1; } }
  private tower = (v: View) => { const k = this.tall, g = this.grown * H; frame(v, { mid: this.at(k ? -3.4 : -3, g + 2.2, 0), w: k ? 31 : 50, h: 24, pitch: .16, yaw: -.16, top: k ? .34 : .30, bottom: .06, fov: k ? 34 : 30 }, this.s.aspect()); v.sharp.copy(this.s.p.at); v.mid.set(this.o.x, g * .5, this.o.z); v.reach = 50; v.tall = 74; v.open = .5; v.haze = 260; tint(v, this.mood); };
  private follow = (v: View) => { const k = this.tall, p = this.s.p.foot, r = clamp((ROWS * H - p.y) / H, 0, 3.999), d = Math.floor(r) % 2 ? -1 : 1, x = clamp(p.x - this.o.x + d * (k ? 1.5 : 2.5), k ? -W * .52 : -W * .55, k ? W * .52 : W * .55); frame(v, { mid: this.at(x, this.eye + H * .5 + (k ? 0 : .2), 0), w: k ? 18.5 : 28, h: H + 2.6, pitch: .07, yaw: clamp(-x * .008, -.12, .12), top: .04, bottom: .04, left: .01, right: .01, fov: k ? 36 : 30 }, this.s.aspect()); v.sharp.set(p.x, p.y + 3, this.o.z - 1); v.mid.set(this.o.x, ROWS * H * .5, this.o.z); v.reach = 50; v.tall = 74; v.open = .35; tint(v, this.mood); };
  private eye = 0;
  private whole = (v: View) => { const k = this.tall; frame(v, { mid: this.at(0, 32, 0), w: k ? 40 : 90, h: 68, pitch: .10, yaw: k ? -.12 : -.22, top: k ? .215 : .20, bottom: k ? .09 : .04, fov: 27 }, this.s.aspect()); v.sharp.copy(this.at(0, 30, 2)); v.mid.set(this.o.x, 30, this.o.z); v.reach = 64; v.tall = 74; v.open = .3; v.haze = 620; tint(v, this.mood); };
  *play(): Script {
    const { p, crew, say, cue } = this.s, o = this.o; this.grown = 0; this.knocked = -1; yield p.roll(o.x - 5, o.z + 1, .9);
    // it grows under the dot, storey by storey
    p.foot.y = .8; crew.go(this.tower, 1.3); p.press(.5); for (let r = 1; r <= ROWS; r++) { let t = 0; cue("storey", r / ROWS); yield () => { t += this.step; const k = clamp(t / .52), e = 1 + 1.9 * (k - 1) ** 3 + .9 * (k - 1) ** 2; this.grown = r - 1 + (k >= 1 ? 1 : e); p.foot.y = this.grown * H + 7.3; return k >= 1; }; p.press(.45); yield .1; } this.grown = ROWS; this.knocked = -1;
    say({ line: "In this house?" }); yield 1.9; say(null); const top = ROWS * H; yield p.hop(o.x - 8.9, top + 9.5, o.z, 3, .6); this.eye = (ROWS - 1) * H; crew.go(this.follow, 1.25); cue("chimney"); const c0 = p.foot.clone(); yield p.act(.72, (k) => { p.foot.set(o.x - 8.9, mix(c0.y, (ROWS - 1) * H + T + .26, k * k), mix(o.z, o.z + Z, ramp(k, .6, 1))); }, () => p.press(.9)); cue("floor", .8);
    for (let r = 0; r < ROWS; r++) { const [a, b] = this.path[r], n = r ? 2 : 1.5; let last = -1, t = 0; const TT = ROOM * n; p.act(TT, (k) => { const e = mix(k, ease(k), .35); p.foot.set(o.x + mix(a[0], b[0], e), a[1], o.z + a[2]); const key = Math.floor((p.foot.x - o.x + W - 1) / 1.86); if (key !== last) { last = key; cue("key", ((key * 7 + r * 5) % 18) / 18, (p.foot.x - o.x) / W); } }); yield () => { t += this.step; return t >= TT; };
      if (r < ROWS - 1) { const e0 = this.eye, e1 = e0 - H, y0 = p.foot.y; cue("fall"); yield p.act(FALL, (k) => { p.foot.y = mix(y0, y0 - H, k * k); this.eye = mix(e0, e1, ease(k)); }, () => p.press(.8)); cue("floor", .6); this.eye = e1; } }
    // out again, and a look back
    cue("fall"); const y1 = p.foot.y; yield p.act(.3, (k) => { p.foot.y = mix(y1, 0, k * k); p.foot.z = o.z + mix(Z, 4, k); }); p.press(.6); crew.go(this.whole, 2.5); p.roll(o.x - 11, o.z + 15, 1.3); yield 1.7; say({ line: "The same two on every wall." }); yield 2.9; say({ line: "No room for a third." }); yield 1.8;
  }
 
  leave() { this.grown = ROWS; this.put(); }
}
