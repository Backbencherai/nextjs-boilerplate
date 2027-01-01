import { Raycaster, Vector2, Vector3, type Texture } from "three";
import { home, stage, table } from "../../app/director";
import { bitmap } from "../../engine/assets";
import { crop, ratio } from "../../photos";
import { MOOD, tint } from "../../story/mood";
import { clamp, mix } from "../../story/script";
import { frame, view, type View } from "../../story/view";
import { Cubes } from "../../world/cubes";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing, drawn } from "../../world/things";
import { LAC as L } from "../../world/wood";
import { FEET, SHAPES } from "../../world/toys";
import type { Free, Scene } from "../parts";

/* All our photos, one after another, on the sides of the same wooden cubes. Stroke over them, and they turn over below the finger.
   The dot runs along a rail in front of them and shows how far we have come: push it, and the cubes hurry after it. */
type Kind = "tall" | "long" | "slim";
const GRID: Record<Kind, [number, number]> = { tall: [12, 17], long: [15, 9], slim: [9, 16] }, W = 18, RAIL = 10, LOW = .62, R = .86, HALF = 8.2, BASE = 1.1;
const kindOf = (id: string): Kind => { const r = ratio(id); return r > 1.1 ? "long" : r < .63 ? "slim" : "tall"; };
const AWAY = -1.35;

