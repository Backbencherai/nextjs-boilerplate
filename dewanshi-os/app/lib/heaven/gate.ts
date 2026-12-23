import type { Flower } from "../flower/engine";
import { mulberry } from "../flower/words";
import { DOORWAY, SUN } from "./marks";
import type { Heaven } from "./index";

/* ──────────────────────────────────────────────────────────────
   The first page: a golden gate above the clouds, at night, with
   light behind its doors. Its place on the screen is the one the
   page has already given it (Dawn.tsx), so the drawing takes over
   from the picture without a jump. Then the doors turn on their
   hinges, and we fly through.
   ────────────────────────────────────────────────────────────── */

const T15 = Math.tan((30 * Math.PI) / 360);
const D0 = 10 / (2 * T15);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);

/** which picture, half how tall, how light, how visible, how much haze, how near it may come, mirrored, turned, how much it only glows, a cloud's own shape */
export type Look = { h: number; light?: number; seen?: number; haze?: number; near?: number; flip?: boolean; turn?: number; glow?: number; shape?: number; air?: readonly [number, number, number] };
/** the air between us and what is far away: up in heaven, and in the night around the gate */
const HAZE = [0.80, 0.57, 0.66] as const;
const NIGHT = [0.20, 0.155, 0.40] as const;

/** Everything that hangs in the air: clouds, lamps, palaces, gold dust and petals. */
export class Air {
  private vao: WebGLVertexArrayObject | null = null;
  private bufs: WebGLBuffer[] = [];
  constructor(private h: Heaven) {}

