import type { Film } from "./film";
import { free } from "./film";
import { between, Look } from "./look";
import { clamp, ease, mix, smooth, track } from "./track";

/* The start: a night, a leaf, nothing on it. Then the air gives back what it has kept. Seconds since the glass was wiped. */
export const OPEN = 23.2;
/** the letters let go, the big drop begins, the sun is there, the photo appears */
export const RUN = 14.3, SWELL = 15.9, SUN = 19.0, FACE = 19.5;
export class Start {
  private a = new Look(); private b = new Look();
  private c = new Look();
  constructor(readonly film: Film) {}
  at(q: number, l: Look, aspect: number): Look {
    const F = this.film, t = F.air.time, d = F.dew.u, wide = aspect >= 1.2, W = this.a.clean(), C = this.b.clean(); l.clean(); F.show("leaf", "dew", ...(q > SWELL ? (["big"] as const) : [])); F.side = wide ? "left" : "below"; const box = free(aspect, F.side), sw = clamp((q - SWELL) / 3.2), size = .07 * ease.both(sw) ** .8;
    F.hang(t, 1, .02 * sw); d.uNight.value = clamp((q - 3.7) / 7.0) ** .92; d.uRun.value = q > RUN ? q - RUN : -1; F.leaf.own.uMist.value = mix(.0, .45, smooth(3.6, 9, q)); const sweep = smooth(10.9, 13.9, q); d.uShine.value.set(mix(4.6, 1.5, smooth(12, 15, q)), mix(-.8, .8, sweep), q > 10.6 && q < 14.2 ? 1.6 : 0);
    // the whole leaf, slowly nearer
    F.whole(W, aspect, box, mix(1.10, .97, ease.both(q / 14)));
    // behind the misted glass every screen sees the same picture (public/first.webp); from there it goes to its own place
    const own = ease.both(clamp((q - .3) / 3.4)); if (own < 1) { const O = this.c.clean(); O.shot.at.set(0, -.06, 3.97); O.shot.to.set(0, -.06, 0); O.shot.shiftY = .24; O.sharp(); between(W, O, copy(W, W), own); }
    if (q < SWELL + .4) {
      // close over the leaf, while they grow
      const go = ease.both(clamp((q - 4.0) / 1.9)) * (1 - ease.both(clamp((q - 8.5) / 1.9))); between(l, W, W, 0); if (go > 0) { const M = C, [ex, ey, ez, tx, ty] = GLIDE(q); M.shot.at.set(ex, ey, ez); M.shot.to.set(tx, ty, F.leaf.z(tx, .5 - ty)); M.shot.fov = 32; M.shot.shiftX = 0; M.shot.shiftY = wide ? 0 : .12; M.sharp(); M.soft = 1.1; between(l, W, M, go); l.sharp(); l.shot.roll = .10 * go * Math.sin((q - 4) * .5); C.clean(); }
    }
    // down to the tip, where all of it comes together
    if (q > RUN + .5) { const at = F.tip(size, 1, 1), k = ease.both(clamp((q - RUN - .5) / 3.4)); F.close(C, aspect, at, box, mix(1.5, 1, k)); const m = q < SWELL ? .3 : 1; void m; between(l, l.shot.fov ? copy(W, l) : W, C, k); l.sharp(-.03 * k); F.big.u.uPic.value.set(smooth(FACE, FACE + 2.0, q), mix(1.35, 1, smooth(FACE, FACE + 2.6, q)), 0, 1); }
    F.light(l, smooth(12.0, 15.2, q), smooth(15.8, SUN + .6, q)); // the moon stands behind the leaf and goes down; the sun comes up behind the drop
    const up = ease.out(clamp((q - 15.4) / 7.4), 1.6), late = smooth(13.6, 15.2, q); l.lamp = 1; l.lampX = mix(.163 / aspect, mix(mix(.30, .22, clamp(q / 14)), mix(-.10, wide ? -.05 : .34, up), late) + (wide ? .40 : 0), own); l.lampY = mix(mix(.62, .28, clamp(q / 14)), mix(-.95, .30, up), late); const flash = smooth(SUN - 1.3, SUN, q) * (1 - smooth(SUN + .1, SUN + 1.7, q)); l.glow = .10 + .20 * flash; l.sun = 1 + 1.6 * flash; l.ev *= 1 + .22 * flash; return l;
  }
}
const KEEP = new Look(); const copy = (_: Look, l: Look) => between(KEEP, l, l, 0);
/** the way of the eye over the leaf: where it is, where it looks */
const GLIDE = track([[4.0, -.20, .24, .70, -.17, .33], [6.2, -.10, .20, .52, -.08, .27], [8.4, .12, .18, .56, .10, .235], [10.4, .16, .16, .70, .08, .21]]);
