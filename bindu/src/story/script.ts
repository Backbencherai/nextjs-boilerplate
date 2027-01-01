/* A film script that plays itself: what happens next waits for a number of seconds, or until something is true. */
export type Beat = number | (() => boolean);
export type Script = Generator<Beat, void, void>;
export class Run {
  private wait = 0; private until: (() => boolean) | null = null; over = false;
  constructor(private s: Script) {}
  tick(dt: number) {
    if (this.over) return; if (this.until) { if (!this.until()) return; this.until = null; this.wait = 0; } else { this.wait -= dt; if (this.wait > 0) return; }
    for (let i = 0; i < 200; i++) { const r = this.s.next(); if (r.done) { this.over = true; return; } if (typeof r.value === "number") { this.wait += r.value; if (this.wait > 0) return; } else { if (r.value()) { this.wait = 0; continue; } this.until = r.value; return; } }
  }
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); }, easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3, easeIn = (t: number) => clamp(t) ** 2.4, smooth = (t: number) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
/** from a to b while t goes from p to q */
export const ramp = (t: number, p: number, q: number) => clamp((t - p) / (q - p));
