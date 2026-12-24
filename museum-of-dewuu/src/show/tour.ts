import { clamp, far, soft, track, type Cue, type Hold, type Key, type Mark, type Part } from "./track";
import type { World } from "./world";

/** one place where the walk stops: from arriving to leaving */
export type Stop = { from: number; to: number; bay: number; box: [number, number, number, number] };

const WALK = 2.7, LOOK = 4.9;

/* The walk down the long gallery. It is a camera move over time; she can let it run, or push it
   forwards and backwards with her finger. */
export class Tour implements Part {
  readonly id = "tour";
  length = 0;
  readonly marks: Mark[] = [];
  readonly holds: Hold[] = [];
  readonly cues: Cue[] = [];
  readonly stops: Stop[] = [];
  private move!: ReturnType<typeof track>;
  private aspect = 0;
  private wrongAt = -1;
  dim = 0.48;

  constructor(private w: World) { this.plan(); }

  ready() { return this.w.ready; }
  /** nobody walks on before the next room is there */
  stuck(t: number) { return !(this.w.short ? this.w.late : this.w.dome.ready) && t >= this.length - 1.2; }

  /** where to stand depends on the shape of the screen */
  plan() {
    const { stage, gallery, hung } = this.w, a = stage.aspect, tall = a < 0.85, { B, W } = gallery.hall;
    this.aspect = a;
    const fov = tall ? 58 : 46;
    // on a phone the picture is in the upper part and the text below; on a wide screen side by side
    const high = tall ? 0.60 : 0.80, wide = tall ? 0.90 : 0.56, sy = tall ? 0.20 : 0.02, sx = tall ? 0 : -0.25;
    const keys: Key[] = [{ t: 0, at: [0.2, 1.62, -1.35], to: [-1.4, 1.95, -4.6], fov: 58 }];
    this.stops.length = 0;
    let t = 0;
    hung.forEach(({ works, text }, bay) => {
      const side = bay % 2 ? 1 : -1, z0 = -(bay + 0.5) * B;
      const size = (list: typeof works) => {
        const box = list.map((k) => { const f = k.hang.f ?? 0.15, x = k.hang.x ?? 0, y = k.hang.y ?? 2.42; return [x - k.hang.w / 2 - f, x + k.hang.w / 2 + f, y - k.hang.h / 2 - f, y + k.hang.h / 2 + f]; });
        const l = Math.min(...box.map((b) => b[0])), r = Math.max(...box.map((b) => b[1])), b = Math.min(...box.map((b) => b[2])), h = Math.max(...box.map((b) => b[3]));
        return { x: (l + r) / 2, y: (b + h) / 2, w: r - l, h: h - b };
      };
      // on a phone pictures that hang next to each other are looked at one after another
      const row = works.map((k, i) => ({ k, i })).filter(({ k }) => k.hang.lamp || works.length === 1);
      const beside = tall && row.length > 1 && !text.flip;
      const groups = beside ? row.map(({ k, i }) => ({ s: size([k]), i })) : [{ s: size(text.flip && tall ? [works[0]] : works), i: 0 }];
      // along the wall in the direction we walk
      groups.sort((p, q) => side * (q.s.x - p.s.x));
      const walk = bay === 0 ? 1.7 : WALK, first = t + walk;
      if (bay > 0) {
        // between two pictures we look down the hall for a moment
        keys.push({ t: t + walk * 0.48, at: [-side * -0.25, 1.64, z0 + B * 0.62], to: [side * 0.9, 1.95, z0 - B * 0.55], fov: 58, sx: 0, sy: 0 });
      }
      const each = beside ? 2.5 : LOOK + (text.flip ? 4.2 : 0) + (text.wrong ? 2.4 : 0);
      groups.forEach(({ s }, i) => {
        const d = far(s.w * (tall ? 1.04 : 1.06) / wide * wide, s.h / high, fov, Math.max(0.2, a * wide));
        const x = side * (W - Math.min(d, W + 2.75)), z = z0 + side * s.x, y = 1.55 + (s.y - 1.55) * 0.55;
        const at = t + walk + i * (each + (beside ? 0.9 : 0));
        const lean = beside ? 0.22 : 1;
        keys.push({ t: at, at: [x, y, z + 0.95 * lean], to: [side * W, s.y, z + 0.05], fov, sx, sy });
        keys.push({ t: at + each, at: [x + side * 0.16, y + 0.02, z - 0.42 * lean], to: [side * W, s.y, z], fov, sx, sy });
        if (i === groups.length - 1) { const all = size(works), k = works[0].hang; this.stops.push({ from: first, to: at + each, bay, box: [all.x - (k.x ?? 0), all.y - (k.y ?? 2.42), all.w / 2, all.h / 2] }); t = at + each; }
      });
    });
    // and on to the end of the hall
    keys.push({ t: t + 2.6, at: [0, 1.66, -B * (hung.length - 0.35)], to: [0, 1.75, -B * hung.length - 6], fov: 58, sx: 0, sy: 0 });
    this.length = t + 2.6;
    this.move = track(keys);
    this.marks.length = this.cues.length = 0;
    for (const s of this.stops) {
      this.marks.push({ from: s.from - 0.35, to: s.to + 0.1, id: hung[s.bay].text.no });
      this.cues.push({ t: s.from - 1.6, sound: "chime", k: s.bay }, { t: s.from + 0.5, sound: hung[s.bay].text.magic });
    }
  }

