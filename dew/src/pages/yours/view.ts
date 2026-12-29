import type { Texture, Vector4 } from "three";
import type { Film } from "../../story/film";
import { leg } from "../../story/film";
import { between, fit, Look, type Box } from "../../story/look";
import { clamp, ease, mix, smooth } from "../../story/track";
import type { Air } from "../../story/air";
import type { Home } from "../../home/home";
import { us } from "../../content";
import type { Hour } from "../../world/garden";
import { texture } from "../booth/still";

/* What one sees through the wiped place while one makes a garden for somebody: the same leaf, the same drop, the same sky as in
   the film, but already with their name, their photo and their last sentence. */
export type Sight = "name" | "drop" | "last";
const MID: [number, number, number] = [.5, .5, .5];
export class Sample {
  what: Sight = "name"; /** where the wiped place is on the screen */ box: Box = [0, .1, 1, .5]; /** the last sentence is said up in the sky */ ring = false;
  private l = new Look(); private a = new Look(); private b = new Look(); private near = 0; private word = ""; private wrote = -9; private now: Hour; private was: Hour; private want: Hour; private turned = -9; private pics: Texture[] = []; private up: Texture | null = null; private fresh = -9; private touched = -9;
  private keep: { t: Texture | null; c: Vector4; ring: Texture | null; r: Vector4 };
  constructor(private air: Air, private film: Film, private home: Home, name: string, hour: Hour) { const { u } = film.big, a = film.above!.u; this.keep = { t: u.uPhoto.value, c: u.uCrop.value.clone(), ring: a.uPhoto.value, r: a.uCrop.value.clone() }; this.now = this.was = this.want = hour; this.name(name); }
  /** the dew writes something else */
  name(s: string) { const w = s.trim() || " "; if (w === this.word) return; this.word = w; this.film.write(w, 1900); this.wrote = this.air.time; }
  hour(h: Hour) { this.want = h; }
  /** a photo, or something a finger has written. It comes slowly, so that one can see that it changes */
  show(c: HTMLCanvasElement) {
    const t = texture(c), { big } = this.film, old = this.pics[this.pics.length - 1]; big.pic(old ?? t, MID); if (old) big.pic(t, MID, true); this.fresh = old ? this.air.time : -9;
    this.pics.push(t); while (this.pics.length > 3) this.pics.shift()!.dispose();
  }
  /** what stands inside the ring */
  sky(c: HTMLCanvasElement) { this.up?.dispose(); this.up = texture(c); this.film.above!.pic(this.up, MID); }
  /** a finger has touched it */
  tap() { this.touched = this.air.time; }
  at(t: number, dt: number): Look {
    const { film: f, air, home } = this, l = this.l.clean(), A = air.stage.aspect, [x0, y0, x1, y1] = this.box, h = y1 - y0; f.given = null;
    if (this.what === "last" && this.ring) { f.given = [x0, y0 + h * .02, x1, y0 + h * .74]; const o = f.at(leg("ring"), .87, dt); f.given = null; between(l, o, o, 0); l.a = o.a; l.b = o.b; l.t = o.t; l.high = o.high; return l; }
    // the light of the hour somebody has chosen; in the drop and at the end it is always morning
    const want: Hour = this.what === "name" ? this.want : "leaf-rise"; if (want !== this.now) { if (!air.garden.has(want)) void air.garden.hour(want); else if (t - this.turned > 1.3) { this.was = this.now; this.now = want; this.turned = t; } }
    const turn = ease.both(clamp((t - this.turned) / 1.2)), n = this.a.clean(), w = this.b.clean(), d = f.dew.u, q = t - this.wrote;
    f.show("leaf", "dew", "big"); f.hang(t, 1, .02); f.leaf.own.uMist.value = .42; d.uNight.value = mix(.28, 1, clamp(q / 1.5)); d.uRun.value = -1; d.uSize.value = 1; d.uShine.value.set(1, mix(-.8, .8, clamp((q - 1.3) / 1.4)), q > 1.3 && q < 2.7 ? 1.4 : 0);
    home.light(n, this.was); home.light(w, this.now); between(l, n, w, turn); l.sway = .06; l.soft = .5;
    // the drop at the tip, with what is in it
    const at = f.tip(.07, 1, 1), z = t - this.touched, pic = f.big.u.uPic.value, k = this.fresh > 0 ? smooth(0, .7, t - this.fresh) : 0; pic.set(this.pics.length ? 1 : 0, 1, k, 1); if (k >= 1) { f.big.pic(this.pics[this.pics.length - 1], MID); pic.z = 0; }
    f.big.u.uShake.value.set(Math.max(.006, z < 3 ? .16 * Math.exp(-z * 2.2) : 0, t - this.fresh < 1 ? .05 * (1 - k) : 0), z < 3 ? z * 17 : t * 5, 0, 0); if (k >= 1) this.fresh = -9;
    // from the name to the drop, and back
    this.near += ((this.what === "drop" ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 3.4)); const go = this.what === "last" ? 0 : ease.both(clamp(this.near)), s = n, e = w; between(s, l, l, 0); between(e, l, l, 0);
    if (this.what === "last") f.whole(s, A, [x0, y0 + h * .30, x1, y1 - h * .02], 1); else { const m = fit(s, A, .49, .37, [x0 + .01, y0 + h * .03, x1 - .01, y1 - h * .03]); s.shot.at.set(Math.sin(t * .3) * .02, .20, m); s.shot.to.set(0, .20, 0); s.sharp(); }
    f.close(e, A, at, [x0, y0, x1, y1]); e.soft = .5; between(l, s, e, go); l.a = this.was; l.b = this.now; l.t = turn; return l;
  }
  close() { const { film: f, keep } = this, { u } = f.big, a = f.above!.u; f.given = null; u.uPhoto.value = keep.t; u.uCrop.value.copy(keep.c); u.uPic.value.z = 0; a.uPhoto.value = keep.ring; a.uCrop.value.copy(keep.r); this.pics.forEach((t) => t.dispose()); this.pics = []; this.up?.dispose(); this.up = null; if (this.word !== us.pet) f.write(us.pet); f.dew.u.uSize.value = 1; }
}
