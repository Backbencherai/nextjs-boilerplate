import { Vector3 } from "three";
import { clamp, far, line, outCubic, soft, type Cue, type Hold, type Mark, type Part } from "./track";
import type { World } from "./world";

/** the stones in the order we look at them (side 4 is the door) */
const ORDER = [0, 1, 2, 3, 5, 6, 7];
const FIRST = 3.3, TURN = 1.5, STAY = 1.75;
const seen = ORDER.map((_, i) => FIRST + (i === 0 ? 0 : 1.6 + i * (TURN + STAY) + (i > 3 ? 0.7 : 0)));
const ALL = seen[6] + STAY + 0.6;          // all seven stones, in colour
const OUT = ALL + 5.6;                     // the lamps go out
export const FLAME = OUT + 3.9;            // one flame
const TILE = FLAME + 0.9;                  // the walls turn over
const LOOK = TILE + 5.2;                   // into the mirrors that never end
const PICTURE = LOOK + 6.4;                // 22,000 mirrors, one picture
const END = PICTURE + 10.6;

/* The room at the end of the hall: a curtain, seven stones with light in them, then darkness,
   one flame, and 22,000 mirrors. */
export class Dome implements Part {
  readonly id = "dome";
  readonly length = END;
  readonly marks: Mark[] = [{ from: FIRST - 0.2, to: ALL - 0.2, id: "11" }, { from: ALL + 0.4, to: OUT - 0.2, id: "11b" }, { from: TILE + 0.6, to: PICTURE - 0.8, id: "12" }, { from: PICTURE + 2.6, to: END - 1.4, id: "12b" }];
  readonly holds: Hold[] = [{ t: FLAME - 0.05, id: "flame", wait: 9 }];
  readonly cues: Cue[] = [
    { t: 0.1, sound: "whoosh", k: 0.8 }, { t: 0.4, sound: "cloth" }, ...seen.map((t) => ({ t: t - 0.7, sound: "glow", k: 0.7 })), { t: ALL + 0.5, sound: "glow", k: 1 },
    ...ORDER.map((_, i) => ({ t: OUT + 0.15 + i * 0.27, sound: "clunk", k: 0.5 })), { t: OUT + 1.7, sound: "stone", k: 0.5 }, { t: FLAME, sound: "flame" }, { t: TILE + 0.6, sound: "tiles" }, { t: PICTURE + 0.4, sound: "tiles", k: 0.7 }, { t: PICTURE + 4.2, sound: "glow", k: 1 }, { t: END - 1.9, sound: "blow" },
  ];
  private angle = line([[0, 0], [seen[0] + 1.6 + STAY - 0.4, 0], ...ORDER.slice(1).flatMap((j, i): [number, number][] => [[seen[i + 1], j], [seen[i + 1] + STAY, j]]), [ALL + 1.6, 8], [LOOK - 1.6, 8], [LOOK + 0.6, 9], [PICTURE - 2.2, 9.06], [PICTURE, 8], [END, 8]]);
  private back!: (t: number) => number;
  private high!: (t: number) => number;
  private up!: (t: number) => number;
  private fov!: (t: number) => number;
  private sy: number[] = []; private sx: number[] = [];
  private lit = new Float32Array(8);

  constructor(private w: World) { this.plan(); }
  ready() { return this.w.dome.ready; }
  stuck(t: number) { return !this.w.late && t >= END - 0.3; }

  plan() {
    const a = this.w.stage.aspect, tall = a < 0.85, f = tall ? 62 : 50;
    // so far from the wall that a whole stone is on the screen
    const free = this.w.room("11");
    const d = Math.min(6.4, far(2.34 / free.w, 2.95 / free.h, f, a)) - 4.45, wide = tall ? 1.9 : 2.7;
    this.sy = this.marks.map((m) => (tall ? this.w.room(m.id).sy * (m.id === "11" || m.id === "12b" ? 1 : 0.8) : m.id === "11b" ? 0.16 : 0.02)); this.sx = this.marks.map((m) => (tall || m.id === "11b" ? 0 : this.w.room(m.id).sx));
    this.back = line([[0, 7.0], [2.0, 5.2], [FIRST + 0.7, d + 0.35], [FIRST + 3.2, d], [ALL, d], [ALL + 2.4, wide], [OUT, wide + 0.15], [FLAME - 0.8, tall ? 2.2 : 2.5], [FLAME + 2, tall ? 1.9 : 2.2], [LOOK - 1.4, tall ? 2.1 : 2.5], [LOOK + 0.8, -1.5], [PICTURE - 2.0, -2.0], [PICTURE + 0.6, tall ? -0.5 : 0.7], [PICTURE + 6.4, tall ? -0.42 : 0.2], [END, tall ? -0.7 : -0.9]]);
    this.high = line([[0, 1.66], [ALL, 1.66], [ALL + 2.4, 1.75], [OUT + 2, 1.62], [FLAME + 1, 1.5], [LOOK, 1.62], [PICTURE, 1.75], [END, 1.9]]);
    this.up = line([[0, 1.9], [FIRST, 2.42], [ALL, 2.42], [ALL + 2.6, 3.0], [OUT, 2.9], [FLAME - 0.6, 1.55], [TILE + 0.8, 1.7], [TILE + 2.9, 4.1], [LOOK - 1.4, 3.3], [LOOK + 0.8, 1.95], [PICTURE - 2, 1.85], [PICTURE + 0.6, 2.46], [END, 2.46]]);
    this.fov = line([[0, 58], [FIRST, f], [ALL, f], [ALL + 2.4, tall ? 72 : 62], [OUT + 1, tall ? 66 : 54], [FLAME + 1, tall ? 60 : 50], [TILE + 3, tall ? 74 : 64], [LOOK + 0.8, tall ? 64 : 56], [PICTURE - 2, tall ? 66 : 56], [PICTURE + 0.6, tall ? 67 : 50], [END, tall ? 65 : 46]]);
  }

