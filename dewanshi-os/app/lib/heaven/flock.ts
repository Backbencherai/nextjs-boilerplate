import { mulberry } from "../flower/words";
import type { Seat } from "./index";

/* ──────────────────────────────────────────────────────────────
   The words that are on their way: out of the doors, through the
   tunnel behind them, up through the clouds, and the two ribbons
   that wind around whoever is being written. They are placed one by
   one, like the names on a map: whoever is nearer goes first, and a
   word that would lie on top of another waits until there is room.
   So every single one of them can be read.
   ────────────────────────────────────────────────────────────── */

const T15 = Math.tan((30 * Math.PI) / 360);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const soft = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const part = (v: number) => v - Math.floor(v);

/** eight numbers a word: x, y, z, language; how tall, turned about the upright axis, tilted, how visible */
export const EACH = 8;
/** how many card heights a ribbon climbs in one radian */
const RISE = 1 / 10.5;

export class Flock {
  readonly data: Float32Array;
  /** how many there are right now; and how many of them are behind somebody (ribbons only, those come first) */
  n = 0;
  back = 0;
  private lang: Uint16Array;
  private luck: Float32Array;
  private on: Float32Array;
  private box: Float32Array;
  private far: Float32Array;
  private order: Uint16Array;
  private free: Uint16Array;
  private got = 0;
  private last = NaN;
  /** places on the screen that are taken already, four numbers each: middle (across, up), half its width, half its height, in half screen heights */
  readonly keep: number[] = [];

  constructor(
    readonly max: number,
    private asp: Float32Array,
    seed: number
  ) {
    const r = mulberry(seed);
    this.data = new Float32Array(max * EACH);
    // every language once, before one comes back
    const all = Array.from(asp, (_, i) => i).sort(() => r() - 0.5);
    this.lang = Uint16Array.from({ length: max }, (_, i) => all[i % all.length]);
    this.luck = Float32Array.from({ length: max }, r);
    this.on = new Float32Array(max);
    this.box = new Float32Array(max * 4);
    this.far = new Float32Array(max);
    this.order = Uint16Array.from({ length: max }, (_, i) => i);
    this.free = new Uint16Array(max);
  }

  private put(i: number, x: number, y: number, z: number, tall: number, seen: number, turn = 0, tilt = 0, lang = this.lang[i]) {
    const { data } = this;
    const k = i * EACH;
    data[k] = x;
    data[k + 1] = y;
    data[k + 2] = z;
    data[k + 3] = lang;
    data[k + 4] = tall;
    data[k + 5] = turn;
    data[k + 6] = tilt;
    data[k + 7] = seen;
  }

  /** every word that can be seen right now takes its place in somebody else's sky */
  give(out: number[]) {
    if (!this.n) return;
    for (let j = 0; j < this.got; j++) if (this.data[this.free[j] * EACH + 7] > 0.04) for (let c = 0; c < 4; c++) out.push(this.box[this.free[j] * 4 + c]);
  }

