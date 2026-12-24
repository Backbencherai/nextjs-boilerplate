import { Raycaster, Vector2, Vector3 } from "three";
import { FRAME, HOLE } from "../rooms/empty";
import { clamp, far, mix, soft, track, type Cue, type Hold, type Key, type Mark, type Part } from "./track";
import type { World } from "./world";

export const PULL = 3.9;                   // the cloth
const DAWN = PULL + 5.6;                   // light behind the empty frame
const OUT = DAWN + 3.6;                    // we go through it
const LANE = 21;                           // past thirty lanterns
export const WISH = OUT + LANE + 0.6;      // her own lantern
const RISE = WISH + 3.4;                   // and then all of them
const DONE = RISE + 10.2;
const END = DONE + 11;
const END_Z = -40, STEP = 1.22;

/* The end of the evening: a frame under a cloth, nothing in it yet, a lake behind it,
   our photos on lanterns, and 22,000 lights that become one heart. */
export class Night implements Part {
  readonly id = "night";
  readonly length = END;
  readonly marks: Mark[] = [{ from: 1.5, to: PULL + 0.1, id: "13" }, { from: PULL + 1.7, to: DAWN + 0.6, id: "13b" }, { from: OUT + 1.4, to: OUT + 8.2, id: "14" }, { from: DONE - 2.2, to: DONE + 3.6, id: "14b" }, { from: DONE + 4.6, to: END + 9e9, id: "end" }];
  readonly holds: Hold[] = [{ t: PULL - 0.05, id: "cloth", wait: 8 }, { t: WISH, id: "wish", wait: 20 }];
  readonly cues: Cue[] = [{ t: 0.9, sound: "clunk" }, { t: PULL, sound: "cloth" }, { t: DAWN, sound: "glow" }, { t: OUT - 1.2, sound: "whoosh", k: 0.8 }, { t: OUT + 0.4, sound: "water" }, { t: WISH + 0.4, sound: "flame", k: 0.6 }, { t: RISE + 0.6, sound: "rise" }, { t: DONE - 0.4, sound: "heart" }, { t: DONE + 1.2, sound: "heart" }, { t: DONE + 2.8, sound: "heart" }];
  private move!: ReturnType<typeof track>;
  private z!: (t: number) => number;
  private aspect = 0;
  private ray = new Raycaster();
  private from: Vector3 | null = null;
  private tall = true;
  /** 1 when the page with the map lies below: then the whole picture moves up and leaves room for the words */
  home = 0;
  private up = 0;

  constructor(private w: World) { this.plan(); }

  ready() { return this.w.late; }

