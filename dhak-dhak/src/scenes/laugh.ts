import { Vector3 } from "three";
import { Rig } from "../engine/rig";
import type { Stage } from "../engine/stage";
import { aside, clamp, fit, lift, tallness, type View } from "../film/act";
import type { Answer } from "../film/finger";
import { ease, track } from "../film/track";
import { after, mix, place, turn } from "../shape/kit";
import type { Model } from "../shape/pack";
import { HUB_Y } from "../shape/reel";
import { Cards } from "./cards";
import { Room, TABLE, type Hall } from "./room";

/* Chamber two, mother of pearl. It laughs. */
const FROM = .17, TO = .80, LAST = 15;
/** which card is up. Each one stays a while before it falls */
export const cardAt = (p: number) => { const q = clamp((p - FROM) / (TO - FROM)) * LAST, i = Math.floor(q); return Math.min(LAST, i + ease.both((q - i - .50) / .50)); };
export class Laugh extends Room {
  private rig: Rig; readonly cards: Cards;
  constructor(stage: Stage, o: Hall & { reel: Model; sheet: HTMLCanvasElement }) {
    super(stage, o, { gain: .80, env: 1.0, lamps: .55, pale: .3, key: .75, keyAt: [-1.3, 3.2, 2.5], foot: [.50, .38, .10, .8] }); this.now = { time: 0, door: 0, at: 0, crank: 0 }; this.rig = new Rig(o.reel); this.rig.parts.forEach((p, i) => { this.rig.set(i, (p.rest = after(place(0, TABLE, 0), p.rest))); }); this.stand(this.rig);
    this.cards = new Cards(this.light, o.sheet, new Vector3(0, TABLE + HUB_Y, 0)); this.scene.add(this.cards.mesh); this.look = { ...this.look, exposure: 1.0 };
  }
  protected moment(p: number, t: number): View {
    const n = this.now, a = this.stage.aspect; n.time = t; n.at = cardAt(p); n.crank = ((p - FROM) / (TO - FROM)) * LAST; n.door = ease.both((p - .82) / .11);
    const [x, y, z, tx, ty, tz, wide, far, least] = this.path(p); return { at: new Vector3(x, y, z), to: new Vector3(tx, ty, tz), fov: fit(wide, far, a, least), shiftX: aside(p, a), shiftY: lift(a) };
  }
  /** one card further. Time is what turns them, so time goes on by exactly one card */
  tap(_: number, __: number, p: number): Answer | null { return p > TO ? null : { push: p < FROM ? .5 : ((TO - FROM) / LAST) * 6.5, play: [["pluck", .8]] }; }
  private made = -1; private way: (p: number) => number[] = () => [];
  private path(p: number) {
    const a = this.stage.aspect; if (a !== this.made) { this.made = a; const d = mix(1.46, 1.66, tallness(a)); this.way = track([[-.1, 0, -.02, 4.7, 0, -.02, 1, 0, 1, 60], [0, 0, -.02, 4.3, 0, -.02, 0, 0, 1, 60], [.11, .10, .05, 2.35, 0, -.16, 0, .7, 2.4, 46], [.19, .05, -.10, d, 0, -.13, 0, .71, d, 46], [.76, -.05, -.10, d, 0, -.13, 0, .71, d, 46], [.86, .95, .10, .9, .5, -.05, -2.0, .2, 1, 56], [.94, .45, .02, -1.9, .1, -.02, -4.4, .1, 1, 58], [1, 0, -.02, -3.93, 0, -.02, -8, 0, 1, 60], [1.1, 0, -.02, -5.2, 0, -.02, -9, 0, 1, 60]]); }
    return this.way(p);
  }
  update() { super.update(); const a = this.now.crank * .42; this.cards.u.uAt.value = this.now.at; this.rig.parts.forEach((p, i) => { if (p.tag === "hub") this.rig.set(i, after(p.rest, turn([1, 0, 0], this.now.at * .0966))); else if (p.spin) this.rig.set(i, after(p.rest, turn([0, 0, 1], a * p.spin))); }); this.rig.done(); }
  dispose() { super.dispose(); this.cards.dispose(); }
}