  /** where a word is on the screen, with a little air around it; and how far away */
  private place(i: number, vp: Float32Array, aspect: number) {
    const { data, box } = this;
    const k = i * EACH;
    const b = i * 4;
    const [x, y, z] = [data[k], data[k + 1], data[k + 2]];
    const w = Math.max(0.01, vp[3] * x + vp[7] * y + vp[11] * z + vp[15]);
    const h = data[k + 4] / T15 / w;
    box[b] = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w) * aspect;
    box[b + 1] = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w;
    box[b + 2] = h * (0.5 * this.asp[data[k + 3]] + 0.3);
    box[b + 3] = h * 0.62;
    return w;
  }

  /** Nobody flies over a face: the closer a word in front comes to one, the fainter it is.
      `faces`: five numbers each, their place on the screen as in `keep`, and how much of it is there already (0…1). */
  leave(faces: number[], vp: Float32Array, aspect: number) {
    const { data, box } = this;
    for (let i = this.back; i < this.n; i++) {
      this.place(i, vp, aspect);
      const b = i * 4;
      for (let c = 0; c < faces.length; c += 5) {
        const gap = Math.max(Math.abs(box[b] - faces[c]) - box[b + 2] - faces[c + 2], Math.abs(box[b + 1] - faces[c + 1]) - box[b + 3] - faces[c + 3]);
        data[i * EACH + 7] *= 1 - faces[c + 4] * (1 - soft(0, 0.05, gap));
      }
    }
  }

  /** Who may be seen: from near to far, everybody who finds a free place. */
  private settle(vp: Float32Array, aspect: number, time: number) {
    const { data, on, order, box, far, free, keep, n } = this;
    const dt = Number.isNaN(this.last) ? 1 : Math.min(1, Math.abs(time - this.last));
    this.last = time;
    const [up, down] = [1 - Math.exp(-dt * 6), 1 - Math.exp(-dt * 16)];
    for (let i = 0; i < n; i++) far[i] = this.place(i, vp, aspect);
    // hardly anybody changes places from one picture to the next
    for (let a = 1; a < order.length; a++) {
      const o = order[a];
      const v = o < n ? far[o] : 1e9;
      let j = a - 1;
      while (j >= 0 && (order[j] < n ? far[order[j]] : 1e9) > v) {
        order[j + 1] = order[j];
        j--;
      }
      order[j + 1] = o;
    }
    let m = 0;
    for (let a = 0; a < order.length; a++) {
      const i = order[a];
      if (i >= n) break;
      const want = data[i * EACH + 7];
      const b = i * 4;
      let ok = want > 0.02 && far[i] > 0.4 && Math.abs(box[b]) - box[b + 2] < aspect && Math.abs(box[b + 1]) - box[b + 3] < 1;
      for (let j = 0; ok && j < m; j++) {
        const c = free[j] * 4;
        ok = Math.abs(box[b] - box[c]) > box[b + 2] + box[c + 2] || Math.abs(box[b + 1] - box[c + 1]) > box[b + 3] + box[c + 3];
      }
      for (let c = 0; ok && c < keep.length; c += 4) ok = Math.abs(box[b] - keep[c]) > box[b + 2] + keep[c + 2] || Math.abs(box[b + 1] - keep[c + 1]) > box[b + 3] + keep[c + 3];
      if (ok) free[m++] = i;
      on[i] += ((ok ? 1 : 0) - on[i]) * (ok ? up : down);
      data[i * EACH + 7] = want * on[i];
    }
    this.got = m;
    keep.length = 0;
  }

  /** Out of the open doors, towards us and past us, left and right, each row with a lane of its own.
      `x`, `y`: the middle of the doorway, `tall` half its height, `wide` half the gap, `D` how far away we are. */
  doors(vp: Float32Array, aspect: number, time: number, o: { x: number; y: number; tall: number; wide: number; open: number; run: number; D: number }) {
    const rows = 25;
    this.n = rows * 4;
    const spread = Math.max(1, aspect * 1.7);
    for (let i = 0; i < this.n; i++) {
      const [row, side, b] = [i % rows, Math.floor(i / rows) % 2 ? 1 : -1, this.luck[i]];
      const v = ((row + 0.5) / rows) * 2 - 1;
      const k = part(i * 0.61803399 + o.run * 0.034);
      const z = k * k;
      const c = Math.sqrt(1 - 0.72 * v * v);
      this.put(i, o.x + side * c * (o.wide * 0.55 + z * 1.5 * spread * (0.8 + 0.4 * b)), o.y + v * (o.tall * 0.8 + z * 2.6), z * o.D * 0.95, 0.115 + 0.085 * b * b, soft(0.02, 0.14, k) * soft(0.96, 0.78, z) * o.open);
    }
    this.settle(vp, aspect, time);
  }

  /** A tunnel: tiny far away, large when they pass us; the middle stays free. */
  tunnel(vp: Float32Array, aspect: number, time: number, o: { run: number; wide: number; tall: number; long: number }) {
    const rows = 21;
    this.n = rows * 2 * 4;
    for (let i = 0; i < this.n; i++) {
      const [row, side, b] = [i % rows, Math.floor(i / rows) % 2 ? 1 : -1, this.luck[i]];
      const v = ((row + 0.5) / rows) * 2 - 1;
      const z = -o.long * (1 - part(i * 0.61803399 + o.run / o.long));
      const far = 1 + 0.3 * b;
      this.put(i, side * o.wide * far * Math.sqrt(1 - 0.72 * v * v), v * o.tall * far, z, 0.15 + 0.12 * b * b, soft(-o.long, -o.long * 0.62, z) * soft(-0.9, -3.4, z));
    }
    this.settle(vp, aspect, time);
  }

  /** Up through the clouds, behind everybody. */
  rise(vp: Float32Array, aspect: number, time: number, o: { y: number; wide: number; z: number; high: number }) {
    this.n = 44;
    for (let i = 0; i < this.n; i++) {
      const b = this.luck[i];
      const k = part(i * 0.61803399 + time * 0.022);
      const side = i % 2 ? 1 : -1;
      // some near and large, some far away and faint
      const far = part(i * 0.7548777);
      this.put(i, side * o.wide * (0.42 + 0.9 * b) * (1 + 0.4 * far), o.y + (k - 0.5) * o.high * (1 + 0.3 * far), o.z - 6 * far, 0.30 - 0.13 * far, soft(0, 0.12, k) * soft(1, 0.88, k) * (0.95 - 0.5 * far) * (0.8 + 0.2 * Math.sin(time * (0.9 + b) + i)));
    }
    this.settle(vp, aspect, time);
  }

  /** Two ribbons around whoever is being written: `p` says how far (0 at the seat, 1 at the crown). They climb a little ahead of
      what is written, and what they leave behind is finished. */
  wind(q: Seat, p: number, time: number) {
    const [head, long] = [p * 1.16 + 0.2, 0.82];
    const all = soft(1.16, 0.98, p) * soft(-0.24, 0, p);
    this.n = this.back = 0;
    if (all < 0.01) return;
    const tall = 0.05;
    const round = 0.4;
    // twice: first those behind, then those in front
    for (const front of [false, true]) {
      for (const ribbon of [0, 1]) {
        let arc = 0;
        for (let j = 0; arc * RISE < long && this.n < this.max; j++) {
          const lang = this.lang[(ribbon * 29 + j) % this.max];
          // like a line of writing: one word after the other, with a space in between
          const w = (this.asp[lang] * tall + 0.022) / round;
          const y = head - (arc + w / 2) * RISE;
          arc += w;
          const seen = all * soft(-0.16, 0.02, y) * soft(1.14, 0.98, y) * soft(head, head - 0.09, y) * soft(head - long, head - long + 0.34, y);
          if (seen < 0.01) continue;
          const a = y / RISE - time * 0.7 + ribbon * Math.PI;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          if (s >= 0 !== front) continue;
          const to = s >= 0 ? 1 : -1;
          this.put(this.n++, q.x + c * 0.43 * q.h, q.y + (y - 0.5) * q.h, q.z + s * 0.34 * q.h, tall * q.h, seen * (front ? 1 : 0.8), Math.atan2(-to * c, to * s), -to * 0.23, lang);
        }
      }
      if (!front) this.back = this.n;
    }
  }
}