  plan() {
    const { stage, lake } = this.w, a = stage.aspect, tall = (this.tall = a < 0.85), f = tall ? 58 : 48;
    this.aspect = a;
    const free = this.w.room("13", "13b"), { sx, sy } = free;
    const d = clamp(far((FRAME.w * 1.04) / free.w, FRAME.h / (free.h * 0.97), f, a), 3.4, 7.4), y = tall ? 1.7 : 1.78;
    const keys: Key[] = [
      { t: 0, at: [0.5, y, d + 0.7], to: [0, FRAME.y, 0], fov: f, sx, sy },
      { t: PULL - 0.6, at: [0.25, y, d], to: [0, FRAME.y, 0], fov: f, sx, sy },
      { t: PULL + 2.4, at: [0.05, y, d - 0.1], to: [0, FRAME.y, 0], fov: f, sx, sy },
      { t: DAWN + 0.4, at: [-0.2, y, d - 0.35], to: [0, FRAME.y - 0.05, 0], fov: f, sx, sy },
      { t: DAWN + 1.5, at: [-0.06, HOLE.y, d * 0.72], to: [HOLE.x, HOLE.y, -1], fov: 57, sx: 0, sy: 0 },
      { t: OUT, at: [HOLE.x, HOLE.y, 0], to: [HOLE.x, HOLE.y + 0.05, -6], fov: 60 },
    ];
    this.move = track(keys);
    // softly away from the frame, then an even glide, then rest
    const n = 60, zs = [0]; let v = 0; for (let i = 1; i <= n; i++) { const u = i / n; v += (0.55 + 0.45 * soft(0, 0.16, u)) * (1 - soft(0.86, 1, u)) ; zs.push(v); }
    this.z = (t) => { const u = clamp((t - OUT) / LANE) * n, i = Math.min(n - 1, Math.floor(u)); return (END_Z * mix(zs[i], zs[i + 1], u - i)) / v; };
    if (!lake.count) return;
    const { at, way, count, u } = lake;
    for (let i = 0; i < count; i++) {
      const s = i % 2 ? 1 : -1, r = (i * 0.618) % 1, q = (i * 0.383) % 1;
      at.setXYZW(i, s * (tall ? 0.80 + 0.06 * r : 1.55 + 0.75 * r), 0, -5.6 - i * STEP, i);
      way.setXYZW(i, r, tall ? 0.92 : 1.12, 0, [0.16, 0.34, -0.12, 0.42, 0.02, 0.26][Math.floor(q * 6)]);
    }
    u.uTall.value = tall ? 1 : 0;
    u.uR.value = tall ? clamp(0.255 * 52 * (a / 0.46) * 0.84, 9, 15) : 15; u.uAt.value.set(tall ? 1.2 : 0, tall ? 19.0 : 21.5, END_Z - 52);   // on a phone the moon rests between the two halves
    u.uAside.value = tall ? 1 : 0.6;
  }

