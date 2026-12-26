import { Vector3, type PerspectiveCamera } from "three";
import type { Look } from "../engine/stage";
import { HOLE, Jewel, MAKE } from "../scenes/jewel";
import { Night, TWO, type Stand } from "../scenes/night";
import type { Portrait } from "../scenes/portrait";
import { clamp, mix, smooth } from "../shape/kit";
import { PIC } from "../shape/frame";
import { DOOR } from "../shape/locket";
import { fit, follow, lift, tallness, type Act, type View } from "./act";
import type { Answer } from "./finger";
import { ease, knock, track } from "./track";

/* Everything the heart does. It waits, it is held, it beats once and flies apart, time stands still, she goes in through
   the little photo, and at the end all pieces come home and it beats for the second time. */
export const OUT = 1.10, ORBIT = 15.5, HURRY = 1.5, LAST = 17.5;
/** the last picture is a door: when she goes in, when she comes out again, and when all of it is over */
export const IN = [14.3, 18.5], HOME = [22.9, 26.0], ENDS = 27;
const LOOK: Look = { exposure: 1.12, glow: .12, cut: 1.6, vignette: .5, grain: .026, fade: 1, fadeColor: [1, .95, .90], tint: [1, 1, 1], rush: 0, mid: [.5, .5], warp: 0, blur: true };
const TAU = Math.PI * 2;
/** on a wide screen the words have the left side for themselves */
const SIDE = (a: number) => .30 * clamp((a - 1.15) / .5), END = (a: number) => .34 * clamp((a - 1.05) / .5);

export class Heart {
  constructor(readonly j: Jewel, readonly portrait: Portrait) { j.scene.add(portrait.group); }
  private get aspect() { return this.j.stage.aspect; }
  private look(o: Partial<Look> = {}) { this.j.look = { ...LOOK, ...o }; }
  private reset(t: number) { const n = this.j.now; Object.assign(n, { time: t, hold: 0, out: 0, open: 0, beat: 0, spin: 0, lid: 0, door: 0, sway: 1, heat: 0, still: 0, make: 99, kick: 0, drop: 0 }); this.j.window.mesh.visible = false; this.j.scale(1); this.portrait.group.visible = false; this.leave(); if (!this.j.body.visible) { this.j.body.visible = true; this.j.light.u.uShadeOn.value = 1; this.bare(); } return n; }
  /** the evening behind the last picture. Hearts of other people do not have one */
  night: Night | null = null; get ends() { return this.night && this.portrait.on ? ENDS : LAST; } private stands: Stand | null = null;
  /** nothing of that evening stays behind, wherever she was in it */
  leave() { this.portrait.picture.visible = true; this.portrait.u.uGlass.value = 1; this.j.motes.u.uDust.value = 1; this.j.light.u.uGain.value = 1; if (this.night) this.night.group.visible = false; }
  /** something else hung in this room, the wide frame for example: put it away */
  bare: () => void = () => {};
  /** where the camera stands when time has stopped and she can scroll */
  private front(): View { const h = tallness(this.aspect); return { at: new Vector3(0, .10, mix(5.9, 6.4, h)), to: new Vector3(0, .04, 0), fov: mix(42, 50, h), shiftY: lift(this.aspect), sharp: mix(5.5, 6.0, h), lens: 1.0 }; }