  lost() {
    this.vao = null;
    this.bufs = [];
  }
  end() {
    const gl = this.h.f.kit.gl;
    if (this.vao) gl.deleteVertexArray(this.vao);
    for (const b of this.bufs) gl.deleteBuffer(b);
    this.lost();
  }
  /** four numbers of its own for every grain and every petal */
  private grains() {
    if (this.vao) return this.vao;
    const { gl, buf } = this.h.f.kit;
    const r = mulberry(117);
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    this.bufs.push(buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.bufs.push(buf(Float32Array.from({ length: 4 * 420 }, r)));
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
    return (this.vao = v);
  }

  /** a painted sky, far behind everything: on the whole screen, or only where `door` is */
  sky(name: string, o: { sun: [number, number]; at: [number, number]; show: number; light: number; glow: number; rays: number; stars: number; flow: number; tint?: readonly [number, number, number]; seen?: number; door?: { vp: Float32Array; at: [number, number, number, number]; wide: number } }) {
    const { gl, quad, bind } = this.h.f.kit;
    const img = this.h.picture(name);
    if (!img) return;
    const u = this.h.use("sea");
    const a = this.h.f.aspect;
    const ia = img.width / img.height;
    bind(0, this.h.t(name), u.uImg);
    gl.uniform4f(u.uSunAt, o.at[0], o.at[1], o.sun[0], o.sun[1]);
    // always as large as the screen needs it
    gl.uniform4f(u.uFit, Math.min(1, ia / a) * o.show, ia, a, this.h.time);
    gl.uniform4f(u.uTone, o.light, o.glow, o.rays, o.stars);
    const t = o.tint ?? [1, 1, 1];
    gl.uniform4f(u.uMood, t[0], t[1], t[2], o.seen ?? 1);
    gl.uniform1f(u.uFlow, o.flow);
    if (o.door) {
      gl.uniformMatrix4fv(u.uVP, false, o.door.vp);
      gl.uniform4f(u.uAt, ...o.door.at);
      gl.uniform2f(u.uFlat, 0, o.door.wide);
    } else {
      gl.uniform4f(u.uAt, 0, 0, 1, 1);
      gl.uniform2f(u.uFlat, 1, 1);
    }
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** a painted thing in the air */
  puff(name: string, vp: Float32Array, x: number, y: number, z: number, o: Look) {
    const img = this.h.picture(name);
    const seen = o.seen ?? 1;
    if (!img || seen < 0.004) return;
    const wide = img.width / img.height;
    // is any of it on the screen?
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (w < 0.2) return;
    const [px, py] = [(vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w];
    const half = o.h / T15 / w;
    if (Math.abs(py) - half > 1 || Math.abs(px) - (half * wide) / this.h.f.aspect > 1) return;
    const { gl, quad, bind } = this.h.f.kit;
    const u = this.h.use("puff");
    bind(0, this.h.t(name), u.uImg);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform4f(u.uAt, x, y, z, o.h);
    gl.uniform2f(u.uFlat, 0, wide);
    gl.uniform4f(u.uTone, o.light ?? 1, seen, o.haze ?? 0, o.near ?? 2);
    const c = o.air ?? HAZE;
    gl.uniform4f(u.uHaze, c[0], c[1], c[2], o.glow ?? 0);
    gl.uniform3f(u.uTurn, o.turn ?? 0, o.flip ? -1 : 1, o.shape ? o.shape + this.h.time * 0.035 : 0);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** gold in the air around `at`; or out of the gap of the doors */
  dust(vp: Float32Array, at: [number, number, number], box: [number, number, number], n: number, seen: number, size: number, fast = 1, gap?: [number, number, number, number]) {
    if (seen < 0.004) return;
    const { gl } = this.h.f.kit;
    const v = this.grains();
    const u = this.h.use("dust");
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform4f(u.uBox, at[0], at[1], at[2], this.h.time);
    gl.uniform4f(u.uSize, box[0], box[1], box[2], size);
    gl.uniform4f(u.uGap, ...(gap ?? [0, 0, 0, 0]));
    gl.uniform3f(u.uMode, gap ? 1 : 0, seen, fast);
    gl.uniform2f(u.uF, 1 / T15 / this.h.f.aspect, 1 / T15);
    gl.bindVertexArray(v);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(420, n));
  }
  /** `free`: something is written there, so they stay away from it */
  petals(vp: Float32Array, at: [number, number, number], box: [number, number, number], n: number, seen: number, size: number, fast: number, free?: { at: [number, number, number, number]; k: number }) {
    if (seen < 0.004) return;
    const { gl } = this.h.f.kit;
    const v = this.grains();
    const u = this.h.use("petal");
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform4f(u.uBox, at[0], at[1], at[2], this.h.time);
    gl.uniform4f(u.uSize, box[0], box[1], box[2], size);
    gl.uniform4f(u.uMode, seen, fast, this.h.f.aspect, free?.k ?? 0);
    gl.uniform4f(u.uFree, ...(free?.at ?? [0, 0, 0, 0]));
    gl.bindVertexArray(v);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(420, n));
  }
}

/** The clouds around the gate, and the lamps that float between them: how far to the side and above its foot, how near
    (all in gate heights), half how tall, how light. The first letter says which picture. */
type Bank = readonly [string, number, number, number, number, number, boolean?];
const BEHIND: Bank[] = [
  ["cloud", -0.60, 0.10, -0.5, 0.17, 0.60],
  ["cloud2", 0.62, 0.08, -0.45, 0.17, 0.60, true],
  ["cloud3", -1.22, 0.08, -0.7, 0.21, 0.52, true],
  ["cloud3", 1.28, 0.10, -0.7, 0.21, 0.52],
  ["mist", 0, 0.02, -0.25, 0.10, 0.7],
];
const BEFORE: Bank[] = [
  ["cloud2", -0.40, -0.015, 0.10, 0.105, 0.86],
  ["cloud3", 0.42, -0.02, 0.12, 0.105, 0.86, true],
  ["mist", -0.06, -0.035, 0.18, 0.082, 1.0],
  ["cloud", -1.00, -0.06, 0.05, 0.16, 0.70, true],
  ["cloud2", 1.04, -0.06, 0.08, 0.16, 0.70],
  ["diya", -0.33, 0.045, 0.24, 0.026, 1.15],
  ["diya", 0.345, 0.035, 0.26, 0.028, 1.15],
  ["diya", -0.80, 0.09, 0.12, 0.024, 1.1],
  ["diya", 0.86, 0.07, 0.14, 0.024, 1.1],
  ["cloud3", -0.34, -0.155, 0.42, 0.125, 0.72, true],
  ["cloud2", 0.36, -0.165, 0.5, 0.13, 0.72],
  ["cloud2", -1.15, -0.17, 0.5, 0.17, 0.55],
  ["cloud", 1.2, -0.18, 0.5, 0.17, 0.55, true],
  ["mist", 0.02, -0.215, 0.62, 0.10, 0.62, true],
];

export class Gate {
  /** where it is on the screen: the middle of the picture, across and down, and how tall it is (0…1) */
  at = { x: 0.5, y: 0.47, h: 0.6 };
  /** what is written above it: the middle and half the size, on the screen (−1…1) */
  text: [number, number, number, number] = [0, 0, 0, 0];
  constructor(private h: Heaven) {}

  /** what the page drew: the same place, to the pixel */
  stand(el: Element | null, screen: Element, lines: Iterable<Element> = []) {
    const [a, b] = [el?.getBoundingClientRect(), screen.getBoundingClientRect()];
    if (!a?.height || !b.height) return;
    const all = document.createRange();
    let [l, t, r, u] = [1e9, 1e9, -1e9, -1e9];
    for (const p of lines) {
      all.selectNodeContents(p);
      const q = all.getBoundingClientRect();
      if (q.width) [l, t, r, u] = [Math.min(l, q.left), Math.min(t, q.top), Math.max(r, q.right), Math.max(u, q.bottom)];
    }
    this.text = r > l ? [((l + r - 2 * b.left) / b.width) - 1, 1 - (t + u - 2 * b.top) / b.height, (r - l) / b.width, (u - t) / b.height] : [0, 0, 0, 0];
    this.at = { x: (a.left + a.width / 2 - b.left) / b.width, y: (a.top + a.height / 2 - b.top) / b.height, h: a.height / b.height };
  }

  draw(f: Flower) {
    const h = this.h;
    const s = h.s;
    const img = h.picture("gate");
    if (!img) return;
    const { gl, quad, bind } = f.kit;
    const air = h.air;
    const form = img.width / img.height;
    const H = this.at.h * 10;
    const gx = (this.at.x - 0.5) * 10 * f.aspect;
    const gy = (0.5 - this.at.y) * 10;
    const [l, t, r, b] = DOORWAY.box;
    const mid = DOORWAY.mid;
    const X = (u: number) => gx + (u - 0.5) * form * H;
    const Y = (v: number) => gy + (0.5 - v) * H;
    const cy = Y((t + b) / 2);
    const hh = ((b - t) / 2) * H;
    const go = clamp(s.go);
    const live = s.live * (1 - go);
    // towards the light, and always looking at it
    const k = ease(clamp(go * 1.6));
    const D = D0 * (1 - go) + 0.02;
    const look = h.look;
    const vp = h.view(
      [mix(0, X(mid), k), mix(0, cy, k), 0],
      D,
      (Math.sin(h.time * 0.31) * 0.035 + look.x * 0.085) * live,
      (Math.sin(h.time * 0.23 + 1) * 0.012 - look.y * 0.045) * live,
      this.vp
    );
    const wide = Math.max(0.0035, 1 - Math.cos(1.52 * clamp(s.open)));
    const on = (x: number, y: number, z: number) => {
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      return [(vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w, 1 / T15 / w] as const;
    };
    const lit = s.open * s.shine;
    // two dhadaks and a rest, like a heart
    const p = (h.time % 1.72) / 1.72;
    const pulse = Math.max(Math.exp(-Math.pow((p - 0.14) * 11, 2)), 0.6 * Math.exp(-Math.pow((p - 0.4) * 11, 2))) * (1 - clamp(s.open * 3)) + s.beat;

    // the night
    const foot = on(X(mid), Y(0.9), -30);
    air.sky("dusk", { sun: SUN.dusk, at: [foot[0] * 0.4, foot[1]], show: 0.96 - 0.2 * go, light: 0.92 * s.world, glow: (0.06 + 0.10 * lit) * s.world, rays: 0, stars: 0.9 * s.world, flow: 0.55, seen: s.gate });
    const bank = (q: Bank, i: number) => {
      const [name, x, y, z, tall, light, flip] = q;
      const lamp = name === "diya";
      const side = x < 0 ? -1 : 1;
      const slow = h.time * (0.05 + 0.013 * (i % 4)) + i * 2.1;
      // the wind from the doors blows them aside
      const wind = z > 0 ? ease(s.open) * (0.10 + z * 0.35) * side : 0;
      const w = lamp ? 0.006 : 0.022;
      const flame = lamp ? 1 + 0.10 * Math.sin(h.time * 11 + i * 3) * Math.sin(h.time * 7.3 + i) : 1;
      air.puff(name, vp, X(mid) + (x + wind + Math.sin(slow) * w) * H, Y(1) + (y + Math.sin(slow * 1.7 + 1) * w * 0.35) * H, z * H, {
        h: tall * H * (lamp ? flame : 1),
        light: light * flame * (1 + (lamp ? 0 : 0.28) * lit),
        seen: s.gate * s.world * (lamp ? 1 : 0.97),
        near: 3.2,
        flip,
        shape: lamp ? 0 : 1 + i * 1.7,
        haze: lamp ? 0 : clamp(0.30 - z * 0.12 + (Math.abs(x) - 0.3) * 0.16 - lit * 0.14, 0.12, 0.62),
        air: NIGHT,
        glow: lamp ? 0.6 : 0,
      });
    };
    BEHIND.forEach(bank);

    const [dl, dr] = [X(mid) - X(l), X(r) - X(mid)];
    if (s.open > 0.0005) {
      // behind the doors is heaven
      const at = on(X(mid), cy, 0);
      h.heavenAt([mix(at[0], 0, k), mix(at[1], 0, k)], { vp, at: [(X(l) + X(r)) / 2, cy, -0.02, hh * 1.004], wide: (X(r) - X(l)) / 2 / hh });
      // and the words that are waiting there
      const [p0, p1] = [on(X(l), Y(b), 0), on(X(r), Y(t), 0)];
      const [W, V] = [f.canvas.width / 2, f.canvas.height / 2];
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor((p0[0] + 1) * W), Math.floor((p0[1] + 1) * V), Math.ceil((p1[0] - p0[0]) * W), Math.ceil((p1[1] - p0[1]) * V));
      h.tunnel(f);
      gl.disable(gl.SCISSOR_TEST);
    }
    // two doors, and their hinges are on the outside
    for (const side of [-1, 1]) {
      const u = h.use("leaf");
      bind(0, h.t("gate"), u.uImg);
      gl.uniformMatrix4fv(u.uVP, false, vp);
      // the left one goes first, by a breath
      const turn = 1.52 * clamp(side < 0 ? s.open * 1.02 : s.open * 1.02 - 0.02);
      gl.uniform4f(u.uAt, side < 0 ? X(l) : X(r), cy, 0, hh);
      gl.uniform4f(u.uLeaf, side < 0 ? dl : -dr, turn, side < 0 ? l : r, mid);
      gl.uniform2f(u.uV, t, b);
      gl.uniform4f(u.uLit, clamp(s.open * 1.6), pulse, 1, s.gate);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    let u = h.use("gate");
    const grid = h.sheet();
    bind(0, h.t("gate"), u.uImg);
    bind(1, h.t("gatedepth"), u.uDepth);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform4f(u.uAt, gx, gy, 0, H);
    gl.uniform3f(u.uForm, form, h.picture("gatedepth") ? 0.34 : 0, DOORWAY.deep);
    gl.uniform4f(u.uDoor, l, t, r, b);
    gl.uniform4f(u.uLit, lit, pulse, 1, s.gate);
    gl.uniform2f(u.uSheen, h.time * 0.055 + 0.2, form);
    gl.bindVertexArray(grid.vao);
    gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0);

    // the light that comes through: through a thin gap first, then through the whole doorway
    const a0 = on(X(mid), cy, 0);
    const half = [((dl + dr) / 2) * wide * a0[2], hh * a0[2]];
    u = h.use("rays");
    gl.uniform4f(u.uDoor, a0[0] * f.aspect, a0[1], half[0], half[1]);
    gl.uniform3f(u.uFrom, 0, half[1] * 0.16, mix(1, 0.22, ease(clamp(s.open * 1.2))));
    gl.uniform4f(u.uGlow, s.gate * s.shine * mix(0.34 + 0.24 * pulse, 0.40, ease(s.open)) * (1 - ease(clamp((go - 0.6) / 0.36))), mix(7, 1.5, ease(s.open)), h.time, f.aspect);
    gl.bindVertexArray(quad);
    gl.uniform4f(u.uAt, 0, 0, 1, 1);
    gl.uniform2f(u.uFlat, 1, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // the "I love you"s pour out of it, and gold dust, even while it is closed
    h.sparks(vp, [X(mid), cy, hh, 0.01 + wide * dl * 0.9], s.gate * s.world * (1 - clamp((go - 0.42) * 3.4)), D);
    const gap: [number, number, number, number] = [X(mid), Y(b) + 0.15, hh * 1.7, 0.01 + wide * dl * 0.9];
    air.dust(vp, [0, 0, 0], [1, 1, 1], 150, s.gate * s.world * 0.9, 0.055, 1 + 1.5 * s.open, gap);
    BEFORE.forEach((q, i) => bank(q, i + 7));
    air.petals(vp, [0, gy, 5 - go * 5], [Math.max(6, 11 * f.aspect), 13, 11], f.aspect > 1 ? 44 : 26, s.gate * s.world, 0.085, 0.55, { at: this.text, k: this.text[2] > 0 ? 1 - ease(clamp(s.open * 1.5)) : 0 });
  }
  private vp = new Float32Array(16);
}
