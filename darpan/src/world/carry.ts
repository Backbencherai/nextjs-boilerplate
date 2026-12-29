import { clamp, follow } from "../story/track";

/* The flame that she carries. It follows her finger a little late, it leans back when she is quick, and when she lets go of
   it, it floats back to where it is needed. All in dots of the screen, from the upper left corner. */
export class Carry {
  x = 0; y = 0; lean = 0; bow = 0; tall = 1; size = 80; /** a finger is on it */ held = false; private to: [number, number] | null = null; private since = 9; private vx = 0; private vy = 0; private w = 1; private h = 1;
  /** how quickly it floats back, how much it leans when it is moved */ rate = 1.9; loose = 1; /** how fast it is moved, in screens a second */ get speed() { return Math.hypot(this.vx, this.vy) / Math.max(1, this.h); }
  screen(w: number, h: number) { const old = this.h; if (this.w > 1 && (w !== this.w || h !== this.h)) { this.x *= w / this.w; this.y *= h / this.h; } this.w = w; this.h = h; if (old !== h || this.size === 80) this.size = clamp(h * .098, 54, 104); }
  /** where a finger or the mouse is. It would hide the flame, so that burns a little above it */
  aim(x: number, y: number, touch: boolean) { this.to = [clamp(x, 14, this.w - 14), clamp(y - (touch ? this.size * .62 : 0), this.size * 1.1, this.h - 14)]; this.since = 0; this.held = touch; }
  let() { this.held = false; }
  /** rest: where it goes when nobody holds it (-1 to 1), much: how far it listens to the finger */
  tick(dt: number, restX: number, restY: number, much: number, mouse: boolean) {
    this.since += dt; const rx = (restX * .5 + .5) * this.w, ry = (.5 - restY * .5) * this.h, stay = this.to && (this.held || mouse || this.since < 2.4) ? much : 0, gx = stay && this.to ? rx + (this.to[0] - rx) * stay : rx, gy = stay && this.to ? ry + (this.to[1] - ry) * stay : ry, rate = this.held ? 16 : stay ? (mouse ? 11 : 6) : this.rate, x = this.x, y = this.y;
    this.x = follow(this.x, gx, rate, dt); this.y = follow(this.y, gy, rate, dt); if (dt > 0) { this.vx = follow(this.vx, (this.x - x) / dt, 14, dt); this.vy = follow(this.vy, (this.y - y) / dt, 14, dt); }
    this.lean = follow(this.lean, clamp(-this.vx / 420, -1.5, 1.5) * this.loose, 9, dt); this.bow = follow(this.bow, clamp(-this.vx / 700, -1.2, 1.2) * this.loose, 5, dt); this.tall = follow(this.tall, clamp(1 + this.vy / 2600, .72, 1.35), 6, dt);
  }
}