  /** the chain has caught it: it swings, less and less */
  static caught(s: number): [number, number] { const q = s - MAKE.taut; return q > 0 ? [.030 * Math.exp(-q * 1.25) * Math.sin(q * 4.6), -.075 * Math.exp(-q * 4.2) * Math.sin(q * 13)] : [0, 0]; }
  private madeFor = -1; private made = track([[0, 0], [1, 0]]);
  /** s seconds after the first piece came flying: the heart puts itself together, and she sees it from close by */
  make(s: number, t: number, hold = 0, beat = 0, wound = 0) {
    const n = this.reset(t), a = this.aspect, h = tallness(a), first = Jewel.first(a), q = Math.max(0, s - 1.2); n.make = s; n.hold = hold; n.beat = beat; n.sway = smooth(MAKE.taut, MAKE.ready + 1.4, s) * (1 - .9 * hold); [n.kick, n.drop] = Heart.caught(s); n.door = 1 - ease.both((s - 1.7) / 1.0); n.tick = this.tick = 1.1 * (1 - Math.exp(-q * .55)) + .10 * q + wound; n.heat = .10 * beat + .30 * smooth(MAKE.melt, MAKE.melt + 1, s) * (1 - smooth(MAKE.ready - .6, MAKE.ready + .8, s)); this.j.update();
    if (a !== this.madeFor) { this.madeFor = a; const z = first.at.z, y = first.at.y, f = first.fov, near = mix(1, 1.22, h); this.made = track([[-.1, 0, z, y, f, first.shiftY!, 1.5], [0, 0, z, y, f, first.shiftY!, 1.5], [1.35, -.62, 3.9 * near, .42, 40, mix(.02, .14, h), 2.3], [2.70, .10, 3.15 * near, .10, 40, mix(.07, .14, h), 2.2], [3.60, .46, 4.5 * near, .62, mix(39, 42, h), mix(.20, .14, h), 1.7], [4.85, .24, 6.9, .30, mix(31, 40, h), mix(.17, .18, h), 1.5], [MAKE.ready - .15, 0, z, y, f, first.shiftY!, 1.5], [MAKE.end, 0, z, y, f, first.shiftY!, 1.5]]); }
    const [w, R, y, wide, up, lens] = this.made(s), fov = wide * (1 - .055 * ease.both(hold)), x = SIDE(a) * smooth(.4, 1.6, s) * (1 - smooth(4.6, MAKE.ready - .3, s)) * .55; this.j.shoot({ at: new Vector3(Math.sin(w) * R, y, Math.cos(w) * R), to: new Vector3(0, mix(.0, first.to.y, smooth(4, 6.5, s)), 0), fov, shiftX: x, shiftY: up, sharp: R - .30 - .25 * smooth(4, 6, s), lens }); this.look({ warp: .035 * hold * hold, glow: .12 + .10 * hold * hold + .10 * smooth(MAKE.melt, MAKE.melt + .8, s) * (1 - smooth(MAKE.ready - .6, MAKE.ready + .4, s)) }); return { w, R, fov, x, y: up };
  }
  /** it hangs on its chain. tick: how far the clockwork has run, beat: how much it swells */
  wait(t: number, hold: number, beat: number, tick: number, o: { heat?: number; side?: number } = {}) {
    const n = this.reset(t); n.hold = hold; n.beat = beat; n.tick = tick; n.heat = (o.heat ?? 0) + .10 * beat; n.sway = 1 - .9 * hold; n.spin = o.side ?? 0; this.j.update(); const v = Jewel.first(this.aspect); v.fov *= 1 - .055 * ease.both(hold); this.j.shoot(v); this.look({ warp: .035 * hold * hold, glow: .12 + .10 * hold * hold });
  }
  /** while time stands still she can turn it with a finger */
  yaw = 0;
  /** a piece in the air answers with the next note of our tune */
  touch(x: number, y: number): Answer | null { return this.j.touch(x, y) ? { play: [["pluck", 1.1], ["digit", .6]] } : null; }
  /** s seconds after the first beat: everything flies apart, then time stands still and she goes once around it. hurry: the second in which she wanted to go on */
  burst(s: number, t: number, tick: number, turned: number, hurry = -1) {
    const n = this.reset(t), a = this.aspect, h = tallness(a), first = Jewel.first(a), last = this.front(); n.sway = 0; n.spin = turned * Math.exp(-s * 2.2); n.out = Math.min(OUT, .985 * (1 - Math.exp(-s / .34)) + .0125 * s); n.still = smooth(.1, 1.2, s); n.tick = tick + .75 * (1 - Math.exp(-s / .35)) + .035 * s; n.heat = .5 * Math.exp(-s / .5); n.open = .05 * Math.exp(-s / .1); this.j.update();
    const way = (s: number) => ease.both((s - .9) / (ORBIT - 1.4)) * TAU, q = ease.both((s - hurry) / HURRY), w = hurry < 0 ? way(s) : mix(way(hurry), way(hurry) > 2.8 ? TAU : 0, q), yaw = this.yaw - TAU * Math.round(this.yaw / TAU), all = way(hurry) + yaw, W = hurry < 0 ? w + yaw * (1 - ease.both((s - ORBIT + 2.1) / 2)) : mix(all, TAU * Math.round(all / TAU), q), inn = ease.out(s / 1.5, 4), R = mix(first.at.z, mix(last.at.z, mix(5.0, 5.7, h), Math.sin(w * .5) ** 2), inn), y = mix(first.at.y, .10 + .95 * Math.sin(w * .5) * Math.sin(w), inn);
    const v: View = { at: new Vector3(Math.sin(W) * R, y, Math.cos(W) * R), to: new Vector3(0, mix(first.to.y, .04, inn), 0), fov: mix(first.fov, last.fov, inn), shiftX: SIDE(a) * smooth(1, 2.7, s), shiftY: mix(first.shiftY!, last.shiftY!, inn), roll: .05 * Math.sin(w) * inn, sharp: R - .35, lens: mix(1.5, 1.0, inn) }; this.j.shoot(v);
    this.tick = n.tick; this.left = n.out; const flash = Math.exp(-s / .085); this.look({ exposure: LOOK.exposure * (1 + 1.7 * Math.exp(-s / .22)), fade: 1 - .92 * flash, warp: .30 * Math.exp(-s / .22), rush: .16 * Math.exp(-s / .16), glow: .12 + .3 * Math.exp(-s / .3) });
  }