  tick(t: number, dt: number) {
    const { stage, gallery, dome, stand, cups, curtain, wick, title, dust } = this.w, time = stage.time.value;
    const a = this.angle(t) * (Math.PI / 4), dir = new Vector3(Math.sin(a), 0, -Math.cos(a)), m = dome.at, b = this.back(t);
    const texts = this.marks.map((k) => soft(k.from - 0.9, k.from + 0.3, t) * (1 - soft(k.to, k.to + 1, t))), most = (v: number[]) => texts.reduce((a, k, i) => (Math.abs(k * v[i]) > Math.abs(a) ? k * v[i] : a), 0);
    const at = m.clone().addScaledVector(dir, -b), to = m.clone().addScaledVector(dir, 4.3);
    at.y = this.high(t) + Math.sin(time * 1.1) * 0.006; to.y = this.up(t);
    at.x += Math.sin(time * 0.7) * 0.006;
    stage.shoot({ at, to, fov: this.fov(t), shiftX: most(this.sx), shiftY: most(this.sy) });
    stage.mirrorY = 0;

    // the hall stays behind the curtain
    const hall = t < 7;
    gallery.group.visible = hall; title.group.visible = hall && false; dome.group.visible = true;
    const low = 0.5 * (1 - soft(0, 2.4, t)) + 0.05;
    if (hall) { gallery.lamp.fill(low); gallery.pict.fill(0.4 * (1 - soft(0, 2.5, t))); }
    gallery.moon.value = 1.1;
    curtain.mesh.visible = t < OUT + 1;
    curtain.u.uOpen.value = soft(0.1, 2.5, t) * (1 - soft(4.4, 6.6, t));
    curtain.u.uGust.value = 0.7 * soft(0, 0.8, t) * (1 - soft(1.2, 3.4, t));
    curtain.u.uLit.value = low * 1.5; curtain.u.uBehind.value = 0.9 * dome.on[0] ** 2 + 0.4 * (1 - soft(1, 3, t));

    // the stones wake up one after another, then all of them remember their colours
    ORDER.forEach((j, i) => {
      const wake = i === 0 ? soft(0.2, 4.6, t) : soft(seen[i] - 0.9, seen[i] + 1.3, t), rest = i === 0 ? 1 : 1;
      const past = soft(seen[i] + STAY + 0.6, seen[i] + STAY + 2.2, t) * (1 - soft(ALL - 0.4, ALL + 1, t));
      const off = OUT + 0.15 + i * 0.27, out = 1 - soft(off, off + 0.22, t);
      this.lit[j] = wake * rest * (1 - 0.42 * past) * out;
      dome.on[j] = this.lit[j] * (0.985 + 0.015 * Math.sin(time * 9 + j * 2));
      dome.colours[j] = soft(ALL + 0.5 + i * 0.28, ALL + 2.3 + i * 0.28, t);
    });
    dome.sky.value = 0.55 + 0.75 * soft(OUT, OUT + 2, t) - 0.7 * soft(FLAME, FLAME + 2, t);

    // the stand grows out of the star in the floor, and carries one flame
    const s = outCubic(clamp((t - OUT - 1.6) / 1.9)), gone = 1 - soft(END - 2.0, END - 1.3, t);
    stand.visible = s > 0; stand.position.y = (s - 1) * 1.36;
    const burn = soft(FLAME, FLAME + 0.9, t) * gone;
    dome.flame.value.set(0, 1.42 * s + (s - 1) * 0.1, 0);
    dome.flameK.value = burn * (1 + 0.05 * Math.sin(time * 11.3) * Math.sin(time * 6.1) + 0.03 * Math.sin(time * 23));
    dome.turn.value = t < TILE ? 0 : 2.6 + 8.6 * clamp((t - TILE) / 5.4) ** 1.15;
    dome.ring.value = soft(TILE + 1.6, TILE + 4.2, t) * gone;
    cups.visible = t > OUT;
    wick.k[0] = burn; for (let i = 1; i < 9; i++) wick.k[i] = clamp(dome.ring.value * 1.6 - ((i * 5) % 8) * 0.075) * 0.9;
    wick.update();
    // the picture in the mirrors
    dome.mosaic.value = clamp((t - PICTURE - 0.3) / 3.9);
    dome.gather.value = soft(PICTURE + 3.6, PICTURE + 5.4, t);
    stage.post.film.uniforms.uFade.value = 1 - soft(END - 1.1, END - 0.1, t);
    dome.mirrorK.value = 1;
    dust.u.uK.value = 0.8 * (1 - soft(OUT, OUT + 1, t)) + 0.5 * soft(TILE, TILE + 3, t); dust.u.uTorch.value = 0;
    this.w.magic.forEach((k) => k.tick(dt, 0));
    dome.update();
  }

  enter() { this.w.gallery.build.value = 99; }
  leave() { const { stage, dome, curtain, gallery, stand, cups } = this.w; stage.post.film.uniforms.uFade.value = 1; dome.group.visible = stand.visible = cups.visible = false; this.w.wick.k.fill(0); this.w.wick.update(); curtain.u.uOpen.value = 0; gallery.group.visible = true; }
}
