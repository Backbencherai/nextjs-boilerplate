import { Raycaster, Vector2, Vector3 } from "three";
import { main } from "../../content";
import { work } from "../../world/kit";
import { type Block } from "../../world/things";
import { LAC as L, type Lot, type Piece } from "../../world/wood";
import { MOOD, mix2, tint } from "../mood";
import { Place, block } from "../place";
import { clamp, ease, mix, ramp, type Script } from "../script";
import { frame, type View } from "../view";

/* Nobody is here any more. Only the rain, and somebody who was there the whole time. */
const N = 150, SPAN = 46, SKY = 30;
export class Rain extends Place {
  mood = mix2(MOOD.rain, MOOD.rain, 0); private drops!: Lot; private where: { x: number; z: number; f: number; v: number }[] = []; private fall = 1; private time = 0; private pic!: Block; private warm = 0; private held = false; private asked = false; private shown = 0; private lights = [{ at: new Vector3(), c: new Vector3(), soft: 16 }]; private ray = new Raycaster(); private up_ = 0;
  protected async make() {
    const { t, fine } = this.s, drop = work((w) => w.turn([[0, 0], [.17, .03, .05, 0], [.27, .17, .1], [.27, .34, .1], [.13, .72, .2], [0, 1.02]], 12), fine), l: Piece[] = []; for (let i = 0; i < N; i++) { const r = Math.sqrt((i + .5) / N) * SPAN * .62 + 1.6, a = i * 2.39996; this.where.push({ x: Math.sin(a) * r, z: Math.cos(a) * r - 4, f: (i * .618034) % 1, v: 1 + ((i * 7) % 11) / 30 }); l.push({ x: 0, z: 0, y: -50, s: .7 + ((i * 13) % 7) / 12, c: [[L.sky], [L.indigo], [L.teal], [L.cream], [L.sky]][i % 5] as [number] }); }
    this.drops = t.lot(drop, l, [.2, .6]); this.own(this.drops); this.pic = await block(this.s, main.rain, 74, { note: "You, the whole time." }); this.own(this.pic); this.put(0);
  }
  papers() {}
  private put(dt: number) {
    const o = this.o, p = this.s.p; this.time += dt * this.fall; this.where.forEach((d, i) => { let u = (this.time * .62 * d.v + d.f) % 1; if (u < 0) u += 1; const fall = .86, y = u < fall ? SKY * (1 - u / fall) : Math.max(0, 4 * ((u - fall) / (1 - fall)) * (1 - (u - fall) / (1 - fall))) * 1.5; const away = this.shown > 0 && d.x > -11 && d.x < 4.5 && d.z > -6.5 && d.z < 16; this.drops.set(i, { x: o.x + d.x + (u > fall ? (d.x > 0 ? .5 : -.5) * ((u - fall) / (1 - fall)) : 0), z: o.z + d.z, y: away ? -60 : y + this.up_ * SKY, s: (.7 + ((i * 13) % 7) / 12) * (u > fall ? 1 - ((u - fall) / (1 - fall)) * .96 : 1) }); });
    this.warm += ((this.held ? 1 : this.warm > .97 ? 1 : 0) - this.warm) * Math.min(1, dt * (this.held ? 1.1 : .9)); const w = ease(clamp(this.warm)), t = this.s.t; p.dot.u.uWarm.value.set(2.1, .30, .13).multiplyScalar(w); this.lights[0].at.copy(p.at); this.lights[0].c.set(1, .46, .22).multiplyScalar(620 * w); mix2(MOOD.rain, MOOD.dusk, w * .55, this.mood); mix2(this.mood, MOOD.morning, ease(this.up_), this.mood); if (t.lamps !== this.lights && this.here) t.lamps = this.lights;
    const s = clamp(this.shown), k = s >= 1 ? 1 : 1 + 2.1 * (s - 1) ** 3 + 1.1 * (s - 1) ** 2; this.pic.at.copy(this.at(this.tall ? -2.6 : -4.4, s <= 0 ? -60 : 0, -5.2)); this.pic.s = Math.max(.001, k); this.pic.turn.y = .10; this.pic.size.value.z = mix(.35, .92, w); this.pic.put();
  }
  private here = false;
  show(on: boolean) { super.show(on); this.here = on; if (!on && this.s.t.lamps === this.lights) this.s.t.lamps = []; }
  tick(dt: number) { this.put(dt); }
  private onDot(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), this.s.t.cam); return this.ray.ray.distanceToPoint(this.s.p.at) < 5.5; }
  down(x: number, y: number): "drag" | false { if (!this.asked) return false; if (!this.onDot(x, y)) return "drag"; this.held = true; this.s.cue("hold"); this.s.p.press(.35); return "drag"; }
  up() { if (this.warm < .97) this.held = false; }
  key() { if (!this.asked || this.held) return false; this.held = true; this.s.cue("hold"); return true; }
  private alone = (v: View) => { const k = this.tall, p = this.s.p.foot; frame(v, { mid: new Vector3(p.x, 3.6, p.z - 1), w: k ? 13 : 30, h: 15, pitch: .20, yaw: -.12, top: k ? .30 : .27, bottom: k ? .20 : .14, fov: 30 }, this.s.aspect()); v.sharp.copy(this.s.p.at); v.mid.copy(this.o); v.reach = 34; v.tall = 22; v.open = .8; v.glow = .10; v.ex = .225; v.corners = .22; tint(v, this.mood); };
  private both = (v: View) => { const k = this.tall; frame(v, { mid: this.at(k ? -.2 : 0, 6.0, -3), w: k ? 14.5 : 34, h: 14.5, pitch: .17, yaw: -.06, top: k ? .30 : .27, bottom: k ? .17 : .10, fov: 30 }, this.s.aspect()); v.sharp.copy(this.at(0, 4, -3)); v.mid.copy(this.o); v.reach = 34; v.tall = 22; v.open = .6; v.glow = .10; v.ex = .225; v.corners = .2; tint(v, this.mood); };
  *play(): Script {
    const { p, crew, say, cue } = this.s, o = this.o; cue("night", 1); cue("rain", 1); this.fall = 1; this.warm = 0; this.held = this.asked = false; this.shown = 0; this.up_ = 0; crew.go(this.alone, 2.2); yield p.roll(o.x + 3.4, o.z + .6, 2.3); yield 1.0; say({ line: "Maybe a dot is just a dot." }); yield 1.2; p.r = 1.1; yield p.act(1.4, (k) => { p.r = mix(1.1, .92, ease(k)); }); yield .8; say({ line: "Hold it.", under: "Put your finger on it, and leave it there." }); this.asked = true; cue("ask");
    let t = 0; yield () => { t += this.step; if (t > 8.5) this.held = true; p.r = mix(.92, 1.22, ease(clamp(this.warm))); this.fall = Math.max(.0, 1 - this.warm * 1.12); return this.warm > .96; }; this.warm = 1; this.fall = 0; this.asked = false; cue("warm"); say(null); crew.go(this.both, 1.8); yield .7; t = 0; cue("block"); yield () => { t += this.step; this.shown = t / .5; return t > .5; }; say({ line: "Somebody had been holding it the whole way." }); yield 3.1; say({ line: "You.", big: true }); cue("you"); yield p.hop(p.foot.x, 0, p.foot.z, 1.4, .42); yield 2.2;
    // the rain goes back up, and it gets light
    cue("rain", 0); t = 0; let day = false; yield () => { t += this.step; this.up_ = ramp(t, 0, 1.8); this.fall = -1.2 * ramp(t, 0, .8); if (!day && t > .7) { day = true; cue("night", 0); } return t > 1.8; };
  }
  leave() { this.s.cue("rain", 0); this.s.p.r = 1.1; this.s.p.dot.u.uWarm.value.set(0, 0, 0); this.held = false; }
}
