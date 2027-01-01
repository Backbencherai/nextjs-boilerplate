import { Raycaster, Vector2, Vector3 } from "three";
import { main } from "../../content";
import { bitmap } from "../../engine/assets";
import { crop } from "../../photos";
import { Cubes } from "../../world/cubes";
import { work } from "../../world/kit";
import { sawn, type Name } from "../../world/lettering";
import { Thing, drawn } from "../../world/things";
import { LAC as L } from "../../world/wood";
import { MOOD, tint } from "../mood";
import type { Opening } from "../opening";
import { Place, type Set_ } from "../place";
import { clamp, ease, easeOut, mix, ramp, smooth, type Script } from "../script";
import { frame, type View } from "../view";

/* The middle of the world was empty the whole time. */
const THICK = 1.9, WIDE = 25, HIGH = 10.6, NX = 10, NY = 14, CUBE = 1.86, WALL = -7.5, FRONT = 9.5;
export const LINES = { bindu: ["There is a dot in your name.", "Without it, it isn't your name."], i: ["There is a dot in your name.", "Without it, it isn't your name."], stop: ["After your name, a full stop sounds right.", "Nobody comes after you."] };
export class Middle extends Place {
  mood = MOOD.morning; private name!: Name; private k = 1; private letters: Thing[] = []; private ring!: Thing; private pin!: Thing; private cubes!: Cubes; /** when every letter lands; how far it has stood up */ private lands: number[] = []; private stood: number[] = []; private target = new Vector3(); private ask = false; private held = false; found = false; private ray = new Raycaster(); private turning = 0; private wall = -99; private hint = 0;
  constructor(s: Set_, i: number, private readonly open: Opening) { super(s, i); this.o.set(0, 0, 0); }
  protected async make() {
    const { t, fine } = this.s, add = (q: Thing) => { t.add(q); this.own(q); return q; }; this.name = sawn(this.s.names().sign, "800 SIZE Baloo", 7, THICK, Math.max(1, fine)); const n = this.name, tall = Math.max(n.h, n.dot[1] + n.dot[2]); this.k = Math.min(WIDE / n.w, HIGH / tall, 1.15); const C = [[L.indigo], [L.turmeric], [L.teal], [L.pink], [L.orange], [L.leaf], [L.plum], [L.sky]] as [number][];
    this.letters = n.letters.map((l, i) => add(new Thing(l.shape, t.shared, C[i % C.length], null))); this.stood = n.letters.map(() => 0); const r = n.dot[2]; this.ring = add(new Thing(work((w) => w.turn([[r * 1.10, 0, 0, 6], [r * 1.34, .02, .04], [r * 1.30, .2, .06], [r * 1.14, .2, .05], [r * 1.10, 0]], 40)), t.shared, [L.turmeric], null)); this.pin = add(new Thing(work((w) => w.stick([[n.dot[0], n.dot[1] - r - 1.6, 0], [n.dot[0], n.dot[1], 0]], .13, { n: 8, tone: 6 })), t.shared, [L.turmeric], null));
    this.cubes = new Cubes(t.shared, NX, NY, CUBE, (x, y, luck) => (y / NY) * 1.9 + Math.abs(x - (NX - 1) / 2) * .03 + luck * .35); this.cubes.at.set(0, (NY * CUBE) / 2, WALL); this.cubes.turn.x = -.02; this.cubes.put(); this.cubes.from.value.set(0, 0, WALL - 8, 46); this.cubes.bright.value.set(1, 1, 1.04, 0); add(this.cubes); await this.picture(main.end); this.lay();
  }
  private async picture(id: string) { const im = await bitmap(`/photos/${id}.webp`, false), W = 860, H = (W * NY) / NX; this.cubes.a.value = drawn(W, H, (g) => { const [x, y, w, h] = crop(id, NX / NY); g.imageSmoothingQuality = "high"; g.drawImage(im, x * im.width, y * im.height, w * im.width, h * im.height, 0, 0, W, H); }); im.close(); }
  papers() { this.open.stand(); }
  show(on: boolean) { super.show(on); this.open.show(on); }
  /** every letter: lying flat in the middle, or standing in front */
  private lay() {
    const { k } = this, n = this.name, T = this.clock.value, mid = n.h / 2; this.letters.forEach((q, i) => { const l = n.letters[i], t = T - this.lands[i], u = clamp(1 + t / .95), s = this.stood[i], e = ease(s), d = t > 0 ? Math.exp(-t * 9) * Math.sin(t * 26) * .05 : 0, hop = Math.sin(s * Math.PI) * 5; if (this.lands[i] === undefined || t < -.95) { q.at.set(0, -80, 0); q.put(); return; }
      const flat = new Vector3(l.x * k, (THICK * k) / 2, mid * k), up = new Vector3(l.x * k, 0, FRONT); q.at.lerpVectors(flat, up, e); q.at.y += hop; q.turn.x = mix(-Math.PI / 2, 0, e) + d; if (u < 1) { const f = 1 - u; q.at.x += f * (i % 2 ? 16 : -16); q.at.z -= f * 52; q.at.y += Math.abs(Math.sin(u * Math.PI * 2)) * (11 - 7 * u); q.turn.x -= f * 7; q.turn.y = f * (i % 2 ? 3 : -3); } else q.turn.y = 0; q.s = k; q.put(); });
    const all = this.stood.length ? Math.min(...this.stood) : 0; this.target.set(n.dot[0] * k, 0, mid * k - n.dot[1] * k); const pulse = this.ask ? 1 + .09 * Math.sin(T * 5.2) : 1; this.ring.at.copy(this.target); this.ring.s = all > 0 || !this.ring_ ? .001 : k * pulse * this.ring_; this.ring.glow.value.set(.9, .6, .2).multiplyScalar(this.ask ? .5 + .5 * Math.sin(T * 5.2) : 0); this.ring.put(); this.pin.at.set(0, 0, FRONT - .2); this.pin.s = all >= 1 ? k : .001; this.pin.put();
  }
  private ring_ = 0;
  tick(dt: number) {
    this.open.clock.value += dt; this.cubes.clock.value = this.clock.value - this.wall; this.lay(); const k = ease(ramp(this.turning, 0, 7)); if (this.turning > 0) this.turning += dt; this.open.world.spin.forEach((u, i) => u.value.makeRotationY((i % 2 ? 1 : -1) * Math.PI * (i < 2 ? .5 : .5) * k)); if (this.ask) this.hint += dt;
    if (this.held && this.s.p.held) { const d = Math.hypot(this.s.p.foot.x - this.target.x, this.s.p.foot.z - this.target.z); if (d < 1.9) { this.held = false; this.s.p.held = null; this.found = true; } }
  }
  private on(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), this.s.t.cam); const { origin: o, direction: d } = this.ray.ray, k = (this.s.p.r - o.y) / d.y; return new Vector3(o.x + d.x * k, 0, o.z + d.z * k); }
  down(x: number, y: number): "drag" | false { if (!this.ask || this.found) return false; const q = this.on(x, y); if (q.distanceTo(this.s.p.foot) > 6) return "drag"; this.held = true; this.s.p.stop(); this.s.p.eager = false; this.s.p.held = q; this.s.cue("pick"); return "drag"; }
  move(x: number, y: number) { if (this.held && this.s.p.held) { const q = this.on(x, y); q.x = clamp(q.x, -16, 16); q.z = clamp(q.z, -12, 17); this.s.p.held.copy(q); this.hint = Math.min(this.hint, 6); } }
  up() { this.held = false; this.s.p.held = null; }
  key() { if (!this.ask || this.found) return false; this.hint = 99; return true; }
  private above = (v: View) => { const t = this.time(); frame(v, { mid: new Vector3(0, 0, 0), w: 187, h: 187, pitch: Math.PI / 2 - .0006, top: this.tall ? .2 : .21, bottom: .03, fov: 30 }, this.s.aspect()); v.reach = 98; v.tall = 10; v.open = .04; v.ex = .215; v.haze = 900; v.roll = .05 * Math.sin(t * .2); tint(v, this.mood); v.fade.set(.975, .955, .91, 1 - ramp(this.clock.value, 0, .9)); };
  private time() { return this.clock.value; }
  private middle = (v: View) => { const k = this.tall; frame(v, { mid: new Vector3(0, 0, k ? 2.2 : 1.6), w: k ? 28.5 : 46, h: 25, pitch: 1.06, yaw: 0, top: k ? .30 : .25, bottom: k ? .14 : .07, fov: 28 }, this.s.aspect()); v.sharp.set(0, 1, 2); v.mid.set(0, 0, -4); v.reach = 44; v.tall = 10; v.open = .42; tint(v, this.mood); };
  private front = (v: View) => { const k = this.tall, h = NY * CUBE, y = Math.sin(this.clock.value * .22) * (k ? .05 : .10); frame(v, { mid: new Vector3(0, h * .5 - 1.0, 0), w: k ? 27.5 : 46, h: h * .88 + 9.2, pitch: .42, yaw: y, top: k ? .25 : .205, bottom: k ? .12 : .105, fov: 29 }, this.s.aspect()); v.sharp.set(0, 13, WALL + 2); v.mid.set(0, 0, -6); v.reach = 50; v.tall = 32; v.open = .20; v.haze = 300; tint(v, this.mood); };
  *play(): Script {
    const { p, crew, say, cue } = this.s, n = this.name, { k } = this; this.found = this.ask = this.held = false; this.turning = 0; this.wall = 1e3; this.hint = 0; this.ring_ = 0; this.lands = []; this.stood = this.letters.map(() => 0); this.open.stand(); this.clock.value = 0; crew.go(this.above, 0); p.place(0, 0, 60); p.r = 1.1; cue("night", 0); cue("morning"); yield 1.1; say({ line: "The middle had been empty the whole time." }); yield 3.4;
    say(null); crew.go(this.middle, 2.6, smooth); this.letters.forEach((_, i) => (this.lands[i] = this.clock.value + 1.9 + i * .42)); p.place(0, 0, 40); p.roll(0, 15.2, 2.7, easeOut); for (let i = 0; i < this.letters.length; i++) { yield () => this.clock.value >= this.lands[i]; cue("letter", i / this.letters.length); } yield .35; cue("socket"); let t = 0; yield () => { t += this.step; const q = clamp(t / .4); this.ring_ = q >= 1 ? 1 : Math.max(.001, 1 + 2.1 * (q - 1) ** 3 + 1.1 * (q - 1) ** 2); return q >= 1; };
    // she puts it where it belongs
    say({ line: "Put it where it belongs.", under: "Drag the dot with your finger." }); this.ask = true; p.eager = true; yield () => this.found || (this.hint > 11 && !this.held); const slow = !this.found; this.found = true; this.ask = false; p.eager = false; p.held = null; const r0 = p.r; if (slow) yield p.hop(this.target.x, 0, this.target.z, 5, .9); else { const a = p.foot.clone(); yield p.act(.16, (q) => { p.foot.lerpVectors(a, this.target, easeOut(q)); }); p.press(.8); } p.r = n.dot[2] * k; void r0;
    say(null); cue("found"); this.ring_ = 1; const b = this.open.bob; b.value[1] = 6.2; b.value[2] = this.target.x; b.value[3] = this.target.z; t = 0; this.turning = .001; crew.go(this.above, 3.0, smooth); yield () => { t += this.step; b.value[0] = 1.7 * ramp(t, 0, .25) * (1 - ramp(t, 3.4, 5.0)); return t > 2.5; }; const [l0, l1] = LINES[n.kind]; say({ line: l0 }); yield () => { t += this.step; b.value[0] = 1.7 * (1 - ramp(t, 3.4, 5.0)); return t > 5.9; };
    say({ line: l1 }); yield 1.5; crew.go(this.front, 2.8, smooth); yield .9; for (let i = 0; i < this.letters.length; i++) { t = 0; cue("stand", i / this.letters.length); const last = i === this.letters.length - 1; yield () => { t += this.step; this.stood[i] = clamp(t / .5); return t > (last ? .5 : .28); }; this.stood[i] = Math.max(this.stood[i], clamp(t / .5)); } yield () => { t += this.step; this.stood = this.stood.map((s) => Math.min(1, s + this.step / .5)); return this.stood.every((s) => s >= 1); };
    p.stiff = true; yield p.hop(n.dot[0] * k, n.dot[1] * k - p.r, FRONT, 3, .55); cue("click"); p.stiff = false; yield .5; say({ line: "I looked everywhere." }); this.wall = this.clock.value + .9; cue("wall"); yield 3.6; say({ line: main.last }); cue("end"); yield 3.0;
  }
}
