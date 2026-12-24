import { signal } from "@preact/signals";
import type { Stage } from "../engine/stage";
import type { Place } from "../app/director";
import { play } from "../app/sound";
import { type Nav, nav } from "../app/state";
import { photos } from "../photos";
import type { Roof } from "../roof/roof";
import { Landing, TOUCH } from "../roof/landing";
import { clamp, ease, look, mix, pose } from "../space/view";
import { Wish } from "./wish";

/* Their roof, any evening: she lies on the cushions, changes the picture on the cloth, switches the lamps off, or writes a word in the stars. */
const COME = 3.5;
export class RoofTop implements Place {
  readonly ready; readonly film = signal("038"); readonly dark = signal(false); readonly seated = signal(false); readonly wish: Wish; private t = COME; private sky = 0; private want = 0; private lamps = 1; private p = pose(); private q = pose(); private pull = [0, 0];
  readonly list = photos.filter((id) => !["050", "051", "052", "055", "046"].includes(id));
  constructor(private stage: Stage, readonly roof: Roof, private landing: Landing) { this.ready = landing.ready; this.wish = new Wish(stage, roof); }
  get scene() { return this.roof.scene; } get cam() { return this.roof.cam; } get look() { return this.roof.look; }
  enter() { this.t = COME; this.seated.value = false; this.sky = 0; this.turn(nav.value); this.roof.show(this.film.value, -9); play("wind", .5); play("night", .9, 3); }
  leave() { this.landing.leave(); this.wish.show(false); }
  turn(n: Nav) { this.want = n.page?.id === "stars" ? 1 : 0; this.wish.show(this.want === 1); }
  show(d: number) { const l = this.list, i = (l.indexOf(this.film.value) + d + l.length) % l.length; this.put(l[i]); }
  put(id: string) { this.film.value = id; play("beep", .7); void this.roof.photo(id).then(() => { if (this.film.value === id) this.roof.show(id); const l = this.list, i = l.indexOf(id); void this.roof.photo(l[(i + 1) % l.length]); }); }
  light(on: boolean) { this.dark.value = !on; play("tap"); }
  drag(x: number, y: number) { this.pull = [clamp(x, -1, 1), clamp(y, -1, 1)]; }
  release() { this.pull = [0, 0]; }
  private lean = [0, 0];
  tick(t: number, dt: number) {
    const { roof: r, stage: s } = this; if (this.t < TOUCH) { this.t = Math.min(TOUCH, this.t + dt * 1.15); this.landing.tick(this.t); r.lamps = 1; r.on = r.beamK = ease(this.t, TOUCH - 1.6, TOUCH - .4); if (this.t < TOUCH) { r.tick(t); return; } this.landing.leave(); this.seated.value = true; }
    const tall = s.aspect < .9, k = Landing.seat(tall, s.aspect, s.cssH), o = k[5]!, q = this.q; this.sky = clamp(this.sky + clamp(this.want - this.sky, -dt * .55, dt * .42)); const u = this.sky * this.sky * this.sky * (this.sky * (this.sky * 6 - 15) + 10); this.lean = this.lean.map((v, i) => v + (this.pull[i] - v) * (1 - Math.exp(-dt * 5)));
    q.to.set(...k[1]); q.yaw = k[2] + this.lean[0] * .34 * (1 - u); q.pitch = k[3] + this.lean[1] * .16 * (1 - u); q.dist = k[4]; q.fov = o.fov!; q.sy = o.sy!; q.sx = 0; q.roll = 0; const p = this.p; p.to.copy(q.to); p.to.y += u * 9.4; p.yaw = q.yaw; p.pitch = mix(q.pitch, tall ? -.90 : -.78, u); p.dist = q.dist; p.fov = mix(q.fov, tall ? 62 : 50, u); p.sy = mix(q.sy, 0, u); p.sx = 0; look(s, r.cam, p);
    this.lamps += ((this.dark.value ? .10 : .68) - this.lamps) * (1 - Math.exp(-dt * 3)); r.lamps = this.lamps; r.clear = 1; r.on = r.beamK = 1; r.leader(0); r.tick(t); const l = r.look; l.fade = 1; l.exposure = 1.05 + .15 * u; l.glow = .36 + .16 * u; l.cut = .8; this.wish.tick(t, dt, u);
  }
  before(s: Stage) { if (this.t < TOUCH) this.landing.before(s); else this.roof.before(s); }
}
