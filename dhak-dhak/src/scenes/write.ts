import { BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, NormalBlending, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import { Rig } from "../engine/rig";
import type { Stage } from "../engine/stage";
import { ink, penAt, strokes, type Line, type Way } from "../lib/pen";
import { ARM, BOARD, PAPER, PRINT, reach } from "../shape/desk";
import { after, go, mix, place, smooth, turn, way as dir, type M, type V3 } from "../shape/kit";
import type { Model } from "../shape/pack";
import { aside, clamp, fit, lift, tallness, type View } from "../film/act";
import { look, type Answer } from "../film/finger";
import { track, ease } from "../film/track";
import { Flame } from "./flame";
import { Kisses } from "./kisses";
import { Sparks } from "./sparks";
import { Room, TABLE, type Hall } from "./room";

/* Chamber four, emerald and candle light. It writes. */
const VS = /* glsl */ `${HEAD}
in vec4 position; in float aS; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uSun; out float vE, vT; out vec3 vP; out vec4 vS; void main() { vec4 w = modelMatrix * vec4(position.xy, .0022, 1.); vP = w.xyz; vE = position.z; vT = aS; vS = uSun * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = /* glsl */ `${HEAD}
in float vE, vT; in vec3 vP; in vec4 vS; out vec4 o; uniform vec3 uEye, uN; uniform float uAt; ${NOISE}${LENS}${LIGHT}
void main() { if (vT > uAt) discard; float wet = exp(-(uAt - vT) * 34.); vec3 v = normalize(uEye - vP), n = normalize(uN); float e = 1. - vE * vE; vec3 ink = mix(vec3(.052, .0014, .0055), vec3(.036, .0006, .0035), wet) * (.8 + .5 * noise(vP.xy * 300.)); vec3 c = ink * around(n) * 1.4 + ink * uKeyCol * shade(vS, 1.) * .35 + env(reflect(-v, n), .12) * (.008 + .05 * wet) * e; o = vec4(c, blur(length(uEye - vP))); }`;
const HINGE = [.79, .012];
export class Write extends Room {
  private rig: Rig; private ink: Mesh; private way: Way; private pen; private flames: Flame[] = []; private at: Record<string, number[]> = {}; private kisses: Kisses; private sparks = new Sparks(60, .55); /** when the candles noticed her */ private gust = -99;
  constructor(stage: Stage, o: Hall & { desk: Model; photo: Texture | null; lines: Line[]; spot: { x: number; y: number; a: number } }) {
    const { photo, spot } = o; super(stage, o, { gain: .80, env: 1.05, lamps: .40, pale: .35, key: .62, keyAt: [-1.5, 3.0, 2.4], foot: [.58, .40, .10, .85] }); this.now = { time: 0, door: 0, pen: 0, rest: 0 }; this.rig = new Rig(o.desk);
    const board = (this.board = after(place(0, TABLE, 0), BOARD)); this.rig.parts.forEach((p, i) => { (this.at[p.tag] ??= []).push(i); if (["desk", "paper", "candle", "well"].includes(p.tag)) this.rig.set(i, after(place(0, TABLE, 0), p.rest)); });
    const pic = after(board, turn([0, 0, 1], spot.a, [spot.x, spot.y, .004])); this.rig.set(this.at.photo[0], pic); this.rig.set(this.at.clip[0], after(pic, turn([0, 0, 1], .10, [-PRINT.w / 2 + .055, PRINT.h / 2 - .022, .008]))); if (!photo) for (const t of ["photo", "clip"]) this.rig.more(this.at[t][0], 0, 0);
    this.light.u.uPrint.value = photo ?? this.light.u.uPrint.value; this.stand(this.rig);
    const q = ink(strokes(o.lines), { thin: .00150, thick: .0044 }), g = new BufferGeometry(); this.way = q.way; g.setAttribute("position", new BufferAttribute(q.P, 4)); g.setAttribute("aS", new BufferAttribute(q.S, 1)); g.setIndex(new BufferAttribute(new Uint32Array(q.F), 1)); g.boundingSphere = new Sphere(new Vector3(), 1e4); const n = dir(board, [0, 0, 1]);
    this.pen = { ...this.light.u, uAt: { value: 0 }, uN: { value: new Vector3(...n) } }; this.ink = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.pen, blending: NoBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.ink.frustumCulled = false; this.ink.matrixAutoUpdate = false; const m = board; this.ink.matrix.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1); this.kisses = new Kisses({ ...this.pen, uTime: this.sparks.u.uTime }, this.ink.matrix, this.way, photo ? spot : null); this.scene.add(this.ink, this.kisses.mesh, this.sparks.mesh);
    for (const i of this.at.candle) { const p = this.rig.parts[i].rest, h = p[9] < 0 ? .30 : .20, f = new Flame(this.light.u.uLens, [p[9] + .006, p[10] + TABLE + h + .018, p[11]], p[9] < 0 ? 1.0 : .86); this.flames.push(f); this.scene.add(f.mesh); } this.look = { ...this.look, exposure: 1.0, glow: .11, cut: 1.9 };
  }
  private board: M;
  /** where the tip of the pen is right now, for the sound */
  tip(): V3 { const p = penAt(this.way, this.now.pen); return go(this.board, [p.x, p.y, 0]); }
  update() {
    super.update(); const n = this.now, r = this.rig, p = penAt(this.way, n.pen), k = ease.both(Math.min(1, n.rest * 2)), x = mix(p.x, .0, k), y = mix(p.y, .42, k), up = Math.max(p.up * .014, k > 0 ? .05 * Math.sin(Math.min(1, k * 2) * Math.PI / 2) : 0), arms = reach(x, y); this.pen.uAt.value = n.pen >= 1 ? 2 : n.pen;
    const lift = after(place(0, HINGE[0], HINGE[1]), after(turn([1, 0, 0], -2.55 * ease.both(Math.max(0, n.rest * 1.5 - .5))), place(0, -HINGE[0], -HINGE[1]))), put = (i: number, m: M) => r.set(i, after(this.board, after(lift, m))); put(this.at.seat[0], place()); arms.forEach((a, i) => { put(this.at.upper[i], turn([0, 0, 1], a.u, [a.p[0], a.p[1], ARM.z - .022 + i * .012 + up * .3])); put(this.at.fore[i], turn([0, 0, 1], a.f, [a.e[0], a.e[1], ARM.z - .022 + i * .012 + up])); put(this.at.cog[i], turn([0, 0, 1], a.u + (i ? Math.PI / 36 : 0), [a.p[0], a.p[1], .026])); });
    put(this.at.pen[0], place(x, y, up + .0022)); r.done(); const g = n.time - this.gust, blow = g >= 0 && g < 4 ? Math.exp(-g * 1.7) * smooth(0, .10, g) : 0; this.sparks.u.uTime.value = n.time; this.sparks.u.uPx.value = 1 / this.stage.height; this.sparks.mesh.visible = g >= 0 && g < 1.2; this.flames.forEach((f, i) => f.update(n.time + i * 7.3, blow)); const fl = 1 + .30 * blow + .05 * Math.sin(n.time * 11) * Math.sin(n.time * 4.7) + .03 * Math.sin(n.time * 23); this.light.u.uKeyCol.value.set(3.1, 2.55, 1.85).multiplyScalar(.62 * fl);
  }
  /** she touches the letter: a small heart of ink stays there. The candles feel her hand */
  tap(x: number, y: number, p: number, t: number): Answer | null {
    if (p > .86) return null; const { at, d } = look(this.cam, x, y), m = this.board, v = [at[0] - m[9], at[1] - m[10], at[2] - m[11]], on = (k: number, q: readonly number[]) => q[0] * m[k] + q[1] * m[k + 1] + q[2] * m[k + 2], k = -on(6, v) / (on(6, d) || -1), X = on(0, v) + on(0, d) * k, Y = on(3, v) + on(3, d) * k; this.gust = t;
    for (const f of this.flames) this.sparks.fly(f.at[0], f.at[1] + .05, f.at[2], t, 7); const there = k > 0 && Math.abs(X) < PAPER.w / 2 && Math.abs(Y) < PAPER.h / 2 && this.kisses.leave(X, Y, t); return { play: there ? [["pluck", 1.1], ["pen", 1.6], ["pen", 1.2, .16]] : [["pluck", .8]] };
  }
  readonly opens = .80;
  private made = -1; private track: (p: number) => number[] = () => [];
  private path(p: number) {
    const a = this.stage.aspect; if (a !== this.made) {
      this.made = a; const D = mix(2.12, 2.36, tallness(a)), c0 = go(this.board, [0, .035, 0]), N = dir(BOARD, [0, 0, 1]), at: V3 = [c0[0], c0[1] + N[1] * D, c0[2] + N[2] * D], near: V3 = [c0[0], c0[1] + N[1] * D * .62 + .10, c0[2] + N[2] * D * .62];
      this.track = track([[-.1, 0, -.02, 4.7, 0, -.02, 1, 0, 1, 60], [0, 0, -.02, 4.3, 0, -.02, 0, 0, 1, 60], [.10, -.42, .12, 2.5, -.05, -.62, 0, .2, 2.6, 54], [.20, near[0], near[1], near[2], 0, c0[1] + .20, c0[2] - .12, .52, D * .66, 44], [.42, near[0], near[1], near[2], 0, c0[1] + .10, c0[2] - .07, .52, D * .66, 44], [.58, ...at, ...c0, 1.05, D, 42], [.84, at[0], at[1] + .02, at[2], ...c0, 1.05, D, 42], [.915, 0, .34, .15, 0, .10, -3, .1, 1, 58], [.945, 0, .24, -.62, 0, .0, -5, .1, 1, 59], [1, 0, -.02, -3.93, 0, -.02, -8, 0, 1, 60], [1.1, 0, -.02, -5.2, 0, -.02, -9, 0, 1, 60]]);
    } return this.track(p);
  }
  protected moment(p: number, t: number): View {
    const n = this.now, a = this.stage.aspect; n.time = t; n.pen = clamp((p - .11) / .53); n.rest = clamp((p - .65) / .11); n.door = ease.both((p - .85) / .10);
    // while it writes close by, the eye goes along with the pen
    let x = 0; for (let i = -4; i <= 4; i++) x += penAt(this.way, clamp(n.pen + i * .004)).x / 9; const close = smooth(.12, .20, p) * (1 - smooth(.43, .57, p)) * mix(.45, .72, tallness(a));
    const v = this.path(p); return { at: new Vector3(v[0] + x * close * .8, v[1], v[2]), to: new Vector3(v[3] + x * close, v[4], v[5]), fov: fit(v[6], v[7], a, v[8]), shiftX: aside(p, a), shiftY: lift(a) };
  }
  dispose() { super.dispose(); }
}
export { NormalBlending, PAPER };
