import { Raycaster, Vector2, Vector3 } from "three";
import { home, stage, table } from "../../app/director";
import { MOOD, tint } from "../../story/mood";
import { board, disc, DISC, moving, rack, SIZE, slide, STRIKER, TOP, type Body } from "../../story/places/carrom";
import { clamp, ease, mix } from "../../story/script";
import { frame, view, type View } from "../../story/view";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing } from "../../world/things";
import { FEET, SHAPES } from "../../world/toys";
import { LAC as L, type Lot } from "../../world/wood";
import type { Free, Scene } from "../parts";
import type { Fell, Side } from "./rules";

/* A real board. Whoever is next always sits at the front: the whole board is turned round for that, as at a kitchen table.
   What has been pocketed is stacked next to its owner, and the dot, once somebody has it, sits on the edge in front of them. */
type V3 = [number, number, number];
type Man = Body & { side: Side; /** its place on the pile of its owner */ nest: number; fly: { t: number; T: number; a: V3; b: V3; high: number; then?: () => void } | null };
const LINE = SIZE - 8.8, REACH = SIZE - 10.2, FAR = SIZE + 8.4, EDGE = 3.2, PULL = 16, RUB = 58, START = .55, STEP = .052, AIMS = 15, GHOST = 11, NEXT = 4;
/** how fast, for so far pulled back (0..1) */
const speed = (k: number) => 34 + 200 * k ** 1.25;
export class Play implements Scene {
  private b: Thing; private lot: Lot; private hitter: Thing; private aims: Lot; private folk: Thing[]; private men: Man[]; private queen: Body; private hand: Body; private clock = { value: 0 }; private free: Free = [70, 230, 0, 0]; private v = view(); private ray = new Raycaster(); private wide = -1;
  /** how far the board is turned, and how far it should be */ private phi = 0; private goal = 0; private now: "rest" | "ready" | "run" = "rest"; private still = 0; private ran = 0; private fell: Fell = { men: [], queen: false, striker: false }; private pull: Vector2 | null = null; private kick = 0; private dir = new Vector2(0, -1); private from = new Vector2(); private u = 0; private where: "away" | "board" | "down" | "edge" = "away"; private laid = false; private late: [number, () => void][] = []; private bodies: Body[]; private lit = false;
  /** whose turn it is: that one cannot sit still */ awake: Side | null = null; heard: (name: string, k?: number, x?: number) => void = () => {}; /** everything lies still again */ done: (f: Fell) => void = () => {}; /** aiming, and how hard (0..1) */ aimed: (k: number) => void = () => {};
  constructor() {
    const t = table; this.b = board(t.shared); this.b.at.set(0, 0, 0); t.add(this.b);
    this.men = rack().map((q, i) => ({ x: q.x, z: q.z, vx: 0, vz: 0, r: DISC, m: 1, gone: 0, side: q.dark ? 1 : 0, nest: -1, fly: null, i }) as Man); this.queen = { x: 0, z: 0, vx: 0, vz: 0, r: 1.25, m: 1.05, gone: 0 }; this.hand = { x: 0, z: LINE, vx: 0, vz: 0, r: STRIKER, m: 1.9, gone: 0 }; this.bodies = [...this.men, this.queen, this.hand];
    this.lot = t.lot(disc(DISC), this.men.map((m, i) => ({ x: m.x, z: m.z, y: TOP, c: m.side ? [L.coffee, L.turmeric] : [L.cream, L.orange], at: START + i * STEP, from: [m.x * 3.4, m.z * 3.4 - 6], hop: 8, turn: i })), [DISC * .9, .5], { clock: this.clock });
    this.hitter = new Thing(disc(STRIKER), t.shared, [L.teal, L.turmeric], [STRIKER * .9, .5]); t.add(this.hitter); this.aims = t.lot(work((w) => w.turn([[0, 0], [.50, 0, .02], [.50, .10, .04], [0, .12]], 18)), Array.from({ length: AIMS + GHOST + NEXT }, () => ({ x: 0, z: 0, y: -4, s: .001, c: [L.indigo] })), [.01, .01]);
    this.folk = [new Thing(SHAPES.lady(1), t.shared, [L.plum, L.turmeric, L.black], FEET.lady as [number, number]), new Thing(SHAPES.man(1), t.shared, [L.leaf, L.cream, L.indigo], FEET.man as [number, number])]; this.folk.forEach((f, i) => { f.s = 1.35; f.at.set(i ? 6.4 : -6.4, 0, -FAR); f.turn.y = i ? -.16 : .16; t.add(f); });
    this.lot.show(true); this.aims.show(true); const { p } = home.value!; p.stop(); p.r = 1.25; p.eager = false; p.place(-SIZE - 26, 0, -FAR + 2);
  }
  lay(free: Free) { this.free = free; }
  private area: Free | null = null;
  /** from the board to the room, and back */
  private out = (x: number, z: number): [number, number] => { const c = Math.cos(this.phi), s = Math.sin(this.phi); return [c * x + s * z, c * z - s * x]; };
  private in = (x: number, z: number): [number, number] => { const c = Math.cos(this.phi), s = Math.sin(this.phi); return [c * x - s * z, s * x + c * z]; };
  private get turned() { return Math.round(this.goal / Math.PI) % 2 !== 0; }
  /** everything back into the ring. side: who begins */
  rack() { this.now = "rest"; this.pull = null; this.late = []; this.fell = { men: [], queen: false, striker: false }; const q = rack(); let moved = false; this.men.forEach((m, i) => { const was = this.at(m), here = Math.hypot(m.x - q[i].x, m.z - q[i].z) < .1 && !m.gone && m.nest < 0; if (here) return; moved = true; Object.assign(m, { x: q[i].x, z: q[i].z, vx: 0, vz: 0, gone: 1, nest: -1 }); this.fly(m, was, () => { m.gone = 0; }, 5 + (i % 4), .55 + (i % 5) * .05); }); if (moved) this.heard("cubes", .7); this.goal = Math.round(this.phi / (2 * Math.PI)) * 2 * Math.PI; this.toLine(); if (this.where !== "away") this.toMiddle(); return moved; }
  /** and now somebody may shoot */
  ready(side: Side, two: boolean) { const want = two && side === 1; if (this.turned !== want) { this.goal += Math.PI; this.heard("board", .8); } this.awake = two ? side : null; this.toLine(); this.now = "ready"; }
  rest() { this.now = "rest"; this.pull = null; this.awake = null; this.aimed(0); }
  /** pieces that have been pocketed go to the pile of their owner, and some of them come back */
  settle(back: Side[], queen: boolean, holder: Side | null, over: boolean) {
    for (const m of this.men) if (m.gone && m.nest < 0 && !m.fly) { const was = this.at(m); m.nest = this.men.filter((o) => o.side === m.side && o.nest >= 0).length; this.fly(m, [was[0], TOP - 2.6, was[2]], () => this.heard("clack", .35, was[0] / SIZE), 9, .74); }
    for (const s of back) { const pile = this.men.filter((m) => m.side === s && m.nest >= 0).sort((a, b) => b.nest - a.nest), m = pile[0]; if (!m) continue; const t = m.fly ? .8 : .05; this.wait(t, () => { const was = this.at(m), [x, z] = this.space(DISC); m.nest = -1; m.x = x; m.z = z; this.fly(m, was, () => { m.gone = 0; this.heard("clack", .5, x / SIZE); }, 8, .7); }); }
    if (queen) this.wait(.3, () => { const { p } = home.value!, q = this.queen, [x, z] = this.space(q.r); if (this.where === "down") p.place(p.foot.x, TOP - 3, p.foot.z); Object.assign(q, { x, z, vx: 0, vz: 0, gone: 0 }); this.where = "away"; const [a, b] = this.out(x, z); p.hop(a, TOP, b, 7, .8); this.wait(.95, () => { this.where = "board"; }); });
    else if (this.where === "down") this.wait(.25, () => this.toEdge(over && holder === null ? 0 : holder === null ? 0 : holder ? 6.4 : -6.4)); else if (this.where === "edge" && holder !== null) this.toEdge(holder ? 6.4 : -6.4);
  }
  private wait(t: number, f: () => void) { this.late.push([t, f]); }
  /** how long until everything has found its place (seconds) */
  get busy() { return this.late.length > 0 || this.men.some((m) => m.fly) || home.value!.p.busy || Math.abs(this.goal - this.phi) > .01 || this.clock.value < START + 18 * STEP + .2; }
  private toEdge(x: number) { const { p } = home.value!; if (this.where === "down") p.place(p.foot.x, TOP - 3, p.foot.z); else if (Math.abs(p.foot.x - x) < .1) return; this.where = "edge"; p.hop(x, EDGE, -SIZE - 1.25, 6, .85); }
  private toMiddle() { const { p } = home.value!, q = this.queen; if (this.where === "board" && Math.hypot(q.x, q.z) < .1) return; if (this.where === "down") p.place(p.foot.x, TOP - 3, p.foot.z); Object.assign(q, { x: 0, z: 0, vx: 0, vz: 0, gone: 0 }); this.where = "away"; p.hop(0, TOP, 0, 6, .8); this.wait(.95, () => { this.where = "board"; }); }
  private toLine() { Object.assign(this.hand, { vx: 0, vz: 0, gone: 0 }); this.place(0); }
  /** a place in the middle where nothing lies */
  private space(r: number): [number, number] { const all = this.bodies.filter((b) => !b.gone && b !== this.hand); for (let i = 0; i < 240; i++) { const a = i * 2.39996, d = Math.sqrt(i) * .95, x = Math.cos(a) * d, z = Math.sin(a) * d; if (all.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + .04)) return [x, z]; } return [0, 0]; }
  private fly(m: Man, a: V3, then: () => void, high: number, T: number) { m.fly = { t: 0, T, a, b: [0, 0, 0], high, then }; }
  /** where a piece is, or where it belongs */
  private at(m: Man): V3 { if (m.fly) { const f = m.fly, k = clamp(f.t / f.T), to = this.goalOf(m), e = ease(k); return [mix(f.a[0], to[0], e), mix(f.a[1], to[1], k) + 4 * f.high * k * (1 - k), mix(f.a[2], to[2], e)]; } if (m.nest >= 0) return this.goalOf(m); const [x, z] = this.out(m.x, m.z); return [x, TOP - Math.min(3.2, m.gone * 11), z]; }
  private goalOf(m: Man): V3 { if (m.nest >= 0) { const c = m.nest % 3, k = Math.floor(m.nest / 3), s = m.side ? 1 : -1; return [s * (13.4 + c * 3.3), k * .78, -FAR + (k % 2) * .12]; } const [x, z] = this.out(m.x, m.z); return [x, TOP, z]; }
  /** moves the striker along its line. u: -1 left, 1 right, seen from whoever is next */
  place(u: number): number {
    if (this.now === "run") return this.u; const s = this.turned ? -1 : 1, all = this.bodies.filter((b) => b !== this.hand && !b.gone), z = s * LINE, free = (q: number) => all.every((b) => Math.hypot(b.x - q * REACH * s, b.z - z) > b.r + STRIKER + .03); let q = clamp(u, -1, 1);
    if (!free(q)) for (let i = 1; i < 90; i++) { if (q + i * .025 <= 1 && free(q + i * .025)) { q += i * .025; break; } if (q - i * .025 >= -1 && free(q - i * .025)) { q -= i * .025; break; } } this.u = q; this.hand.x = q * REACH * s; this.hand.z = z; return q;
  }
  get can() { return this.now === "ready" && !this.busy; }
  private point(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), table.cam); const { origin: o, direction: d } = this.ray.ray, k = (TOP + .4 - o.y) / d.y; return this.in(o.x + d.x * k, o.z + d.z * k); }
  /** a finger on the screen (-1..1). It may begin anywhere: what counts is how far it is pulled back */
  down(x: number, y: number) { if (!this.can) return false; this.from.set(...this.point(x, y)); this.pull = new Vector2(); return true; }
  move(x: number, y: number) { if (!this.pull) return; const q = this.point(x, y); this.pull.set(q[0] - this.from.x, q[1] - this.from.y); const l = this.pull.length(); if (l > PULL) this.pull.multiplyScalar(PULL / l); this.say(); }
  /** the same without a finger: turn it a little, pull it a little further */
  nudge(turn: number, more: number) { if (!this.can && !this.pull) return; if (!this.pull) this.pull = new Vector2(0, (this.turned ? -1 : 1) * 7); const l = clamp(this.pull.length() + more * PULL, 1.5, PULL), a = Math.atan2(this.pull.y, this.pull.x) + turn; this.pull.set(Math.cos(a) * l, Math.sin(a) * l); this.say(); }
  private say() { const l = this.pull?.length() ?? 0; this.aimed(l < 1.3 ? 0 : l / PULL); }
  drop() { this.pull = null; this.aimed(0); }
  up(): boolean { const q = this.pull; this.pull = null; this.aimed(0); if (!q || !this.can && this.now !== "ready") return false; const l = q.length(); if (l < 1.3) return false; const v = speed(l / PULL); this.dir.set(-q.x / l, -q.y / l); this.hand.vx = this.dir.x * v; this.hand.vz = this.dir.y * v; this.kick = Math.min(1.8, l * .2); this.now = "run"; this.still = this.ran = 0; this.fell = { men: [], queen: false, striker: false }; this.heard("strike", clamp(v / 190)); return true; }
  /** the line of dots: where it will go, whom it will meet, and where that one goes */
  private aim() {
    const q = this.pull, l = q?.length() ?? 0, A = this.aims; if (l < 1.3 && !this.lit) return; this.lit = l >= 1.3; let n = 0; const on = new Set<number>(), put = (x: number, z: number, s: number) => { const [a, b] = this.out(x, z); on.add(n); A.set(n++, { x: a, z: b, y: TOP + .03, s }); };
    if (q && l >= 1.3) {
      const h = this.hand, dx = -q.x / l, dz = -q.y / l, reach = 5 + (l / PULL) * 46, e = SIZE - h.r; let t = Math.min(dx > 0 ? (e - h.x) / dx : dx < 0 ? (-e - h.x) / dx : 1e3, dz > 0 ? (e - h.z) / dz : dz < 0 ? (-e - h.z) / dz : 1e3), who: Body | null = null;
      for (const b of this.bodies) { if (b === h || b.gone) continue; const X = b.x - h.x, Z = b.z - h.z, p = X * dx + Z * dz, d2 = X * X + Z * Z - p * p, r = b.r + h.r; if (p <= 0 || d2 > r * r) continue; const k = p - Math.sqrt(r * r - d2); if (k < t) { t = k; who = b; } }
      const end = Math.min(t, reach), step = Math.max(2.1, end / AIMS); for (let d = h.r + 1.1; d < end - (t <= reach ? h.r + .5 : 0) && n < AIMS; d += step) put(h.x + dx * d, h.z + dz * d, 1); n = AIMS;
      if (t <= reach) { const x = h.x + dx * t, z = h.z + dz * t; for (let i = 0; i < GHOST; i++) { const a = (i / GHOST) * Math.PI * 2; put(x + Math.cos(a) * h.r, z + Math.sin(a) * h.r, .58); } if (who) { const X = who.x - x, Z = who.z - z, m = Math.hypot(X, Z), f = (X * dx + Z * dz) / m; for (let i = 0; i < NEXT; i++) put(who.x + (X / m) * (who.r + 1 + i * 1.7 * Math.max(.5, f)), who.z + (Z / m) * (who.r + 1 + i * 1.7 * Math.max(.5, f)), .82 - i * .12); } }
    }
    for (let i = 0; i < A.count; i++) if (!on.has(i)) A.set(i, { s: .001, y: -4 });
  }
  tick(t: number, dt: number, q: number): View {
    const { p } = home.value!, f = table.floor; if (!this.laid) { this.laid = true; for (let k = 1; k < 9; k++) f.sheet(k, null); this.heard("board", 1); f.sheet(0, { x: 0, z: 32, w: 84, round: true, color: paper(L.pink), up: .06, petals: [96, 2], dots: [192, .4, 2.6], ink: paper(L.cream) }); this.wait(START - .1, () => this.heard("cubes", 1)); this.wait(START + .3, () => { p.hop(-9, EDGE, -SIZE - 1.25, 7, .8); }); this.wait(START + 1.32, () => { p.hop(0, TOP, 0, 5, .72); this.wait(.85, () => { if (this.where === "away") this.where = "board"; }); }); }
    this.clock.value += dt; for (const w of [...this.late]) { w[0] -= dt; if (w[0] <= 0) { this.late.splice(this.late.indexOf(w), 1); w[1](); } }
    const d = this.goal - this.phi; if (Math.abs(d) > .0005) this.phi += d * (1 - Math.exp(-dt * 5.2)); else this.phi = this.goal; if (this.goal > Math.PI * 40) { this.goal -= Math.PI * 40; this.phi -= Math.PI * 40; }
    if (this.now === "run") {
      this.ran += dt; const was = { x: this.queen.x, z: this.queen.z }; slide(this.where === "board" ? this.bodies : this.bodies.filter((b) => b !== this.queen), dt, SIZE, (v, x) => this.heard("clack", clamp(v / 70, .05, 1), x / SIZE), (b) => { this.heard("pocket", 1, b.x / SIZE); if (b === this.queen) { this.fell.queen = true; this.where = "down"; const [x, z] = this.out(b.x, b.z), y0 = p.foot.clone(); p.act(.24, (k) => p.foot.set(mix(y0.x, x, Math.min(1, k * 2)), TOP - 3.2 * k * k, mix(y0.z, z, Math.min(1, k * 2)))); } else if (b === this.hand) this.fell.striker = true; else this.fell.men.push((b as Man).side); }, undefined, RUB);
      if (this.where === "board" && Math.hypot(this.queen.x - was.x, this.queen.z - was.z) > .9) p.press(.5); this.still = moving(this.bodies) ? 0 : this.still + dt; if (this.ran > 7) for (const b of this.bodies) { b.vx *= .9; b.vz *= .9; } if (this.still > .22) { this.now = "rest"; for (const b of this.bodies) b.vx = b.vz = 0; this.done(this.fell); }
    }
    for (const [i, m] of this.men.entries()) { if (m.gone && !m.fly && m.nest < 0) m.gone += dt; if (m.fly) { m.fly.t += dt; if (m.fly.t >= m.fly.T) { const g = m.fly.then; m.fly = null; g?.(); } } if (q > START + i * STEP + .75 || m.fly || m.nest >= 0) { const [x, y, z] = this.at(m); this.lot.set(i, { x, y, z, s: m.gone > .3 && !m.fly && m.nest < 0 ? .001 : 1, at: -9 }); } }
    if (this.hand.gone) this.hand.gone += dt; this.kick *= Math.exp(-dt * 34); const back = this.pull ? Math.min(1.8, this.pull.length() * .2) : this.kick, l = this.pull?.length() || 1, [ox, oz] = this.pull ? [this.pull.x / l, this.pull.y / l] : [-this.dir.x, -this.dir.y], [hx, hz] = this.out(this.hand.x + ox * back, this.hand.z + oz * back), e = clamp((q - 1.5) / .5); this.hitter.at.set(hx, TOP - Math.min(3.2, this.hand.gone * 11) + (1 - ease(e)) * 9, hz); this.hitter.s = this.hand.gone > .3 || e <= 0 ? .001 : 1; this.hitter.show(e > 0); this.hitter.put();
    if (this.where === "board" && !p.busy) { const [x, z] = this.out(this.queen.x, this.queen.z); p.foot.set(x, TOP, z); } const up = ease(clamp(q / .5)); this.b.s = Math.max(.001, up); this.b.turn.y = this.phi; this.b.put(); this.b.show(true);
    this.folk.forEach((g, i) => { const s = clamp((q - .9 - i * .15) / .45), c = ((t + i * .7) % 1.5) / .42; g.at.y = (1 - ease(s)) * 14 + (this.awake === i && c < 1 ? 4 * c * (1 - c) * 1.5 : 0); g.turn.z = Math.sin(t * 1.4 + i * 2) * .012; g.s = Math.max(.001, 1.35 * Math.min(1, s * 3)); g.show(s > 0); g.put(); });
    this.aim(); p.tick(dt); return this.eye(dt);
  }
  private eye(dt: number): View {
    const q = (this.area ??= [...this.free] as Free), e = 1 - Math.exp(-dt * 6); this.free.forEach((v, i) => { q[i] += (v - q[i]) * e; }); const a = stage.aspect, [t, b, l, r] = q, H = stage.cssH, W = stage.cssW, box = (W - l - r) / Math.max(60, H - t - b), want = clamp((box - .8) / .5); this.wide = this.wide < 0 ? want : this.wide + (want - this.wide) * (1 - Math.exp(-dt * 5)); const k = this.wide;
    frame(this.v, { mid: new Vector3(0, 0, mix(-3.4, -3.1, k)), w: 60.6, h: mix(66, 62, k), pitch: mix(1.14, 1.03, k), yaw: 0, fov: 26, top: t / H, bottom: b / H, left: l / W, right: r / W }, a); const v = this.v; v.sharp.set(0, TOP, 2); v.mid.set(0, 0, -2); v.reach = 46; v.tall = 12; v.open = .16; v.haze = 420; v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.roll = 0; tint(v, MOOD.day); return v;
  }
  /** for the keyboard: where the striker is on the screen */
  spot(): [number, number] { const q = this.hitter.at.clone().project(table.cam); return [(q.x * .5 + .5) * innerWidth, (.5 - q.y * .5) * innerHeight]; }
  end() { const t = table; for (const q of [this.b, this.hitter, ...this.folk]) { t.drop(q); q.free(); } const pic = (this.b.mesh.material as unknown as { uniforms?: { uPic?: { value?: { dispose?: () => void } } } }).uniforms?.uPic?.value; pic?.dispose?.(); for (const q of [this.lot, this.aims]) { t.drop(q); q.free(); } const { p } = home.value!; p.held = null; p.stop(); p.r = .98; }
}
