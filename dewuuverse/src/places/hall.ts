import { signal } from "@preact/signals";
import type { Data3DTexture } from "three";
import { moments } from "../content";
import type { Stage } from "../engine/stage";
import type { Place } from "../app/director";
import { play } from "../app/sound";
import { buzz } from "../lib/haptic";
import { photos } from "../photos";
import { Corridor } from "../space/corridor";
import { clamp } from "../space/view";

/* The light halls, for her own hands: every photo of them, one behind the other. A swipe flies on. */
export class Hall implements Place {
  private c: Corridor; readonly ready: Promise<unknown>; readonly list = photos.filter((id) => moments[id] || id === "046"); readonly i = signal(0); readonly busy = signal(false);
  private from = 0; private to = 0; private v = .5; private dir = 0; private pull = 0; private go = 0; private rest: number | null = null;
  constructor(private stage: Stage, noise: Data3DTexture) { this.c = new Corridor(stage, noise, this.list.map((id) => ({ id: id === "046" ? "046-up" : id, hold: 1 }))); this.ready = this.c.ready; }
  get scene() { return this.c.scene; } get cam() { return this.c.cam; } get look() { return this.c.look; }
  enter() { this.v = 0; this.dir = 0; void this.near(this.i.value); this.start = true; }
  private start = true; /** how much of the screen the longest words need, in px from the lower edge */ words = 0;
  private near(i: number) { return Promise.all([i, i + 1, i - 1].map((k) => this.c.need((k + this.list.length) % this.list.length))); }
  /** d: how many photos further */
  step(d: number) { this.jump(this.i.value + d, d < 0 ? -1 : 1); }
  jump(i: number, dir = 1) { const n = this.list.length; i = (i + n) % n; if (this.busy.value) { this.rest = i; return; } if (i === this.i.value) return; this.busy.value = true; void this.c.need(i).then(() => { this.start = false; this.from = this.i.value; this.to = i; this.dir = dir; this.v = dir > 0 ? .74 : 1; this.i.value = i; play("pass", .7); buzz(8); }).catch(() => (this.busy.value = false)); }
  /** the finger, from -1 to 1 */
  drag(x: number, y: number) { this.pull = clamp(-x * 2, -1, 1); this.c.lean = [x * .18, y * .10]; }
  release() { this.pull = 0; }
  tick(t: number, dt: number) {
    const { c } = this, { cssW: w, cssH: h } = this.stage, below = Math.max(w >= 900 ? 236 : 232, this.words) / h; c.room = h < 520 && w > h ? [.02, 72 / h, .61, .97] : w >= 900 ? [.04, 22 / h, .96, 1 - below] : [.03, 76 / h, .97, 1 - below]; c.lean = c.lean.map((x) => x * Math.exp(-dt * (this.pull ? 0 : 5))); this.go += dt * 3.2;
    if (!this.busy.value || !this.dir) { this.v = this.start ? Math.min(.6, this.v + dt * .34) : .6; const i = this.i.value; c.show(i, (i + 1) % this.list.length, this.v, t, this.start, this.go); return; }
    if (this.dir > 0) { this.v += dt * .30; c.show(this.from, this.to, Math.min(1, this.v), t, false, this.go); if (this.v >= 1) this.done(); } else { this.v -= dt * .30; c.show(this.to, this.from, Math.max(.74, this.v), t, false, this.go); if (this.v <= .74) this.done(); }
  }
  private done() { this.go += this.dir > 0 ? 30 : 0; this.dir = 0; this.busy.value = false; const n = this.list.length, i = this.i.value; c_(this.c, [i - 1, i, i + 1, i + 2].map((k) => (k + n) % n)); void this.near(i); if (this.rest !== null) { const r = this.rest; this.rest = null; this.jump(r, ((r - i + n) % n) <= n / 2 ? 1 : -1); } }
}
const c_ = (c: Corridor, k: number[]) => c.keep(...k);
