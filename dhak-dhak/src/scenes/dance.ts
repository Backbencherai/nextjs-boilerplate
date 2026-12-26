import { Vector3, type Texture } from "three";
import { Rig } from "../engine/rig";
import type { Stage } from "../engine/stage";
import { aside, clamp, fit, lift, tallness, type View } from "../film/act";
import { look, type Answer } from "../film/finger";
import { ease, track } from "../film/track";
import { pairAt } from "../shape/dancers";
import { after, mix, place, smooth } from "../shape/kit";
import type { Model } from "../shape/pack";
import { Mirrors, WALL } from "./mirrors";
import { Room, TABLE, type Hall } from "./room";

/* Chamber three, midnight and a thousand lamps. It dances. */
const FROM = .42, TO = .86;
/** which photo is on the wall (1 to 4), and the wave in between */
export const wallAt = (p: number) => { const q = clamp((p - FROM) / (TO - FROM)) * 4, i = Math.floor(q); return Math.min(4, i + ease.both((q - i) / .46)); };
export class Dance extends Room {
  private rig: Rig; readonly mirrors: Mirrors; private haste = 0; private more = 0; private was = 0; private next = 0;
  constructor(stage: Stage, o: Hall & { dancers: Model; photos: Texture | null }) {
    super(stage, o, { gain: .82, env: .95, lamps: .35, pale: .12, key: .55, keyAt: [-1.2, 3.3, 2.0], foot: [.24, .24, .08, .6], sparkle: 1 }); this.now = { time: 0, door: 0, turn: 0, fly: 0, show: 0, gate: 0 };
    this.rig = new Rig(o.dancers); this.light.u.uEnamel.value.set(.66, .010, .030); this.light.shadow(1024, 1.45, new Vector3(0, -1.1, 0), 12); this.stand(this.rig); this.mirrors = new Mirrors(this.light, this.rig, o.photos); this.scene.add(this.mirrors.mesh); this.look = { ...this.look, exposure: 1.0, cut: 1.7, glow: .18 };
  }
  protected moment(p: number, t: number): View {
    const n = this.now, a = this.stage.aspect; const dt = clamp(t - this.was, 0, .1); this.was = t; this.haste *= Math.exp(-dt * .8); this.more += this.haste * dt; n.time = t; n.turn = p * 4.4 + t * .16 + this.more; n.fly = clamp((p - .24) / .17); n.show = wallAt(p); n.gate = clamp((p - .87) / .10); n.door = ease.both((p - .86) / .10);
    const [x, y, z, tx, ty, tz, wide, far, least] = this.path(p); return { at: new Vector3(x, y, z), to: new Vector3(tx, ty, tz), fov: fit(wide, far, a, least), shiftX: aside(p, a), shiftY: lift(a) };
  }
  /** the dancers turn faster, and later the mirrors make waves like water */
  tap(x: number, y: number, p: number, t: number): Answer | null {
    if (p > .88) return null; if (this.now.fly < .5) { this.haste = Math.min(6.5, this.haste + 2.3); return { play: [["stick", 1.1], ["stick", .9, .13], ["pluck", .8]] }; }
    const { at, d } = look(this.cam, x, y), k = (WALL.z - at[2]) / (d[2] || -1), w = WALL.w * .56, h = WALL.h * .54; this.mirrors.u.uTap.value[this.next++ % 3].set(clamp(at[0] + d[0] * k - WALL.x, -w, w), clamp(at[1] + d[1] * k - WALL.y, -h, h), t, 1); return { play: [["pluck", 1], ["wave", .9], ["mirrors", .22, .05]] };
  }
  readonly opens = .82;
  private made = -1; private way: (p: number) => number[] = () => [];
  private path(p: number) {
    const a = this.stage.aspect; if (a !== this.made) { this.made = a; const z = mix(2.70, 3.05, tallness(a)), d = z - WALL.z, y = WALL.y + .02; this.way = track([[-.1, 0, -.02, 4.7, 0, -.02, 1, 0, 1, 60], [0, 0, -.02, 4.3, 0, -.02, 0, 0, 1, 60], [.13, .5, -.55, 2.35, 0, -1.10, 0, .3, 2.4, 52], [.27, -.55, -.62, 2.10, 0, -1.02, 0, .3, 2.1, 50], [.42, 0, y + .1, z, 0, y, .5, 1.03, d, 42], [.86, 0, y + .1, z, 0, y, .5, 1.03, d, 42], [.93, 0, -.04, 1.3, 0, -.04, -2, .2, 1, 56], [1, 0, -.02, -3.93, 0, -.02, -8, 0, 1, 60], [1.1, 0, -.02, -5.2, 0, -.02, -9, 0, 1, 60]]); }
    return this.way(p);
  }
  update() {
    super.update(); const n = this.now, r = this.rig, u = this.mirrors.u;
    r.parts.forEach((p, i) => { if (p.tag === "pot") { r.set(i, after(place(0, TABLE, 0), p.rest)); r.more(i, 0); } else r.set(i, pairAt(p.n, n.turn, p.tag === "she" ? 0 : 1, TABLE)); }); r.done();
    u.uTurn.value = n.turn; u.uFly.value = n.fly; u.uFinal.value = n.show; u.uGate.value = n.gate; u.uTime.value = n.time;
  }
}
export { smooth };