  /** her finger on the cloth (x, y from -1 to 1) */
  grab(x: number, y: number) { const p = this.on(x, y); this.from = this.w.empty.cloth.grab(p) ? p : null; return !!this.from; }
  /** true when it comes off */
  drag(x: number, y: number) { const h = this.w.empty.cloth.hand; if (!h || !this.from) return false; h.to.copy(this.on(x, y)); return h.to.distanceTo(this.from) > 0.62; }
  let() { this.w.empty.cloth.hand = null; this.from = null; }
  private on(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), this.w.stage.cam); const { origin: o, direction: d } = this.ray.ray; return o.clone().addScaledVector(d, (0.42 - o.z) / d.z); }

  tick(t: number, dt: number) {
    const { stage, empty, lake, dust } = this.w, time = stage.time.value, { u } = lake;
    if (Math.abs(this.aspect - stage.aspect) > 0.001) this.plan();
    empty.group.visible = t < OUT + 0.15; lake.group.visible = true;
    const cam = { at: new Vector3(), to: new Vector3(), fov: 60, shiftX: 0, shiftY: 0 };
    if (t < OUT) { const s = this.move(t); cam.at.copy(s.at); cam.to.copy(s.to); cam.fov = s.fov; cam.shiftX = s.shiftX ?? 0; cam.shiftY = s.shiftY ?? 0; }
    else {
      const z = this.z(t), look = soft(WISH + 1.6, RISE + 4.6, t), y = mix(HOLE.y, 2.5, soft(OUT, OUT + 9, t)) + 0.5 * look;
      const far_ = u.uAt.value, first = soft(OUT, OUT + 2, t);
      cam.at.set(HOLE.x * (1 - first) + Math.sin(time * 0.23) * 0.10 * first, y + Math.sin(time * 0.9) * 0.025 * first, z);
      cam.to.set(Math.sin(time * 0.19) * 0.25 * first, mix(mix(HOLE.y + 0.05, y + 0.5, first), mix(y + 0.5, far_.y * (this.tall ? 0.72 : 0.80), 1), look), mix(z - 6, far_.z, look));
      cam.fov = mix(60, this.tall ? 60 : 56, look);
    }
    // on a phone that lies on its side her lantern makes room for the paper she writes on
    if (!this.tall && stage.cssH <= 480) cam.shiftX -= 0.36 * soft(WISH - 2.4, WISH - 0.8, t) * (1 - soft(WISH + 0.7, WISH + 2.8, t));
    this.up += (this.home - this.up) * (1 - Math.exp(-dt * 1.7)); cam.shiftY += this.up * (this.tall ? 0.25 : 0.36);
    cam.at.x += Math.sin(time * 0.7) * 0.006; cam.at.y += Math.sin(time * 1.1) * 0.006;
    stage.mirrorY = 0;
    if (t < OUT + 1.2) stage.sway.multiplyScalar(t < DAWN ? 1 : 1 - soft(DAWN, OUT - 1, t) + soft(OUT + 0.4, OUT + 1.2, t));   // nobody bumps into the frame
    stage.shoot(cam);

    // the lamp clicks on, the cloth falls
    const on = t - 0.9;
    empty.lamp.value = (on < 0 ? 0.012 : on < 0.09 ? 0.7 : on < 0.17 ? 0.25 : 0.25 + 0.75 * soft(0.17, 0.6, on)) * (1 - 0.72 * soft(DAWN, OUT - 0.4, t));
    u.uLamp.value = empty.lamp.value; empty.dawn.value = soft(DAWN - 0.6, DAWN + 2.2, t);
    if (t >= PULL) empty.cloth.pull(t - PULL); else if (t < PULL - 0.2) empty.cloth.reset();
    if (empty.group.visible) empty.cloth.move(dt);

    // the lake wakes up
    u.uDawn.value = soft(DAWN - 0.4, DAWN + 3.0, t); u.uGo.value = soft(DAWN + 0.6, DAWN + 3.2, t);
    u.uLit.value = 1.35 * soft(DAWN + 0.4, OUT + 13, t);
    const beat = (time * 0.92) % 1, pulse = Math.exp(-beat * 9) + 0.7 * Math.exp(-Math.max(0, beat - 0.24) * 11) * (beat > 0.24 ? 1 : 0);
    u.uLift.value = clamp((t - RISE) / 9.4); u.uBeat.value = pulse * soft(DONE - 1, DONE, t);
    // the lanterns with our photos go up too, once we are past them
    if (lake.count) {
      const { at, way, count } = lake, y = mix(HOLE.y, 2.5, soft(OUT, OUT + 9, t));
      for (let i = 0; i < count; i++) { const zi = -5.6 - i * STEP, mid = mix(HOLE.y, 2.5, soft(0, 9, (-zi / -END_Z) * LANE * 0.95)); at.setY(i, mid + (this.tall ? 0.12 : 0) + soft(WISH + 1, RISE + 9, t) * (9 + (i % 5) * 2)); }
      const w = t - WISH + 2.3, up = soft(RISE - 0.6, RISE + 6.4, t), a = u.uAt.value;
      at.setXYZW(count, mix(0, a.x, up), mix(mix(0.2, y + 0.30, soft(0.1, 1.9, w)), a.y, up * up), mix(END_Z - (this.tall ? 3.7 : 3.5), a.z, up), count);
      way.setXYZW(count, 0.31, w > 0 ? mix(0.92, 1.6, up) : 0, 0.02, 0);
      at.needsUpdate = way.needsUpdate = true;
    }
    lake.update();
    dust.u.uK.value = 0.7 * empty.lamp.value * (t < OUT ? 1 : 0); dust.u.uTorch.value = 0;
    stage.post.film.uniforms.uFade.value = soft(0, 0.7, t);
    stage.post.film.uniforms.uGlow.value = mix(0.32, 0.46, soft(DAWN, OUT, t));
  }

  enter() { const { gallery, title, curtain, dome, stage } = this.w; gallery.group.visible = title.group.visible = curtain.mesh.visible = dome.group.visible = false; stage.mirrorY = 0; }
  leave() { const { gallery, title, empty, lake, stage } = this.w; empty.group.visible = lake.group.visible = false; gallery.group.visible = title.group.visible = true; stage.post.film.uniforms.uFade.value = 1; stage.post.film.uniforms.uGlow.value = 0.32; empty.cloth.reset(); }
}
