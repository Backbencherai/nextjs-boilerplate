import { signal } from "@preact/signals";
import type { Vector3 } from "three";
import { FRAME } from "../rooms/empty";
import type { World } from "./world";
import { Dome } from "./dome";
import { Night } from "./night";
import { Opening } from "./opening";
import { Tour } from "./tour";
import { clamp, soft, type Cue, type Part } from "./track";

/* The evening from the first light in the dark to the heart over the lake. It runs by itself;
   she can push it on, hold it, go back, or jump to any room. */
export class Show {
  readonly parts: [Opening, Tour, Dome, Night];
  /** what hangs on the wall right now (text next to the picture) */
  readonly mark = signal<string | null>(null);
  /** what the evening is waiting for */
  readonly hold = signal<string | null>(null);
  readonly part = signal(0);
  readonly paused = signal(false);
  /** from 0 to 4: which part, and how far in it */
  readonly progress = signal(0);
  /** something is still on its way */
  readonly waiting = signal(false);
  readonly over = signal(false);
  t = 0;
  playing = false;
  /** scrolling and swiping: seconds that still have to be walked */
  private push = 0;
  private waited = 0;
  private done = new Set<string>();
  private dark: { at: number; then: () => void; did: boolean; part: number } | null = null;
  private veil = 1;
  private x = 0; private y = 0;
  private wantX = 0; private wantY = 0;

  constructor(readonly w: World, private cue: (c: Cue) => void) {
    this.parts = [new Opening(w), new Tour(w), new Dome(w), new Night(w)];
  }
  get here(): Part { return this.parts[this.part.value]; }

  start(part = 0, t = 0) { this.enter(part, t); this.playing = true; }

  private enter(i: number, t = 0) {
    const from = this.here;
    if (this.playing) from.leave?.();
    this.part.value = i; this.t = t; this.push = 0; this.waited = 0; this.done.clear(); this.over.value = false;
    // whatever lies before this moment is already done
    for (const h of this.parts[i].holds) if (h.t < t) this.done.add(h.id);
    this.here.enter?.();
    this.here.plan();
  }

  /** through a moment of darkness to another place; it stays dark until that room has arrived */
  go(part: number, t = 0) {
    this.paused.value = false;
    this.dark = { at: 0, did: false, part, then: () => { this.enter(part, t); this.playing = true; } };
  }

  /** where on the screen (from -1 to 1) her hand is needed */
  spot(id: string, v: Vector3) {
    const { dome, stage } = this.w;
    if (id === "flame") v.set(dome.at.x, 1.4, dome.at.z); else v.set(0, FRAME.y, 0.42);
    return v.project(stage.cam);
  }

  /** to the next thing to see, or back to the one before */
  step(d: 1 | -1) {
    this.paused.value = false;
    const p = this.here, stops = p.marks.map((m) => m.from + 0.5).filter((t, i, a) => i === 0 || t - a[i - 1] > 1.5);
    if (this.hold.value && d > 0) return this.release(this.hold.value);
    if (p.id === "opening") return d > 0 ? this.go(1) : this.go(0);
    if (d > 0) {
      const next = stops.find((t) => t > this.t + 0.8);
      if (next !== undefined) this.walk(next - this.t); else if (this.part.value < 3) this.walk(p.length - this.t); else this.walk(p.length - this.t);
    } else {
      const before = [...stops].reverse().find((t) => t < this.t - 2.2);
      if (before !== undefined) { if (this.t - before > 14) this.go(this.part.value, Math.max(0, before - 1.2)); else this.walk(before - this.t); }
      else if (this.part.value > 1) { const i = this.w.short ? 1 : this.part.value - 1, q = this.parts[i]; this.go(i, Math.max(0, (q.marks.at(-1)?.from ?? 1) - 0.6)); }
      else this.go(1);
    }
  }
  /** move through time by s seconds, softly */
  walk(s: number) { this.paused.value = false; this.push = Math.abs(s) > 0.01 ? s : 0; }
  /** scrolling: adds to what is still to be walked */
  roll(s: number) { if (this.here.id === "opening") return; this.push = clamp(this.push + s, -9, 9); if (Math.abs(s) > 0.02) this.paused.value = false; }