  /** into the heart: she comes closer, the little photo swings open, and behind it is a round door */
  readonly into = (() => {
    const self = this, exit = new Vector3(0, HOLE[1], 0); let made = -1, way = track([[0, 0], [1, 0]]);
    const act: Act = {
      get scene() { return self.j.scene; }, get cam() { return self.j.cam; }, get look() { return self.j.look; }, before() { self.j.before(); }, entry: new Vector3(), exit, get window() { return self.j.window; }, opens: .60, get sharp() { return self.j.light.u.uLens.value.x; }, tap: (x, y) => self.touch(x, y),
      play(p, t) {
        const n = self.reset(t), a = self.aspect; n.sway = 0; n.out = mix(self.left, OUT, smooth(0, .3, p)); n.still = 1; n.tick = self.tick + p * .35; n.lid = ease.both((p - .44) / .22); n.door = ease.both((p - .60) / .20); n.heat = 0; self.j.update();
        const gone = 1 + (OUT - 1); exit.z = .012 + .1 * gone * self.j.space[2]; self.j.window.mesh.position.z = exit.z - .010;
        if (a !== made) { made = a; const f = self.front(), d = 1.95, z = exit.z; way = track([[0, f.at.y, f.at.z, f.to.y, 1, 6, f.fov], [.28, .16, d + .4, .10, .98, d + .1, 34], [.44, HOLE[1], d, HOLE[1], .98, d - .3, 34], [.60, HOLE[1], d - .55, HOLE[1], .5, d - .8, 44], [.80, HOLE[1], z + .42, HOLE[1], .05, 1, 58], [1, HOLE[1], z, HOLE[1], 0, 1, 60], [1.1, HOLE[1], z - .2, HOLE[1], 0, 1, 60]]); }
        const [y, z, to, wide, far, least] = way(p); self.j.shoot({ at: new Vector3(0, y, z), to: new Vector3(0, to, z - 2), fov: fit(wide, far, a, least), shiftX: SIDE(a) * (1 - smooth(.42, .66, p)), shiftY: lift(a), sharp: Math.max(.05, z - exit.z - .30 * (1 - n.lid)), lens: 1.0, near: .004 }); self.look({});
      },
      through() { /* nobody comes in this way */ },
    }; return act;
  })();
  static readonly GROW = 1 / DOOR;
  /** how far the clockwork had run when time stopped */
  tick = 0; private left = OUT;

