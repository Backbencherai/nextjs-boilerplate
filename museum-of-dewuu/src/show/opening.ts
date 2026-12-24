import { Raycaster, Vector2, Vector3 } from "three";
import { dark } from "../content";
import { BAYS } from "../rooms/gallery";
import { clamp, far, outCubic, soft, track, type Cue, type Hold, type Key, type Mark, type Part } from "./track";
import type { World } from "./world";

export const RISE = 10.4;      // here the palace begins to come out of the water
export const OPENING = RISE + 13.6;

/* The opening: a small light in the dark finds golden letters, then a palace rises out of the
   water around them, its lamps go on one after another, the pictures fly in, and we walk
   through the letter U into the museum. */
export class Opening implements Part {
  readonly id = "opening";
  readonly length = OPENING;
  readonly marks: Mark[] = [...dark.map((_, i) => ({ from: 0.7 + i * 2.45, to: i < dark.length - 1 ? 0.7 + (i + 1) * 2.45 - 0.35 : RISE + 0.1, id: `dark${i}` })), { from: RISE + 6.5, to: RISE + 9.6, id: "name" }];
  readonly holds: Hold[] = [];
  readonly cues: Cue[] = [
    { t: 0.2, sound: "breath" }, { t: RISE - 0.5, sound: "rumble" }, ...Array.from({ length: 5 }, (_, i) => ({ t: RISE + 0.5 + i * 0.45, sound: "stone", k: 1 - i * 0.15 })),
    ...Array.from({ length: BAYS }, (_, i) => ({ t: this.on(i), sound: "clunk", k: 1 / (1 + i * 0.35) })), { t: RISE + 4.5, sound: "chain" }, { t: RISE + 4.9, sound: "whoosh" },
    ...Array.from({ length: BAYS }, (_, i) => ({ t: this.lands(i, 0), sound: "thunk", k: 1 / (1 + i * 0.3) })), { t: RISE + 6.4, sound: "glow", k: 1 }, { t: RISE + 6.9, sound: "spangles" }, { t: RISE + 9.9, sound: "whoosh", k: 0.6 },
  ];
  private move!: ReturnType<typeof track>;
  private aspect = 0;
  private pointer: Vector2 | null = null;
  private aim = new Vector3(-1.9, 0.6, 0.17);
  private ray = new Raycaster();
  private last = -9;
  /** how tall the letters are, compared with ours */
  private big = 1;

  constructor(private w: World) {}

  /** she holds the light: where her finger is, from -1 to 1 */
  point(x: number, y: number) { this.pointer = new Vector2(x, y); this.last = this.w.stage.time.value; }

  private on(i: number) { return RISE + 3.7 + i * 0.24; }
  private lands(bay: number, k: number) { return RISE + 4.8 + bay * 0.17 + k * 0.08 + 2.3; }

  /** the camera depends on the shape of the screen */
  plan() {
    const a = this.w.stage.aspect, tall = a < 0.85, word = this.w.title.word;
    this.aspect = a;
    const zc = tall ? 2.0 : 1.75, fd = tall ? 50 : 44, D = clamp(far(word.width * 1.12, 3.2, 58, a), tall ? 7.6 : 5.9, 14);
    const g = [...word.gaps].sort((p, q) => q.w - Math.abs(q.x) * 0.02 - p.w + Math.abs(p.x) * 0.02)[0] ?? null;
    // short names have taller letters: then everything in the dark is further away
    const e = word.width / 2 - 0.45, h = word.height, k = (this.big = clamp(h / 0.97, 0.76, 1.47));
    // through the letter if it is open at the top, otherwise over it
    const gx = g && g.w > 0.2 ? g.x : 0, gy = g && g.w > 0.2 ? h * 0.78 : h + 0.5;
    const keys: Key[] = [
      { t: 0, at: [-e - 0.25, 1.05 * k, zc * k + 0.35], to: [-e + 0.05, 0.62 * k, 0], fov: fd, roll: 0.06 },
      { t: 2.6, at: [-e * 0.62, 0.82 * k, zc * k], to: [-e * 0.5, 0.56 * k, 0], fov: fd, roll: 0.02 },
      { t: 5.4, at: [-0.05, 1.02 * k, zc * k - 0.06], to: [e * 0.08, 0.54 * k, 0], fov: fd, roll: -0.03 },
      { t: 8, at: [e * 0.62, 0.74 * k, zc * k], to: [e * 0.64, 0.56 * k, 0], fov: fd, roll: 0.02 },
      { t: RISE, at: [e * 0.8, 0.9 * k, zc * k + 0.15], to: [e * 0.74, 0.58 * k, 0], fov: fd },
      { t: RISE + 2.2, at: [e * 0.4, 1.2, 4.9], to: [e * 0.2, 1.25, -1.5], fov: 55 },
      { t: RISE + 5.7, at: [0, 1.6, D], to: [0, 1.95, -6], fov: 58 },
      { t: RISE + 9.4, at: [0, 1.58, D - 0.7], to: [0, 1.9, -6], fov: 58 },
      { t: RISE + 11.9, at: [gx, gy + 0.05, 1.5], to: [gx, gy - 0.05, -3], fov: 60 },
      { t: RISE + 12.45, at: [gx, gy, -0.2], to: [gx * 0.85, gy + 0.15, -4], fov: 60 },
      { t: OPENING, at: [0.2, 1.62, -1.35], to: [-1.4, 1.95, -4.6], fov: 58 },
    ];
    this.move = track(keys);
  }

