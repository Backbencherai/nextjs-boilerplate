import { STEP, type Road } from "../act/road";
import type { Air } from "../story/air";
import { ray } from "../story/finger";
import type { Film } from "../story/film";
import { Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import type { Free4, Home } from "./home";

/* The street with every language once more. This time she is the wave: one tile at a time, or as fast as her finger runs.
   A few steps ahead of her the next one falls, and the one she looks at has just come to rest. */
const LIE = 4.1, WIDE = .2, SEEN = .19, FOV = 44, TAN = Math.tan(FOV * Math.PI / 360), FAST = 38;
export class Street {
  /** which one lies in front of her */ pos: number; goal: number; free: Free4 = [84, 250, 0, 0]; private fr: Free4 | null = null; private v = 0; private cam: number; private quick = 0; private held = false; private from = 0; private l = new Look(); private nod = 0; private nodV = 0; private f = 0; private heard = -99;
  /** the wave has come to another one. fast: they rattle, nobody can count them */ passed: (k: number, up: boolean, fast: boolean) => void = () => {}; private was: number; readonly many: number;
  constructor(readonly air: Air, readonly home: Home, readonly film: Film, readonly road: Road, n: number) { this.many = road.count; this.pos = this.goal = this.was = clamp(n, 0, this.many - 1); this.cam = this.pos - 1.2; this.pos = Math.max(-1, this.pos - 1.6); this.was = n - 1; this.f = this.path(this.cam)[2]; road.tiles.visible = true; }
  private path(k: number) { return this.road.path.at(k * STEP); }
  to(k: number) { this.goal = clamp(Math.round(k), 0, this.many - 1); }
  /** a finger runs along the street: parts of the screen */
  pull(d: number) { if (!this.held) { this.held = true; this.from = this.pos; } this.goal = clamp(this.from + d * 11, -.4, this.many - .6); }
  let(v: number) { if (!this.held) return; this.held = false; const far = this.goal - this.from, k = Math.round(this.goal + clamp(v * 2.4, -14, 14)); this.to(Math.abs(far) > .22 && k === Math.round(this.from) ? k + Math.sign(far) : k); }
  /** it nods while it speaks */
  speak(v = 1) { this.nodV -= 5.5 * v; }
  under(x: number, y: number) { return this.road.under(ray(this.air.cam, x, y)); }
  get now() { return clamp(Math.round(this.goal), 0, this.many - 1); }
  at(t: number, dt: number): Look {
    const l = this.l.clean(), S = this.air.stage, R = this.road; this.home.light(l, dt); for (const q of this.air.ground.u.uFeet2.value) q.y = 0; if (!this.fr) this.fr = [...this.free]; const slow = 1 - Math.exp(-dt * 6); this.free.forEach((q, i) => { this.fr![i] += (q - this.fr![i]) * slow; });
    // she only says where to; the tiles need their time
    const w = this.held ? 26 : 11.5; this.v = clamp(this.v + ((this.goal - this.pos) * w * w - 2 * w * this.v) * dt, -FAST, FAST); this.pos += this.v * dt; if (Math.abs(this.goal - this.pos) < 4e-4 && Math.abs(this.v) < .004) { this.pos = this.goal; this.v = 0; }
    const run = Math.abs(this.v), a = Math.floor(this.was + 1e-3), b = Math.floor(this.pos + 1e-3); if (a !== b && (run < 9 || t - this.heard > .5)) { this.heard = t; this.passed(clamp(b, 0, this.many - 1), b < a, run > 9); } this.was = this.pos; this.film.rattle += ((run > 5 ? clamp((run - 5) / 17) : 0) - this.film.rattle) * (1 - Math.exp(-dt * 12));
    this.nodV += (-this.nod * 420 - this.nodV * 13) * dt; this.nod += this.nodV * dt; R.n = this.pos + LIE; R.tiles.u.uWave.value = R.n; R.tiles.u.uStar.value.set(this.pos, .34 + clamp(-this.nod * 3, -.2, .9), .66); R.tiles.visible = true;
    // the eye comes after them, and goes up when they run
    this.cam += (this.pos - this.cam) * (1 - Math.exp(-dt * (run > 9 ? 4.2 : 6.5))); this.quick += (smooth(4, 26, run) - this.quick) * (1 - Math.exp(-dt * 3)); const q = this.quick, p = this.path(this.cam), ahead = this.path(this.cam + 1.6)[2]; this.f += (mix(p[2], ahead, .5) - this.f) * (1 - Math.exp(-dt * 5));
    const f = this.fr, bw = 1 - (f[2] + f[3]) / S.cssW, bh = 1 - (f[0] + f[1]) / S.cssH, d = Math.max(WIDE / (2 * TAN * S.aspect * bw * .54), SEEN / (2 * TAN * bh * .36), .5) * (1 + .75 * q) * (1 + this.nod * .10), el = mix(S.aspect > 1.1 ? 30 : 33, S.aspect > 1.1 ? 29 : 33, q) * Math.PI / 180, y = .165, s = l.shot, h = [Math.sin(this.f), -Math.cos(this.f)], x = p[0] + Math.sin(p[2]) * .25, z = p[1] - Math.cos(p[2]) * .25;
    s.fov = FOV; s.near = .05; s.to.set(x, y, z); s.at.set(x - h[0] * Math.cos(el) * d, y + Math.sin(el) * d, z - h[1] * Math.cos(el) * d); s.shiftX = (f[2] - f[3]) / S.cssW; s.shiftY = (f[1] - f[0]) / S.cssH; l.focus = d; l.soft = .10 * (1 - q); l.blur = .022; l.mid.set(x + h[0] * .7, .1, z + h[1] * .7); l.reach = 2.4; l.wide = 2.4; l.deep = 20; l.wet = 1.1; l.mirror = 1; l.sway = .035; l.air = .35; return l;
  }
  close() { this.road.tiles.visible = false; this.road.tiles.u.uStar.value.set(-9, 0, 1); this.film.rattle = 0; }
}
