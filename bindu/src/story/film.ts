import { Vector3 } from "three";
import type { Stage } from "../engine/stage";
import type { Table } from "../world/world";
import type { Block } from "../world/things";
import { Opening, type Cue, type Say } from "./opening";
import { FAR, LANE, block, type Place, type Set_ } from "./place";
import { Book } from "./places/book";
import { Carrom } from "./places/carrom";
import { Crossing } from "./places/crossing";
import { Garba } from "./places/garba";
import { House } from "./places/house";
import { Middle } from "./places/name";
import { Rain } from "./places/rain";
import { RecordPlayer } from "./places/record";
import { Sea } from "./places/sea";
import { Puppet } from "./puppet";
import { MOOD, mix2, tint } from "./mood";
import { Run, clamp, ease, easeIn, easeOut, mix, ramp, type Script } from "./script";
import { Crew, copy, frame, view, type View } from "./view";

/* The whole way: the world that builds itself, the places where the dot tries to belong, and the place where it does.
   It plays itself. But the dot is round, and wants to be flicked. */
type Meet = { x: number; b: Block };
/** what stands between two places */
const BETWEEN: (string | null)[] = ["049", "062", "039", null, null, null, null, null];
export class Film {
  readonly p: Puppet; readonly crew: Crew; readonly open: Opening; readonly places: Place[]; private meets: (Meet | null)[] = []; readonly set: Set_; i = -1; private run: Run | null = null; /** she has flicked it: onwards */ private go = false; /** it waits for her */ waiting = false; over = false; time = 0;
  constructor(readonly t: Table, readonly stage: Stage, say: Say, cue: Cue, names: Set_["names"], fine: { far: number; near: number }) {
    this.p = new Puppet(t.dot); this.crew = new Crew((v) => Object.assign(v, view())); const aspect = () => stage.aspect; this.set = { t, p: this.p, crew: this.crew, say, cue, aspect, names, fine: fine.near }; this.open = new Opening(t, this.p, this.crew, aspect, say, cue, fine.far); this.p.on = (w, k, x) => cue(w, k, x); this.places = [Book, Crossing, Carrom, RecordPlayer, House, Sea, Garba, Rain].map((P, k) => new P(this.set, k)); this.places.push(new Middle(this.set, this.places.length, this.open));
  }
  /** ready for the first touch */
  first() { this.leave(); this.i = -1; this.open.clock.value = 0; this.open.show(true); this.p.place(0, 0, 0); this.crew.go(this.open.first, 0); this.crew.tick(0); }
  begin() { this.open.clock.value = 0; this.over = false; this.run = new Run(this.script()); }
  async load(pause: () => Promise<void>, warm?: () => Promise<void>) { for (let k = 0; k < this.places.length; k++) { const a = this.places[k]; await a.load(); await pause(); const id = BETWEEN[k]; if (id && !this.meets[k]) { const b = await block(this.set, id, id === "062" ? 120 : 150); b.at.set(k * FAR + FAR * .52, 0, LANE - 5.5); b.turn.y = -.05; b.put(); b.show(false); this.meets[k] = { x: b.at.x, b }; a.bits.push(b.mesh, b.cast, b.feet); } await warm?.(); await pause(); if (warm) for (let i = 0; i < a.bits.length; i++) { this.stage.greet(a.bits[i], this.t.cam); if (i % 5 === 4) await pause(); } } }
  /** the camera next to it while it rolls */
  private beside = (v: View) => { const p = this.p.foot, t = this.stage.aspect < .9; v.fov = t ? 44 : 30; v.at.set(p.x + 1, 7.5, LANE + (t ? 36 : 33)); v.to.set(p.x + (t ? 1.2 : 4), 3.2, LANE - 4); v.sharp.copy(p).setY(1.1); v.sx = 0; v.sy = -.16; v.open = .7; v.mid.set(p.x + 4, 0, LANE); v.reach = 34; v.tall = 12; this.hour(v, p.x); };
  /** the hour of the day on the way from one place to the next */
  private hour(v: View, x: number) { const k = clamp(Math.floor(x / FAR), 0, this.places.length - 2), a = this.places[k], b = this.places[k + 1]; if (b.o.z === 0) return tint(v, a.mood); tint(v, mix2(a.mood, b.mood, ease(ramp(x - k * FAR, 30, 140)), this.mid)); }
  private mid = mix2(MOOD.day, MOOD.day, 0);
  private meet = (v: View) => { const m = this.meets[this.i]!.b, t = this.stage.aspect < .9; frame(v, { mid: new Vector3(m.at.x - (t ? 0 : 1), m.h * .5 + .2, LANE - 4.8), w: m.w + (t ? 1.5 : 16), h: m.h + 1.5, pitch: .14, yaw: -.07, top: t ? .2 : .12, bottom: t ? .24 : .12, fov: 28 }, this.stage.aspect); v.sharp.set(m.at.x, m.h * .5, LANE - 4.8); v.reach = 26; v.tall = 16; v.open = .5; this.hour(v, m.at.x); };
  private sheets() { for (let k = 0; k < 9; k++) this.t.floor.sheet(k, null); this.places[this.i]?.papers(0); this.places[this.i + 1]?.papers(4); }
  private *until(T: number): Script { let t = 0; yield () => { t += this.last; return t >= T || this.go; }; }
  private last = 0;
  *script(): Script {
    const { p, crew, set } = this; yield* this.open.script(); yield* this.wait(9);
    // around it, and away from the world: the first place lies there
    p.eager = false; set.say(null); set.cue("flick"); const first = this.places[0]; yield () => first.loaded; this.i = 0; first.show(true); this.sheets(); first.clock.value = -1.2;
    const from = p.foot.clone(), turn = crew.now.at.clone().sub(crew.now.to), d0 = turn.length(), y0 = Math.atan2(turn.x, turn.z); let t = 0; const T = 3.1; p.roll(first.o.x - 27, LANE + 27, T, (k) => ease(k) * .9 + k * .1);
    crew.go((v) => { t += this.last; const k = ease(ramp(t, .1, 2.1)), a = mix(y0, y0 > 0 ? Math.PI * 2 : 0, k), d = mix(d0, 26, k); v.fov = 34; v.to.copy(p.foot).y = 2.4; v.at.set(Math.sin(a) * d, mix(3, 7.5, k), Math.cos(a) * d).add(p.foot); v.sharp.copy(p.foot).y = 1.1; v.sy = -.12; v.open = .8; v.mid.copy(p.foot); v.reach = 36; v.tall = 10; }, .5); void from; yield T - .9; this.open.show(false); this.sheets(); yield .9;
    yield* this.onwards();
  }
  /** it plays, until she flicks the dot away */
  private *scene(a: Place): Script { this.go = false; const r = new Run(a.play()); yield () => { r.tick(this.last); return r.over || this.go; }; yield* this.wait(3.4); this.p.eager = false; this.set.say(null); a.leave?.(); this.set.cue("flick"); }
  private *wait(T: number): Script { this.p.eager = true; this.waiting = true; this.go = false; yield* this.until(T); this.waiting = false; this.p.eager = false; this.go = false; }
  private *travel(a: Place, b: Place): Script {
    const { p, crew } = this, m = this.meets[this.i]; b.load(); if (b.o.z === 0) { /* up, through the light, and back to where everything began */ const q = { k: 0 }, v0 = crew.now.at.clone(), t0 = crew.now.to.clone(); p.hop(p.foot.x, 46, p.foot.z, 4, 1.1); crew.go((v) => { q.k += this.last; const k = easeIn(ramp(q.k, 0, 1.1)); copy(v, crew.now); v.at.copy(v0); v.to.copy(t0); v.at.y += k * 10; v.to.y += k * 26; v.fade.set(.975, .955, .91, ramp(q.k, .45, 1.1)); }, .1); this.set.cue("leap"); yield 1.15; yield () => b.loaded; a.show(false); this.i++; b.show(true); b.clock.value = 0; return; } m?.b.show(true); this.sheets(); if (p.foot.y > .05 || Math.abs(p.foot.z - LANE - 3) > 2) yield p.hop(p.foot.x + 7, 0, LANE + 3, 3, .62); crew.go(this.beside, 1.4);
    if (m) { yield p.roll(m.x - m.b.w * .5 - 2.4, LANE - 1, 2.0, (k) => mix(easeIn(k), easeOut(k), k)); crew.go(this.meet, 1.1); yield .25; yield p.hop(p.foot.x, 0, p.foot.z, 1.2, .36); this.set.cue("meet"); yield* this.until(2.7); this.go = false; crew.go(this.beside, 1.5); }
    else yield p.roll(a.o.x + FAR * .5, LANE + 3, 1.6, (k) => mix(easeIn(k), k, .6));
    yield () => b.loaded; a.show(false); this.i++; b.show(true); b.clock.value = -.9; this.sheets(); yield p.roll(b.o.x - 24, LANE + 6, 1.9, (k) => mix(easeIn(k), easeOut(k), k)); m?.b.show(false);
  }
  /** everything as it was before: nobody is in the middle of anything any more */
  leave() { this.run = null; this.go = this.waiting = this.over = false; this.places[this.i]?.leave?.(); for (const a of this.places) if (a.loaded) a.show(false); this.open.show(false); this.meets.forEach((m) => m?.b.show(false)); for (let k = 0; k < 9; k++) this.t.floor.sheet(k, null); const { p } = this; p.stop(); p.r = 1.1; p.spin = 0; p.stiff = p.eager = false; p.held = null; p.dot.u.uWarm.value.set(0, 0, 0); this.t.lamps = []; }
  /** from anywhere to one of the places */
  visit(k: number) { this.leave(); this.set.cue("night", 0); this.jump(k); }
  /** straight to one of the places */
  jump(k: number) { this.open.show(false); this.i = k; const a = this.places[k]; a.show(true); a.clock.value = -.9; this.sheets(); if (a.o.z === 0) { this.run = new Run(this.onwards()); return; } this.p.place(a.o.x - 27, 0, LANE + (k ? 6 : 27)); this.crew.go(this.beside, 0); this.run = new Run(this.onwards()); }
  private *onwards(): Script { for (;;) { const a = this.places[this.i]; yield* this.scene(a); const b = this.places[this.i + 1]; if (!b) break; yield* this.travel(a, b); } this.over = true; }
  /** where does she want it to go? Everywhere is fine */
  flick() { this.go = true; }
  tick(dt: number) { this.last = dt; this.time += dt; if (this.i < 0) this.open.tick(dt); else { const a = this.places[this.i]; a.step = dt; a.clock.value += dt; a.tick(dt); } this.run?.tick(dt); this.p.tick(dt); this.crew.tick(dt); }
}