  /** without the palace the light in the dark goes on for a while */
  stuck(t: number) { return !this.w.ready && t >= RISE - 0.7; }

  tick(t: number, dt: number) {
    const { gallery, title, stage, dust, hung } = this.w;
    if (Math.abs(this.aspect - stage.aspect) > 0.001) this.plan();
    const r = t - RISE;
    const shot = this.move(Math.min(t, OPENING));
    // a breath of movement while we wait
    if (t < RISE) { shot.at.x += Math.sin(stage.time.value * 0.5) * 0.03; shot.at.y += Math.sin(stage.time.value * 0.7) * 0.02; }
    stage.shoot(shot);

    // the light in her hand; by itself it wanders over the letters
    const w = stage.time.value, auto = new Vector3(shot.to.x + Math.sin(w * 1.25) * 0.52, (0.55 + Math.sin(w * 1.9 + 1) * 0.36) * this.big, 0.17);
    if (this.pointer && stage.time.value - this.last < 2.2) {
      this.ray.setFromCamera(this.pointer, stage.cam);
      const o = this.ray.ray, k = (0.17 - o.origin.z) / o.direction.z;
      if (k > 0) auto.copy(o.origin).addScaledVector(o.direction, Math.min(k, 9));
      auto.y = clamp(auto.y, 0, 1.6);
    }
    this.aim.lerp(auto, 1 - Math.exp(-dt * 7));
    title.torch.aim.copy(this.aim);
    title.torch.light.set(this.aim.x + Math.sin(w * 0.8) * 0.45, this.aim.y * 0.6 + 0.85 * this.big, 1.45 * this.big);
    dust.u.uLight.value.copy(title.torch.light); dust.u.uAim.value.copy(this.aim);
    const torch = (0.5 + 0.5 * this.big) * soft(0.3, 1.6, t) * (1 - 0.75 * soft(RISE + 1.5, RISE + 3, t)) * (1 - soft(RISE + 3.6, RISE + 4.4, t));
    title.torch.k.value = torch * (1 + 0.05 * Math.sin(w * 13) * Math.sin(w * 7.7));
    dust.u.uTorch.value = torch;

    // the palace
    gallery.build.value = r < 0 ? 0 : r < 8.6 ? r : 99;
    const name = soft(6.0, 7.4, r) * (1 - soft(10.4, 12.4, r));
    gallery.moon.value = soft(0.4, 3, r) * (1 + 0.5 * soft(6, 7.4, r));
    title.under.value = soft(0, 0.7, r) * (1 - soft(1.4, 4, r)) * 1.2 + 0.55 * name;
    for (let i = 0; i < BAYS; i++) {
      const on = t - this.on(i), d = clamp((t - (this.on(i) - 1.0)) / 0.95);
      // down on its chain, a small bounce at the end
      gallery.drop[i] = d <= 0 ? 0 : outCubic(d);
      gallery.swing[i] = d <= 0 ? 0 : 0.004 + 0.05 * Math.exp(-Math.max(0, on + 0.1) * 0.9);
      // a lamp that has not burned for a while does not start at once
      gallery.lamp[i] = on < 0 ? 0 : on < 0.09 ? 0.75 : on < 0.17 ? 0.2 : 0.2 + 0.8 * soft(0.17, 0.75, on) + 0.12 * Math.exp(-Math.pow((on - 0.8) * 4, 2));
      gallery.lamp[i] *= 1 - 0.52 * soft(6.2 + i * 0.08, 7.6 + i * 0.08, r);
    }
    gallery.lamp[BAYS] = gallery.lamp[BAYS + 1] = gallery.lamp[BAYS - 1];
    title.lit.value = gallery.lamp[0] * (1 + 1.5 * name);
    title.hang(outCubic(clamp((r - 4.3) / 1.2)), stage.time.value);
    const run = clamp((r - 6.7) / 1.7); title.sweep.value = run > 0 && run < 1 ? (run - 0.5) * (title.word.width + 5) : -99;
    gallery.shade.value[0] = title.word.width / 2; gallery.shade.value[2] = soft(3, 4.5, r);

    // the pictures fly in and hang themselves
    for (const { works } of hung) works.forEach((k, j) => { const on = t - this.lands(k.hang.bay, j); k.fly = clamp((on + 2.3) / 2.3); k.fresh = 1 - soft(0.5, 1.5, on); });
    for (let i = 0; i < BAYS; i++) gallery.pict[i] = 0.9 * soft(-2.4, -2, t - this.lands(i, 0)) * (1 - 0.5 * soft(0, 1, t - this.lands(i, 0)));
    dust.u.uK.value = soft(5, 8, r) * 0.8;
  }

  enter() { const { gallery, title, curtain, dome, lake, empty, stage } = this.w; gallery.group.visible = title.group.visible = true; curtain.mesh.visible = dome.group.visible = lake.group.visible = empty.group.visible = false; stage.mirrorY = 0; stage.post.film.uniforms.uFade.value = 1; }
  leave() { this.w.gallery.build.value = 99; this.w.title.sweep.value = -99; }
}