  /** out again: all pieces come home */
  readonly back = (() => {
    const self = this, entry = new Vector3(0, .02, 7.0); let made = -1, way = track([[0, 0], [1, 0]]);
    const set = (p: number, t: number) => { const n = self.reset(t), e = ease.both((p - .16) / .66); n.sway = smooth(.84, 1, p); n.out = OUT * (1 - e); n.still = 1 - smooth(.8, 1, p); n.tick = self.tick - p * 1.4; n.spin = -TAU * (1 - ease.out((p - .05) / .85, 2)); n.heat = .35 * smooth(.6, .82, p) * (1 - smooth(.84, 1, p)); n.beat = .8 * knock((p - .825) * 9); self.j.update(); self.look({ glow: .12 + .12 * n.heat }); };
    const act: Act = {
      get scene() { return self.j.scene; }, get cam() { return self.j.cam; }, get look() { return self.j.look; }, before() { self.j.before(); }, entry, exit: new Vector3(), get window() { return self.j.window; }, opens: 2, get sharp() { return self.j.light.u.uLens.value.x; }, tap: (x, y) => self.touch(x, y),
      play(p, t) {
        const a = self.aspect, f = Jewel.first(a); set(p, t); if (a !== made) { made = a; const l = lift(a); way = track([[-.1, 0, .02, 7.7, 0, .02, 60, l, 7], [0, 0, .02, 7.0, 0, .02, 60, l, 6.5], [.30, .75, .40, 5.3, 0, .0, 54, l, 5.0], [.62, -.35, .10, 6.6, 0, .0, mix(40, 46, tallness(a)), l, 6.2], [.92, 0, f.at.y, f.at.z, 0, f.to.y, f.fov, f.shiftY!, f.sharp!], [1, 0, f.at.y, f.at.z, 0, f.to.y, f.fov, f.shiftY!, f.sharp!]]); }
        const [x, y, z, tx, ty, fov, s, sharp] = way(p); self.j.shoot({ at: new Vector3(x, y, z), to: new Vector3(tx, ty, z > 6.9 ? z - 4 : mix(z - 4, 0, smooth(.0, .2, p))), fov, shiftX: END(a) * smooth(.0, .22, p), shiftY: s, sharp, lens: mix(1, 1.5, smooth(.5, .92, p)) });
      },
      through(from: PerspectiveCamera, door: Vector3, k: number, t: number) { set(0, t); follow(self.j.cam, from, door, entry, k); self.j.light.u.uLens.value.set(6.5, 1, 1, 0); },
    }; return act;
  })();