  /** the thing it waited for has happened */
  release(id: string) { this.done.add(id); if (this.hold.value === id) this.hold.value = null; this.waited = 0; }

  /** where she looks: from -1 to 1 */
  look(x: number, y: number) { this.wantX = clamp(x, -1, 1); this.wantY = clamp(y, -1, 1); }

  tick(dt: number) {
    const { w } = this;
    if (!this.playing && !this.dark) return;
    // someone who only looks for a moment gets the whole picture in time, but no jumps
    dt = Math.min(dt, 1 / 18);
    w.stage.time.value += dt;
    if (this.dark) {
      const d = this.dark; d.at += dt;
      if (!d.did && d.at > 0.42 && (this.parts[d.part] as Part).ready?.() === false) { d.at = 0.43; if (!this.waiting.value) this.waiting.value = true; this.veil = 0; w.stage.post.film.uniforms.uFade.value = 0; return; }
      if (d.at > 0.42 && !d.did) { d.did = true; d.then(); }
      this.veil = d.did ? soft(0.5, 1.15, d.at) : 1 - soft(0, 0.4, d.at);
      if (d.at > 1.2) { this.dark = null; this.veil = 1; }
      if (!d.did && !this.playing) return;
    }
    const p = this.here, before = this.t;
    let go = this.paused.value ? 0 : dt;
    // what she pushed is walked at up to nine times the speed
    if (Math.abs(this.push) > 0.001) {
      const s = Math.sign(this.push) * Math.min(Math.abs(this.push), dt * Math.min(9, 1.2 + Math.abs(this.push) * 2.6));
      this.push -= s; go = s + (this.push > 0.2 ? 0 : go * (s < 0 ? 0 : 1));
    }
    let t = this.t + go;
    // things that need her hand
    const h = p.holds.find((q) => !this.done.has(q.id) && before <= q.t + 0.001 && t >= q.t);
    if (h) {
      if (this.hold.value !== h.id) { this.hold.value = h.id; this.waited = 0; this.push = Math.min(this.push, 0); }
      if (!this.paused.value) this.waited += dt;
      if (this.waited > h.wait) this.release(h.id); else t = go < 0 ? t : h.t;
    } else if (this.hold.value) { this.hold.value = null; this.waited = 0; }
    const stuck = !!p.stuck?.(t);
    if (stuck) { t = Math.min(before, t); this.push = 0; }
    if (this.waiting.value !== stuck) this.waiting.value = stuck;
    t = clamp(t, 0, p.length);
    this.t = t;
    if (t > before && t - before < 0.5) for (const c of p.cues) if (c.t > before && c.t <= t) this.cue(c);

    // the head follows her finger a little, so the pictures show their depth
    this.x += (this.wantX - this.x) * (1 - Math.exp(-dt * 3.2)); this.y += (this.wantY - this.y) * (1 - Math.exp(-dt * 3.2));
    w.stage.sway.set(this.x * 0.30, this.y * 0.16);
    p.tick(t, dt);
    if (this.veil < 1) w.stage.post.film.uniforms.uFade.value = Math.min(w.stage.post.film.uniforms.uFade.value as number, this.veil);
    else if (p.id === "opening" || p.id === "tour") w.stage.post.film.uniforms.uFade.value = 1;

    const m = p.marks.find((q) => t >= q.from && t < q.to)?.id ?? null;
    if (this.mark.value !== m) this.mark.value = m;
    const g = Math.round((this.part.value + t / p.length) * 500) / 500;
    if (this.progress.value !== g) this.progress.value = g;
    if (t >= p.length && !this.dark) {
      if (this.w.short && p.id === "tour") this.go(3);          // no domed room in this one: through the dark to the last frame
      else if (this.part.value < 3) this.enter(this.part.value + 1);
      else if (!this.over.value) this.over.value = true;
    }
  }
}
