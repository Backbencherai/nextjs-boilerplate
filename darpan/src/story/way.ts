import { signal } from "@preact/signals";
import { row, says, tips, us, type Leg, type Say } from "../content";
import type { Answer } from "./finger";
import { LEGS, START, TOTAL, type Film } from "./film";
import { PASS } from "../acts/endless";
import { clamp } from "./track";

/* Where she is on the way. Scrolling moves her; when nobody touches it for a moment, it goes on by itself.
   Position is measured in screens. */
/** what is said at this moment. The pictures between the two mirrors bring their own words */
function saying(id: Leg, p: number): Say | undefined { if (id === "endless") { const q = ((p - PASS[0]) / (PASS[1] - PASS[0])) * row.length, i = Math.floor(q), v = row[i]; if (q >= 0 && i < row.length && v.text && q - i > .04 && q - i < .80) return { from: i + 2, to: i + 3, text: v.text, sub: v.sub }; } return says[id].find((q) => p >= q.from && p < q.to); }
export const named = (s: string) => s.replace("{pet}", us.pet);
export class Way {
  pos = 0; i = 0; p = 0; held = false; private goal = 0; private speed = 0; private rest = 0; private wait = 0; private drift = 0;
  readonly say = signal<(Say & { key: string }) | null>(null); readonly tip = signal<string | null>(null); readonly leg = signal<Leg>("names"); readonly paused = signal(false); readonly waiting = signal(false); readonly moved = signal(false); private known = new Set<string>();
  /** this moment has just been passed */ cue: (id: Leg, from: number, to: number) => void = () => {};
  constructor(readonly film: Film) {}
  get over() { return this.pos >= TOTAL - .002; }
  /** not further than what is already there */
  private get limit() { const n = this.film.far; return n >= LEGS.length ? TOTAL : n ? START[n] - .03 : 0; }
  /** a finger or a wheel, in screens */
  push(d: number) { if (!d) return; if (this.paused.value) this.paused.value = false; const g = this.goal + d; this.goal = clamp(Math.max(this.pos - 1.3, Math.min(this.pos + 1.3, g)), 0, TOTAL); this.speed = 0; this.rest = 0; this.drift = 0; this.wait = d > 0 ? 1.6 : 5; if (Math.abs(d) > .002) this.moved.value = true; }
  fling(v: number) { this.speed = clamp(v, -4, 4); }
  /** she walks around something instead */
  around(d: number) { this.rest = 0; this.wait = 2.2; this.known.add("Swipe sideways to turn it"); return this.film.around(d, this.i, this.p); }
  jump(pos: number) { this.goal = this.pos = clamp(pos, 0, TOTAL); this.speed = 0; this.rest = 0; this.wait = 1.2; this.drift = 0; this.place(); }
  start() { this.jump(0); this.wait = 3.2; this.moved.value = false; this.say.value = null; this.tip.value = null; }
  /** a finger has touched the picture */
  tap(x: number, y: number): Answer | null { const r = this.film.tap(x, y, this.i, this.p); this.rest = 0; this.wait = Math.max(this.wait, 2.0); if (!r) return null; const tip = this.here(); if (tip && r.knows) this.known.add(tip.text); return r; }
  private here() { const p = this.p; return tips[LEGS[this.i].id]?.find((q) => p >= q.from && p < q.to); }
  private place() { let i = LEGS.length - 1; while (i > 0 && this.pos < START[i]) i--; this.i = i; this.p = clamp((this.pos - START[i]) / LEGS[i].len); }
  /** by: 0 while it must not move by itself */
  tick(dt: number, by = 1) {
    const from = this.pos, l = LEGS[this.i]; if (this.held) { this.rest = 0; this.drift = 0; } else this.rest += dt; if (this.speed) { this.goal += this.speed * dt; this.speed *= Math.exp(-dt / .42); if (Math.abs(this.speed) < .02) this.speed = 0; this.rest = 0; }
    const go = !this.paused.value && !this.held && this.rest > this.wait ? by : 0; this.drift += (go - this.drift) * (1 - Math.exp(-dt * 1.5)); this.goal += l.pace * this.drift * dt; const limit = this.limit; this.waiting.value = this.goal > limit && limit < TOTAL; this.goal = clamp(this.goal, 0, Math.max(limit, 0));
    const gap = this.goal - this.pos, step = gap * (1 - Math.exp(-dt * 5.5)), most = 1.5 * dt; this.pos += clamp(step, -most, most); if (Math.abs(this.goal - this.pos) < 1e-4) this.pos = this.goal;
    const i = this.i, p = this.p; this.place(); if (this.pos > from && this.pos - from < .6) { if (this.i === i) this.cue(LEGS[i].id, p, this.p); else { this.cue(LEGS[i].id, p, 1.001); this.cue(LEGS[this.i].id, -.001, this.p); } }
    const id = LEGS[this.i].id, tip = this.here(), hint = tip && !this.known.has(tip.text) ? tip.text : null; if (this.tip.value !== hint) this.tip.value = hint; if (this.leg.value !== id) this.leg.value = id; const s = saying(id, this.p), key = s ? `${id}${s.from.toFixed(3)}` : ""; if ((this.say.value?.key ?? "") !== key) this.say.value = s ? { ...s, text: named(s.text), key } : null;
  }
}
export { TOTAL };