export class Wall implements Scene {
  private sets = {} as Record<Kind, Cubes>; /** where every set is on its way: which way, and how far */ private way: Record<Kind, number> = { tall: 0, long: 0, slim: 0 }; private clock: Record<Kind, number> = { tall: AWAY, long: AWAY, slim: AWAY };
  private pics = new Map<number, Texture | null>(); private here = true; private rail: Thing; /** what the cubes stand on */ private base: Partial<Record<Kind, Thing & { wide?: number }>> = {}; private folk; private near = 0; private free: Free = [70, 170, 0, 0]; private v = view(); private look: { w: number; h: number } | null = null;
  now: number; goal: number; private kind: Kind; /** the cubes that are turning over: how far, which way, whether they will go on or back, and which photo comes */ private roll = { on: false, by: 0, dir: 1, to: 1, next: 0 }; private began = false; private laid = false; private ray = new Raycaster(); /** something has changed: which photo, and a sound to go with it */ on: (i: number, what: "turn" | "fly" | "drag") => void = () => {};
  constructor(readonly ids: string[], first: number) {
    const t = table; for (const k of Object.keys(GRID) as Kind[]) { const [nx, ny] = GRID[k], c = new Cubes(t.shared, nx, ny, 1, (_x, y, luck) => (y / ny) * .75 + luck * .35); c.bright.value.set(1, 1, 1.13, 0);  c.grid.value.w = -1; t.add(c); this.sets[k] = c; }
    this.rail = new Thing(work((w) => { w.box(HALF * 2 + 3, LOW - .12, 2.2, .12, 3); for (const s of [-1, 1]) { w.move({ z: s * .88 }, (q) => q.box(HALF * 2 + 3, LOW + .22, .34, .1, 0)); w.move({ x: s * (HALF + 1.55) }, (q) => q.turn([[0, 0], [1.25, 0, .08, 1], [1.25, .72, .12], [.8, .95, .1, 2], [0, 1.05]], 26)); } }), t.shared, [L.turmeric, L.indigo, L.cream], null); this.rail.at.set(0, 0, RAIL); this.rail.put(); t.add(this.rail); this.rail.show(true);
    const lady = new Thing(SHAPES.lady(1), t.shared, [L.pink, L.indigo, L.black], FEET.lady as [number, number]), man = new Thing(SHAPES.man(1), t.shared, [L.teal, L.cream, L.turmeric], FEET.man as [number, number]); this.folk = [lady, man]; for (const f of this.folk) { f.s = 1.25; t.add(f); }
    this.now = this.goal = first; this.kind = kindOf(ids[first]); this.size(); const { p } = home.value!; p.stop(); p.r = R; p.eager = false; p.place(this.x(first), LOW, RAIL); this.want(first); this.want(first + 1); this.want(first - 1);
  }
  private x(i: number) { return this.ids.length < 2 ? 0 : mix(-HALF, HALF, i / (this.ids.length - 1)); }
  /** how large the cubes are, so that every photo fills the room there is */
  private size() {
    const a = this.box(), open = a > 1.05, s: Record<Kind, number> = { tall: W / 12, long: open ? 2.3 : W / 15, slim: 1.66 }; for (const k of Object.keys(GRID) as Kind[]) {
      const c = this.sets[k], w = GRID[k][0] * s[k] + .9; c.cube.value = s[k]; c.at.set(0, BASE + (GRID[k][1] * s[k]) / 2, 0); c.from.value.set(open ? -34 : 0, open ? 14 : 34, -46, 26); c.put();
      if (this.base[k]?.wide !== w) { const old = this.base[k]; if (old) { table.drop(old); old.free(); } const b = Object.assign(new Thing(work((q) => { q.box(w, BASE - .2, 3.1, .1, 0); q.move({ y: BASE - .2 }, (e) => e.box(w - .5, .2, 2.6, .05, 1)); }), table.shared, [L.teal, L.cream], [1, 1]), { wide: w }); table.add(b); this.base[k] = b; }
    }
  }
  private box() { const [t, b, l, r] = this.free; return (innerWidth - l - r) / Math.max(60, innerHeight - t - b); }
  lay(free: Free) { this.free = free; this.size(); this.look = null; }
  /** the photo itself, and the ones next to it already */
  private want(i: number) {
    if (i < 0 || i >= this.ids.length || this.pics.has(i)) return; this.pics.set(i, null); const id = this.ids[i], [nx, ny] = GRID[kindOf(id)];
    void bitmap(`/photos/${id}.webp`, false).then((im) => { const long = nx > ny, w = Math.min(im.width, long ? 1200 : 900), h = Math.round((w * ny) / nx), t = drawn(w, h, (g) => { const [x, y, a, b] = crop(id, nx / ny); g.imageSmoothingQuality = "high"; g.drawImage(im, x * im.width, y * im.height, a * im.width, b * im.height, 0, 0, w, h); }); im.close(); if (!this.here) { t.dispose(); return; } stage.gl.initTexture(t); this.pics.set(i, t); }).catch(() => this.pics.delete(i));
  }
  private tidy() { for (const [i, t] of this.pics) if (t && Math.abs(i - this.now) > 2 && Math.abs(i - this.goal) > 1 && !Object.values(this.sets).some((c) => c.a.value === t || c.b.value === t)) { t.dispose(); this.pics.delete(i); } }
  to(i: number) { const k = clamp(i, 0, this.ids.length - 1); if (k === this.goal) return; this.goal = k; this.want(k); if (!this.pushed) home.value!.p.roll(this.x(k), RAIL, .34 + Math.min(.5, Math.abs(k - this.now) * .04)); }
  /** the finger strokes over the photo. by: how far, from -1 to 1 */
  stroke(by: number) {
    const r = this.roll, c = this.sets[this.kind]; if (r.on) return; const i = this.now - Math.sign(by), t = this.pics.get(i);
    if (!by || !t || kindOf(this.ids[i]) !== this.kind || this.moving) { r.by = 0; c.roll.value.x = 0; return; } c.b.value = t; r.dir = Math.sign(by); r.next = i; r.by = clamp(Math.abs(by)); c.roll.value.set(r.by, r.dir, 0, 1.5);
  }
  /** and lets go. fast: in widths of the screen a second */
  drop(by: number, fast: number) {
    const r = this.roll, d = Math.sign(Math.abs(fast) > .7 ? fast : by), on = Math.abs(fast) > .7 || Math.abs(by) > .32; if (!r.by || r.on) { if (on) this.to(this.goal - d); return; }
    r.on = true; r.to = on && d === r.dir ? 1 : 0; if (r.to) { this.goal = r.next; home.value!.p.roll(this.x(r.next), RAIL, .4); this.on(r.next, "turn"); }
  }
  /** a whole set of cubes is in the air */
  private get moving() { return Object.values(this.way).some((w) => w !== 0); }
  /** the finger is on the rail: where along it, or null */
  onRail(x: number, y: number, wide = false): number | null { this.ray.setFromCamera(new Vector2(x, y), table.cam); const { origin: o, direction: d } = this.ray.ray, k = (RAIL - o.z) / d.z, X = o.x + d.x * k, Y = o.y + d.y * k; return wide || (Math.abs(X) < HALF + 2.4 && Y > -1.8 && Y < 3.9) ? clamp(X, -HALF, HALF) : null; }
  private pushed = false;
  push(x: number | null) { const { p } = home.value!; if (x === null) { if (!this.pushed) return; this.pushed = false; p.held = null; p.roll(this.x(this.goal), RAIL, .22); return; } this.pushed = true; p.stop(); p.held = new Vector3(x, LOW, RAIL); const i = Math.round(((x + HALF) / (HALF * 2)) * (this.ids.length - 1)); if (i !== this.goal) { this.goal = i; this.want(i); this.on(i, "drag"); } }
  tick(t: number, dt: number, q: number): View {
    const { p } = home.value!; if (!this.laid) { this.laid = true; const f = table.floor; for (let k = 1; k < 9; k++) f.sheet(k, null); f.sheet(0, { x: 0, z: 2, w: 25, round: true, color: paper(L.mint), up: .06, petals: [34, 1.6], dots: [68, .3, 2], ink: paper(L.leaf) }); } if (!this.began && (this.pics.get(this.now) || q > 4)) { this.began = true; this.sets[this.kind].a.value = this.pics.get(this.now) ?? null; this.way[this.kind] = 1; this.clock[this.kind] = q < .1 ? -1.1 : -.9; this.on(this.now, "fly"); }
    for (const d of [0, 1, -1]) this.want(this.goal + d); const c = this.sets[this.kind], r = this.roll;
    if (r.on) { r.by += r.to ? (dt / 1.05) * (this.goal !== r.next ? 2.6 : 1) : -dt / .5; if (r.by >= 1 || r.by <= 0) { if (r.to) { c.a.value = c.b.value; this.now = r.next; } c.b.value = null; r.on = false; r.by = 0; this.tidy(); } c.roll.value.x = clamp(r.by); }
    // the next one, as soon as it is there
    const pic = this.pics.get(this.goal); if (this.began && !r.on && !r.by && this.goal !== this.now && !this.moving && pic) {
      const k = kindOf(this.ids[this.goal]); if (k === this.kind) { Object.assign(r, { on: true, to: 1, by: .001, dir: this.goal > this.now ? -1 : 1, next: this.goal }); c.b.value = pic; c.roll.value.set(.001, r.dir, 0, 1.5); this.on(this.goal, "turn"); }
      else { this.way[this.kind] = -1; this.kind = k; const n = this.sets[k]; n.a.value = pic; n.roll.value.x = 0; this.way[k] = 1; this.clock[k] = -1.55; this.now = this.goal; this.on(this.goal, "fly"); } }
    for (const k of Object.keys(GRID) as Kind[]) { const s = this.sets[k], last = s.grid.value.z; if (this.way[k] > 0) { this.clock[k] = Math.min(last + .05, this.clock[k] + dt * (this.goal !== this.now ? 2 : 1.15)); if (this.clock[k] >= last + .05) this.way[k] = 0; } else if (this.way[k] < 0) { this.clock[k] = Math.max(AWAY, this.clock[k] - dt * 2.3); if (this.clock[k] <= AWAY) { this.way[k] = 0; s.a.value = null; } } s.clock.value = this.clock[k] > last ? last + 1 : this.clock[k]; s.show(this.clock[k] > AWAY); }
    // the base comes along with its cubes, and two who like to look at us stand next to it when there is room
    for (const k of Object.keys(GRID) as Kind[]) { const b = this.base[k]!, u = clamp((this.clock[k] + 1.3) / .5); b.show(u > .01); b.s = Math.max(.001, k === this.kind ? u : u * u); b.put(); } const open = this.box() > 1.05 && this.kind !== "long"; this.near += ((open ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 7));
    this.folk.forEach((f, i) => { const e = this.near; f.at.set((i ? 1 : -1) * (GRID[this.kind === "long" ? "tall" : this.kind][0] * .75 + 4.4 + (1 - e) * 5), 0, 3.5); f.turn.y = i ? -.5 : .5; f.turn.z = Math.sin(t * 1.3 + i) * .012; f.s = Math.max(.001, e * 1.25); f.show(e > .02); f.put(); }); p.tick(dt); return this.eye(dt);
  }
  private eye(dt: number): View {
    const a = stage.aspect, H = stage.cssH, wide = this.box() > 1.05, [t, b, l, r] = this.free, c = this.sets[this.kind], s = c.cube.value, w = Math.max(GRID[this.kind][0] * s + .9, HALF * 2 + 4.4) + (wide ? (this.kind === "long" ? 2.2 : 14) : .3), h = GRID[this.kind][1] * s + BASE + 2.0, L_ = (this.look ??= { w, h }); const k = 1 - Math.exp(-dt * 3.4); L_.w += (w - L_.w) * k; L_.h += (h - L_.h) * k;
    frame(this.v, { mid: new Vector3(0, L_.h / 2 - (wide ? 2.5 : 1.6), 1.6), w: L_.w, h: L_.h + (wide ? 5.2 : .8), pitch: .155, yaw: 0, fov: 26, top: t / H, bottom: b / H, left: l / stage.cssW, right: r / stage.cssW }, a); const v = this.v; v.sharp.set(0, 8, .8); v.mid.set(0, 0, 0); v.reach = 34; v.tall = 32; v.open = .30; v.haze = 260; v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.roll = 0; tint(v, MOOD.day); return v;
  }
  end() { this.here = false; const t = table; for (const c of Object.values(this.sets)) { t.drop(c); c.free(); } for (const q of [this.rail, ...this.folk, ...Object.values(this.base)]) { t.drop(q); q.free(); } for (const p of this.pics.values()) p?.dispose(); this.pics.clear(); const { p } = home.value!; p.held = null; p.stop(); p.r = .98; }
}
