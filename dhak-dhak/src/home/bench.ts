import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector3, type Texture } from "three";
import { ENAMELS, now } from "../enamel";
import type { World } from "../engine/stage";
import type { Heart } from "../film/heart";
import { ease } from "../film/track";
import type { Place } from "./gallery";
import { Mirror } from "./mirror";
import { into, Seat } from "./place";
import { swell } from "./pulse";

/* The bench on which somebody makes a heart. It hangs there and changes its colour; for the photos the golden frame comes
   down; and when everything is in it, it opens and shows what lies in the middle. */
const D = 8.6;
export class Bench {
  private seat = new Seat(); private frame: Mirror; private own: Texture | null = null; private readonly old; private rgb; private warm; private deep; private side = 0; private v = 0; private open = 0; private phase = 0; private kick = 0; held = false;
  /** which enamel, and what is seen: the heart, the frame, or the heart with its middle open */
  look: number; what: "heart" | "frame" | "open" = "heart";
  constructor(private heart: Heart) { const u = heart.j.light.u, b = heart.j.back.u; this.old = u.uPrint.value; this.look = now.i; this.rgb = u.uEnamel.value; this.warm = b.uWarm.value; this.deep = b.uDeep.value; this.frame = new Mirror(heart, false); }
  close() { this.frame.close(); const e = now.it; this.rgb.set(...e.rgb); this.warm.set(...e.warm); this.deep.set(...e.deep); this.heart.j.light.u.uPrint.value = this.old; this.own?.dispose(); this.own = null; }
  /** the picture in the golden frame. again: the same one, a little different */
  hang(c: HTMLCanvasElement, again = false) { this.frame.keep([c], again); }
  /** the small picture in the middle */
  middle(c: HTMLCanvasElement) { const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; this.heart.j.light.u.uPrint.value = t; this.own?.dispose(); this.own = t; }
  /** another colour was poured in: it swells once */
  pour(i: number) { if (i !== this.look) this.kick = 1; this.look = i; } turn(dx: number) { this.held = true; this.v = dx * 9; this.side += dx * 3.4; } drop() { this.held = false; }
  play(t: number, dt: number, place: Place, calm: boolean, lean: readonly number[] = [0, 0]): World {
    const e = ENAMELS[this.look], k = 1 - Math.exp(-dt * 4.2), to = (v: Vector3, c: readonly number[]) => v.lerp(new Vector3(c[0], c[1], c[2]), k); to(this.rgb, e.rgb); to(this.warm, e.warm); to(this.deep, e.deep); this.kick *= Math.exp(-dt * 3);
    this.open += ((this.what === "open" ? 1 : 0) - this.open) * (1 - Math.exp(-dt * 1.7)); if (this.what === "frame") return this.frame.play(t, dt, place, calm, lean);
    const { j } = this.heart, { stage } = j; this.phase += dt * 1.2; if (!this.held) { this.v *= Math.exp(-dt * 1.4); this.v -= Math.sin(this.side) * dt * 2.2; this.side += this.v * dt; } const b = swell((this.phase % 1) / 1.2, 1 / 1.2) * (calm ? .4 : .8) + this.kick * .9, o = ease.both(this.open);
    // closed it hangs like at the beginning, open it is a flower with the picture in the middle
    this.heart.wait(t, .10, b, t * .06, { heat: this.kick * .25, side: this.side + (calm ? 0 : Math.sin(t * .33) * .22 * (1 - o)) }); const n = j.now; if (o > .004) { n.out = .37 * o; n.still = o; n.sway = 1 - .85 * o; n.hold = 0; j.update(); } const v = into(stage, this.seat.at(place, stage, dt), 2.34 + (place.x > stage.cssW * .2 ? 3.7 : 2.7) * o, 2.62 + 1.30 * o, D, .02 - .10 * o); j.shoot({ at: new Vector3(lean[0] * .5 * o, .02 + lean[1] * .3 * o, D), to: new Vector3(0, .02, 0), fov: v.fov, shiftX: v.shiftX, shiftY: v.shiftY, sharp: D - .55, lens: 1.5 - .7 * o }); return j;
  }
}
