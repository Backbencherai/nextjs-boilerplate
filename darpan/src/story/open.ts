import { Vector3 } from "three";
import type { Film } from "./film";
import { Look } from "./look";
import { clamp, ease, mix, smooth } from "./track";

/* The start. A flame in the dark, then one mirror that sees it, then all of them. Seconds since the match was struck. */
export const OPEN = 24.0;
/** the first mirror, the hall is there, the lamps burn, the mirrors turn, the picture is whole */
export const FIRST = 2.3, WAVE = 3.9, HERE = 10.4, LAMPS = 9.2, TURN = 11.8, WHOLE = 15.8;
export class Start {
  /** the first mirror that sees her */ private readonly one: Vector3;
  constructor(readonly film: Film) { const A = film.eye.aspect; this.one = film.hall.hall.mirror.aim(Math.min(.30, .42 * A), 1.67, new Vector3(0, 1.47, 1.13), new Vector3(0, 1.42, 1.75)); }
  at(q: number, l: Look): Look {
    const F = this.film, H = F.hall.hall, A = F.eye.aspect; F.whole(l.clean()); if (F.hand) F.hand.group.visible = false; const { at, to } = l.shot, far = at.z;
    // it begins right in front of the wall and steps back while the hall grows around it
    const back = ease.both(clamp((q - WAVE - .1) / 8.0)), z = mix(1.75, far, back); at.z = z; at.y = to.y = mix(1.42, at.y, back); l.shot.shiftY *= smooth(.1, 1, back); l.sharp(mix(.24, .12, back)); l.deep = Math.max(.55, z - 1.15); l.soft = mix(.9, .5, back);
    // one mirror sees her first, up there on the right. Then it is told from one to the next
    const run = clamp((q - WAVE) / (HERE - WAVE)), one = ease.out(clamp((q - FIRST) / .9)); const soft = mix(.035, .75, clamp(run * 3)); H.come(q < FIRST ? 0 : soft * one + 9.2 * run ** 2.2, soft, mix(.10, .6, run), this.one.x, this.one.y); l.seen = mix(.03, 1, smooth(.1, .8, run));
    H.lamps.on.forEach((_, i) => { const d = Math.abs(i - 4), k = clamp((q - LAMPS - d * .34) / .55); H.lamps.on[i] = k <= 0 ? 0 : ease.out(k) * (1 + .5 * Math.sin(k * Math.PI)); });
    const m = H.mirror.u, turn = clamp((q - TURN) / (WHOLE - TURN)); m.uTurn.value.set(.06, 1.42, mix(-.3, 3.5, ease.both(turn) ** .9), 1.0); m.uSet.value.set(.30, .30, m.uSet.value.z, 1);
    // the flame stays where it was struck until there is something to see behind it
    const go = ease.both(clamp((q - 9.6) / 2.4)); l.restX *= go; l.restY = mix(A < .9 ? .05 : .05, l.restY, go); l.light = mix(.55, .8, back) * smooth(.2, 1.4, q); l.hall = smooth(3, 9, q); const flash = smooth(WHOLE - 1.0, WHOLE - .2, q) * (1 - smooth(WHOLE, WHOLE + 1.8, q)); l.glow += .10 * flash; l.ev *= 1 + .16 * flash; return l;
  }
}
