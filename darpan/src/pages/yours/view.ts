import { Scene as World, type Texture } from "three";
import type { Film } from "../../story/film";
import { through } from "../../story/film";
import { between, Look, type Act, type Box } from "../../story/look";
import { clamp, ease, mix, smooth } from "../../story/track";
import type { Eye } from "../../story/eye";
import { sheet } from "../../world/frame";
import { HALLS, lacquer, paint } from "../../world/lacquer";
import { guest } from "./become";

/* What one sees while one sets up a hall for somebody: the same hand mirror, the same arches, the same morning as in the film,
   but already with their name, their photos and their last sentence. */
/** name: the hand mirror; hall: the whole hall, for a moment; pics: between the two mirrors, in front of picture number `i`; last: the morning; ask: the question, without an end; dark: the first page */
export type Sight = "name" | "pics" | "last" | "ask" | "dark";
const own = (c: HTMLCanvasElement) => { const t = sheet(c); t.userData = { width: c.width, height: c.height }; return t; };
export class Sample {
  what: Sight = "name"; /** where the picture may be on the screen */ box: Box = [0, .1, 1, .5]; /** in front of which of the five */ i = 0; /** the eye flies through a mirror */ passed: (() => void) | null = null;
  private l = new Look(); private a = new Look(); private on: Sight = "name"; private up = 0; private time = 0; private stale = false; private gone = .5; private speed = 0; private hall: number; private from = -9; private word = ""; private pics: (Texture | null)[] = [null, null, null, null, null]; private great: Texture | null = null; private big: Texture | null = null; private readonly none: Act = { scene: new World(), room: [3, 3, 3, .05] }; private readonly was: number[]; private last = 0;
  constructor(private eye: Eye, private film: Film, hall: number) { this.was = [...film.hall.hall.lamps.on]; this.hall = hall; }
  /** the light writes something else into the glass */
  async name(s: string) { const w = s.trim() || " "; if (w === this.word) return; this.word = w; await this.film.names(undefined, w); }
  /** the same hall in another colour: the hand mirror is put down, so that one can see it */
  colour(n: number) { if (n === this.hall) return; this.hall = n; this.from = this.time; this.stale = true; }
  /** one of the five */
  show(i: number, c: HTMLCanvasElement) { this.pics[i]?.dispose(); this.pics[i] = own(c); const first = this.pics.find((t) => t); if (first) this.film.endless.lend(this.pics.map((t) => t ?? first)); }
  /** what hangs in the great arch: a photo, or both names */
  arch(c: HTMLCanvasElement) { const t = own(c); this.film.lend(t); this.great?.dispose(); this.great = t; }
  /** what hangs between the mirrors without an end */
  sky(c: HTMLCanvasElement) { const t = own(c); if (this.on === "ask") this.film.endless.only(t); this.big?.dispose(); this.big = t; }
  at(_t: number, dt: number): Look {
    const { film: f, l } = this, A = this.eye.aspect, t = this.eye.time, H = f.hall.hall, [x0, y0, x1, y1] = this.box, h = y1 - y0;
    // from one place to another it gets dark for a moment
    if (this.what !== this.on) { this.up -= dt / .22; if (this.up <= 0) { this.on = this.what; this.up = 0; f.endless.only(this.on === "ask" ? this.big : null); if (this.on === "pics") { this.gone = this.i - .1; this.speed = .8; } } } else this.up = Math.min(1, this.up + dt / .55);
    const k = ease.both(clamp(this.up)), w = this.on; for (const [u, v] of [[lacquer.uLac, HALLS[this.hall].wall], [lacquer.uVault, HALLS[this.hall].vault]] as const) { const q = 1 - Math.exp(-dt * 7), p = u.value; p.set(mix(p.x, v[0], q), mix(p.y, v[1], q), mix(p.z, v[2], q)); }
    // the small mirrors see their hall, so they have to look again as soon as it has its new colour
    this.time += dt; if (this.stale && this.time - this.from > .55) { this.stale = false; f.hall.recolour(this.eye); }
    l.clean(); if (w === "name") {
      const q = this.time - this.from; f.low = ease.both(clamp(q / .8)) * (1 - ease.both(clamp((q - 3.0) / 1.1))); through([x0, y0 + h * .01, x1, mix(y1 + h * .46, y1, f.low)]); const o = f.at(0, .67, dt); between(l, o, o, 0);
    } else if (w === "last") { through([x0, y0 + h * .02, x1, y0 + h * .74]); const o = f.at(7, .82, dt); between(l, o, o, 0); f.low = 0; }
    else if (w === "dark") { l.act = this.none; l.shot.fov = 40; l.eye(0, 0, 1).on(0, 0, 0); l.focus = 1; l.soft = 0; l.deep = 1; l.light = 0; l.sway = 0; l.restX = x0 + x1 - 1; l.restY = 1 - 2 * (y0 + h * .80); l.follow = 0; l.hall = .1; }
    else {
      // in front of a picture, and through it to the next one
      const E = f.endless; if (w === "pics") { const to = this.i + .5, was = this.gone; const n = Math.max(1, Math.ceil(dt * 120)), s = dt / n; for (let i = 0; i < n; i++) { this.speed += ((to - this.gone) * 30 - this.speed * 10.5) * s; this.gone += this.speed * s; } if (Math.floor(was + .2) !== Math.floor(this.gone + .2) && Math.abs(this.speed) > .4) this.passed?.(); } else { this.last += dt; const u = this.last / 7, i = Math.floor(u), q = Math.max(0, u - i - .5) / .5; this.gone = 1.5 + i + q * q * q * (q * (q * 6 - 15) + 10); }
      through([x0 + .02, y0 + h * .02, x1 - .02, y1 - h * (w === "ask" ? .10 : .02)]); const o = f.at(6, .5, dt); between(l, o, o, 0); E.gone = this.gone; const z = E.place(), y = 1.36; l.eye(.05 * Math.sin(t * .27), y + .02 * Math.sin(t * .5), z).on(.02 * Math.sin(t * .2), y, z - 3); l.focus = E.fit; l.deep = E.fit * .46;
    }
    through(null); /* her flame waits next to what one looks at, never behind the page */ l.restX = Math.min(l.restX, 2 * x1 - 1 - .08); l.restY = Math.max(l.restY, 1 - 2 * y1 + .10); l.ev *= .02 + .98 * k; l.light *= k; if (w !== "dark") l.burn *= smooth(0, .5, k); else l.burn = k; void A; void this.a; void H; return l;
  }
  close() { const { film: f } = this; f.hand.group.visible = false; through(null); f.low = 0; f.lend(null); f.endless.lend(null); f.endless.only(null); this.pics.forEach((t) => t?.dispose()); this.great?.dispose(); this.big?.dispose(); const mine = guest?.site.hall ?? 0; paint(mine); if (this.hall !== mine || this.stale) f.hall.recolour(this.eye); void f.names(); this.was.forEach((v, i) => { f.hall.hall.lamps.on[i] = v; }); }
}