  /** s seconds after the second beat: the heart goes home into the picture, wires grow out of it, colour follows */
  last(s: number, t: number, beat: number, tick: number, lean: readonly number[] = [0, 0]) {
    const n = this.reset(t), a = this.aspect, h = tallness(a), P = this.portrait, u = P.u, first = Jewel.first(a);
    const N = P.on ? this.night : null, far = N ? smooth(12.8, IN[0] - .3, s) * (1 - smooth(HOME[1] + .1, ENDS, s)) : 0, go = ease.both((s - 1.5) / 2.6), D = 6.2, tilt = Math.sin(t * .35) * .05 * (1 - far), w = PIC.w + .30, H = PIC.h + .46, fov = Math.max(fit(w, D, a, 10), (Math.atan(H / 2 / D / mix(.93, .70, h)) * 360) / Math.PI), /** on a phone it hangs below the two buttons at the top */ top = h * Math.min(.27, 1 - 128 / this.j.stage.cssH - (PIC.h + .19) / 2 / D / Math.tan((fov * Math.PI) / 360));
    P.group.visible = P.on && s > 1.4; P.group.position.set(0, 0, mix(-7, 0, ease.out((s - 1.4) / 2.7, 3))); P.group.rotation.set(Math.cos(t * .29) * .025 * (1 - far), tilt, 0); P.group.updateMatrixWorld(true); P.side(new Vector3(0, 0, D), t, false, 1 - far); u.uGlass.value = 1 - far; u.uTime.value = t; u.uSeen.value = smooth(1.5, 3.4, s);
    // the heart becomes small and lands where her hand is
    const at = P.heart(), k = mix(1, .055, go), end = smooth(3.9, 4.35, s); n.sway = 1 - go; n.beat = beat; n.tick = tick; n.heat = .10 * beat + .8 * go; this.j.scale(P.on ? Math.max(1e-4, k * (1 - end)) : 1, P.on ? at.multiplyScalar(go).add(new Vector3(0, 0, .10 * Math.sin(go * Math.PI) * 6 + .06 * go)) : undefined); this.j.update(); if (P.on) this.j.motes.u.uClear.value.set(0, 0, .5, 1.7 * smooth(1.5, 3.2, s));
    u.uBeat.value = smooth(3.4, 4.2, s) * (.55 + .9 * beat) * (1 - .75 * smooth(9, 13, s)); u.uGrow.value = ease.both((s - 4.0) / 7.2) * .5 + clamp((s - 4.0) / 6.8) * .5; u.uFill.value = ease.both((s - 8.4) / 4.6); u.uGone.value = smooth(11.2, N ? IN[0] - .5 : LAST - 2.2, s); if (s > 4.6 && P.on) { this.j.body.visible = false; this.j.light.u.uShadeOn.value = 0; }
    const m = P.on ? go : 0; this.j.shoot({ at: new Vector3(0, mix(first.at.y, 0, m), mix(first.at.z, D, m)), to: new Vector3(0, mix(first.to.y, 0, m), 0), fov: mix(first.fov, fov, m), shiftX: END(a), shiftY: mix(first.shiftY!, top, m), sharp: mix(first.sharp!, D, m), lens: mix(1.5, .8, m) });
    const flash = Math.exp(-s / .11); this.look({ exposure: LOOK.exposure * (1 + .9 * Math.exp(-s / .35)), fade: 1 - .55 * flash, glow: .12 + .10 * Math.exp(-s / .5) + .06 * smooth(4, 6, s) * (1 - smooth(12, 14, s)) }); if (N && s > IN[0] - .3 && s < HOME[1] + .1) this.evening(N, s, t, fov, top, lean);
  }
  /** through the frame into that evening, a while with the two, and back */
  private evening(N: Night, s: number, t: number, fov: number, top: number, lean: readonly number[]) {
    const P = this.portrait, a = this.aspect, D = 6.2; let q = this.stands; if (!q || q.aspect !== a) { q = this.stands = Night.stand(a, P.pic, D, END(a)); N.lay(q); }
    // the place opens while she still stands in front of it: from there nobody can see that. Then every second brings her closer by the same share
    const open = smooth(IN[0] - .2, IN[0] + .7, s) * (1 - smooth(HOME[1] - .7, HOME[1], s)), k = ease.both((s - IN[0]) / (IN[1] - IN[0])) * (1 - ease.both((s - HOME[0]) / (HOME[1] - HOME[0]))), A = TWO * open, z = (D + A) * Math.pow((q.z + A) / (D + A) > 0 ? (q.z + A) / (D + A) : 1, k) - A, sway = smooth(.35, 1, k), tan = mix(Math.tan((fov * Math.PI) / 360), q.tan, k);
    const x = (Math.sin(t * .55) * .30 + lean[0] * .46) * sway, y = q.y * k + (Math.sin(t * .41 + 1) * .07 - lean[1] * .16) * sway; this.j.shoot({ at: new Vector3(x, y, z), to: new Vector3(x * .06, mix(0, q.y, k), -A - .001), fov: (Math.atan(tan) * 360) / Math.PI, shiftX: q.side, shiftY: mix(top, 0, k), sharp: z + A, lens: mix(Math.min(.8, .34 / Math.max(.01, A)), 1.45, smooth(.74, 1, k)), near: .02 }); this.j.light.u.uLens.value.z = mix(1, .35, smooth(.0, .2, k)); // while the frame goes by it stays crisp; when she is there the lens opens
    P.picture.visible = false; N.show(P.group.matrixWorld, this.j.cam.position, t, { open, on: smooth(IN[0] + .7, IN[1] + .5, s) * 1.25 * (1 - smooth(HOME[1] - 1.7, HOME[1] - .05, s)), seen: 1 - smooth(HOME[1] - 1.1, HOME[1] - .2, s), px: 1 / this.j.stage.height, way: k }); this.j.motes.u.uDust.value = 1 - smooth(.1, .5, k); this.j.light.u.uGain.value = mix(1, .38, smooth(.3, .62, k)); this.look({ glow: mix(.12, .20, k), vignette: mix(.5, .62, k) });
  }
}