  /** the stop we are at, or are just coming to */
  at(t: number) { return this.stops.findIndex((s) => t < s.to + 0.35); }

  get fixed() { return this.wrongAt >= 0; }
  /** she turned the picture the right way round */
  fix(t: number) { if (this.wrongAt < 0) this.wrongAt = t; }

  tick(t: number, dt: number) {
    const { stage, gallery, hung, title, dust } = this.w;
    if (Math.abs(this.aspect - stage.aspect) > 0.001) this.plan();
    const time = stage.time.value;
    const shot = this.move(t);
    // we are people, not a machine: a little breathing
    shot.at.y += Math.sin(time * 1.1) * 0.006; shot.at.x += Math.sin(time * 0.7) * 0.006;
    stage.shoot(shot);

    gallery.build.value = 99; gallery.moon.value = 1.15;
    // at night the big lamps burn low, so the pictures shine
    const low = this.dim; for (let i = 0; i < gallery.lamp.length; i++) gallery.lamp[i] += (low - gallery.lamp[i]) * (1 - Math.exp(-dt * 0.9));
    gallery.drop.fill(1); gallery.swing.fill(0.004);
    title.lit.value = gallery.lamp[0]; title.torch.k.value = 0; title.under.value = 0; title.hang(1, time);
    gallery.shade.value[2] = 1;
    this.w.curtain.mesh.visible = t > this.length - 34; this.w.curtain.u.uLit.value = gallery.lamp[9] * 1.5; this.w.curtain.u.uBehind.value = 0.4;
    dust.u.uK.value = 0.8; dust.u.uTorch.value = 0;
    this.stops.forEach((s) => {
      const near = t > s.from - 1.7;
      const { works, text } = hung[s.bay];
      const look = soft(s.from - 1.5, s.from + 0.2, t) * (1 - 0.45 * soft(s.to + 0.2, s.to + 2.2, t));
      gallery.pict[s.bay] += ((near ? 0.5 + 0.75 * look : 0.5) - gallery.pict[s.bay]) * (1 - Math.exp(-dt * 5));
      works.forEach((k, i) => {
        k.fly = 1;
        // the photo comes up like a print in the darkroom when we first come near, and it stays
        if (near) k.fresh = Math.min(1, k.fresh + dt / (1.9 + i * 0.25));
        const want = look > 0.02 && t < s.to + 1.2 ? 1 : 0;
        k.wake += (want - k.wake) * (1 - Math.exp(-dt * 1.6));
      });
      if (text.flip) works[0].turn(clamp((t - s.from - 0.9) / 1.15, 0, text.flip.length - 1));
      if (text.wrong) {
        // by itself it is put right after a while
        if (this.wrongAt < 0 && t > s.from + 3.6) this.wrongAt = t;
        const e = this.wrongAt < 0 ? 0 : clamp((t - this.wrongAt) / 1.3);
        works[0].spin = this.wrongAt < 0 ? 0.06 * soft(s.from, s.from + 0.6, t) * Math.sin(time * 5) * Math.exp(-((time * 0.7) % 2) * 2) : (Math.PI / 2) * (1 - Math.pow(1 - e, 3) * Math.cos(e * 9));
      }
    });
    // the magic belongs to the stop we are at
    const i = this.at(t), here = i < 0 ? null : this.stops[i];
    if (here && t > here.from + 0.5) this.w.magic[i % 2].from(hung[here.bay].works[0], hung[here.bay].text.magic, here.box);
    this.w.magic.forEach((m) => {
      const j = m.at ? this.stops.findIndex((s) => hung[s.bay].works[0] === m.at) : -1, s = this.stops[j];
      m.tick(dt, s ? soft(s.from + 0.3, s.from + 1.6, t) * (1 - soft(s.to + 0.1, s.to + 1.5, t)) : 0);
    });
  }

  enter() { const { gallery, title, curtain, dome, lake, empty, stage } = this.w; this.wrongAt = -1; gallery.group.visible = title.group.visible = true; curtain.mesh.visible = dome.group.visible = lake.group.visible = empty.group.visible = false; stage.mirrorY = 0; stage.post.film.uniforms.uFade.value = 1; }
}
