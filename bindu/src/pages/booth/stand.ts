import { Vector3, type Texture } from "three";
import { home, stage, table } from "../../app/director";
import { MOOD, tint } from "../../story/mood";
import { clamp } from "../../story/script";
import { frame, view, type View } from "../../story/view";
import { Cubes } from "../../world/cubes";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing } from "../../world/things";
import { FEET, SHAPES } from "../../world/toys";
import { LAC as L } from "../../world/wood";
import type { Free, Scene } from "../parts";

/* The camera: a wall of wooden cubes that shows what stands in front of it. Below it, in its own small dish, lies the dot.
   It is the button, and it counts as well: three hops, and then it is done. */
type Kind = "tall" | "wide";
const GRID: Record<Kind, [number, number]> = { tall: [12, 16], wide: [16, 12] }, S = 1.5, BASE = 1.1, AWAY = -1.35, DISH = .36, FRONT = 9.5;
export class Stand implements Scene {
  private sets = {} as Record<Kind, Cubes>; private base = {} as Record<Kind, Thing>; private clock: Record<Kind, number> = { tall: AWAY, wide: AWAY }; private dish: Thing; private folk; private near = 0; private there = 0; private free: Free = [70, 230, 0, 0]; private v = view(); private look: { w: number; h: number } | null = null; private laid = false; private roll = { on: false, t: 0 }; private began = false;
  /** do the cubes stand there, or is there something else to see */ on = true; kind: Kind; /** called with every picture, before it is drawn */ each: (t: number, dt: number) => void = () => {}; /** they turn over or come flying */ heard: (what: "turn" | "fly") => void = () => {};
  constructor(wide: boolean) {
    const t = table; this.kind = wide ? "wide" : "tall"; for (const k of Object.keys(GRID) as Kind[]) {
      const [nx, ny] = GRID[k], c = new Cubes(t.shared, nx, ny, S, (_x, y, luck) => (y / ny) * .7 + luck * .35), w = nx * S + .9; c.bright.value.set(1, 1, 1.13, 0); c.grid.value.w = -1; c.at.set(0, BASE + (ny * S) / 2, 0); c.from.value.set(0, 34, -46, 26); c.put(); t.add(c); this.sets[k] = c;
      const b = new Thing(work((q) => { q.box(w, BASE - .2, 3.1, .1, 0); q.move({ y: BASE - .2 }, (e) => e.box(w - .5, .2, 2.6, .05, 1)); }), t.shared, [L.indigo, L.cream], [1, 1]); t.add(b); this.base[k] = b;
    }
    this.dish = new Thing(work((w) => w.turn([[0, 0], [1.75, 0, .08, 1], [2.15, .70, .13, 0], [1.72, .80, .12], [1.28, .44, .22, 2], [0, DISH]], 44)), t.shared, [L.teal, L.indigo, L.cream], [1.9, .7]); this.dish.at.set(0, 0, FRONT); t.add(this.dish);
    const lady = new Thing(SHAPES.lady(1), t.shared, [L.plum, L.turmeric, L.black], FEET.lady as [number, number]), man = new Thing(SHAPES.man(1), t.shared, [L.orange, L.cream, L.indigo], FEET.man as [number, number]); this.folk = [lady, man]; for (const f of this.folk) t.add(f);
    const { p } = home.value!; p.stop(); p.r = 1.1; p.eager = false; p.place(0, DISH, FRONT);
  }
  lay(free: Free) { this.free = free; this.look = null; }
  private box() { const [t, b, l, r] = this.free; return (innerWidth - l - r) / Math.max(60, innerHeight - t - b); }
  turnTo(wide: boolean) { this.kind = wide ? "wide" : "tall"; }
  /** the cubes turn over, and this is on their other side */
  show(t: Texture | null, now = false) { if (!t) return; this.began = true; for (const k of Object.keys(GRID) as Kind[]) { const c = this.sets[k]; if (c.a.value === t && !this.roll.on) continue; if (now || !c.a.value || k !== this.kind || this.clock[k] < 0) { c.a.value = t; c.b.value = null; c.roll.value.x = 0; continue; } if (this.roll.on && c.b.value) c.a.value = c.b.value; c.b.value = t; this.roll.on = true; this.roll.t = 0; c.roll.value.set(.001, -1, 0, 1.5); this.heard("turn"); } }
  /** these belong to nobody any more */
  forget(t: Texture | null) { if (!t) return; for (const c of Object.values(this.sets)) { if (c.b.value === t) { c.b.value = null; c.roll.value.x = 0; this.roll.on = false; } if (c.a.value === t) c.a.value = null; } }
  /** one of the three hops. k: 0, 1, 2 */
  hop(k: number) { const { p } = home.value!; p.hop(0, DISH, FRONT, 1.5 + k * 1.15, .46 + k * .07); }
  /** where the dot is on the screen: x, y, and how large (px) */
  spot(): [number, number, number] { const d = table.dot.at, c = table.cam, a = d.clone().project(c), b = d.clone().add(new Vector3(0, 1.1, 0)).project(c); return [(a.x * .5 + .5) * innerWidth, (.5 - a.y * .5) * innerHeight, Math.max(30, Math.abs(b.y - a.y) * .5 * innerHeight)]; }
  tick(t: number, dt: number): View {
    const { p } = home.value!; if (!this.laid) { this.laid = true; const f = table.floor; for (let k = 1; k < 9; k++) f.sheet(k, null); const wide = stage.aspect > 1; f.sheet(0, { x: 0, z: 2, w: wide ? 26 : 37, round: true, color: paper(L.turmeric), up: .06, petals: [wide ? 36 : 50, 1.5], dots: [wide ? 72 : 100, .3, 2], ink: paper(L.cream) }); this.heard("fly"); }
    this.each(t, dt); const r = this.roll, now = this.sets[this.kind]; if (r.on) { r.t += dt / 1.05; for (const c of Object.values(this.sets)) if (c.b.value) { c.roll.value.x = clamp(r.t); if (r.t >= 1) { c.a.value = c.b.value; c.b.value = null; c.roll.value.x = 0; } } if (r.t >= 1) r.on = false; }
    for (const k of Object.keys(GRID) as Kind[]) { const c = this.sets[k], here = this.on && this.began && k === this.kind, last = c.grid.value.z; this.clock[k] = here ? Math.min(last + .05, Math.max(-1.1, this.clock[k]) + dt * 1.15) : Math.max(AWAY, this.clock[k] - dt * 2.5); c.clock.value = this.clock[k] >= last + .05 ? last + 1 : this.clock[k]; c.show(this.clock[k] > AWAY); const b = this.base[k], u = clamp((this.clock[k] + 1.3) / .5); b.show(u > .01); b.s = Math.max(.001, u); b.put(); } void now;
    this.there += ((this.on ? 1 : 0) - this.there) * (1 - Math.exp(-dt * 8)); this.dish.s = Math.max(.001, this.there); this.dish.show(this.there > .02); this.dish.put(); const gone = !this.on; if (gone && p.foot.x < 1 && !p.busy) p.roll(46, FRONT, 1.1); if (!gone && p.foot.x > 1 && !p.busy) { p.place(-34, .0, FRONT); p.roll(0, FRONT, .8, undefined, DISH); }
    const room = this.box() > (this.kind === "wide" ? 1.75 : 1.05) && this.on; this.near += ((room ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 7)); this.folk.forEach((f, i) => { const e = this.near; f.at.set((i ? 1 : -1) * (GRID[this.kind][0] * S * .5 + 4.2 + (1 - e) * 5), 0, 3.5); f.turn.y = i ? -.5 : .5; f.turn.z = Math.sin(t * 1.3 + i) * .012; f.s = Math.max(.001, e * 1.25); f.show(e > .02); f.put(); }); p.tick(dt); return this.eye(dt);
  }
  private eye(dt: number): View {
    const a = stage.aspect, H = stage.cssH, [nx, ny] = GRID[this.kind], open = this.box() > 1.05, [t, b, l, r] = this.free, w = nx * S + .9 + (this.near > .1 ? 13 : .6), h = ny * S + BASE + 1.4, k = 1 - Math.exp(-dt * 3.4), q = (this.look ??= { w, h }); q.w += (w - q.w) * k; q.h += (h - q.h) * k;
    frame(this.v, { mid: new Vector3(0, q.h / 2 - (open ? 2.4 : 2.1), 1.6), w: q.w, h: q.h + (open ? 4.8 : 3.4), pitch: .155, yaw: 0, fov: 26, top: t / H, bottom: b / H, left: l / stage.cssW, right: r / stage.cssW }, a); const v = this.v; v.sharp.set(0, 8, .8); v.mid.set(0, 0, 0); v.reach = 34; v.tall = 32; v.open = .26; v.haze = 260; v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.roll = 0; tint(v, MOOD.day); return v;
  }
  end() { const t = table; for (const c of Object.values(this.sets)) { c.a.value = c.b.value = null; t.drop(c); c.free(); } for (const q of [this.dish, ...this.folk, ...Object.values(this.base)]) { t.drop(q); q.free(); } const { p } = home.value!; p.held = null; p.stop(); p.r = .98; }
}
