import { BackSide, BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, PerspectiveCamera, RawShaderMaterial, Scene, Sphere, Vector3, Vector4, type Texture } from "three";
import { HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import { jewel, Light } from "../engine/jewel";
import { Rig } from "../engine/rig";
import type { Look, Stage } from "../engine/stage";
import { follow, lift, type Act } from "../film/act";
import { cores, look, nearest, type Answer } from "../film/finger";
import { ease } from "../film/track";
import { after, clamp, cross, dice, dot, place, scaled, smooth, TAU, turn, unit, type V2, type V3 } from "../shape/kit";
import type { Model } from "../shape/pack";
import { ahead, middle } from "../shape/vessel";
import { Motes } from "./motes";
import { pane } from "./room";

/* A vein between two chambers: glass in golden wires, with the light behind it (jewellers call it plique-a-jour).
   With every beat a wave of light runs through. */
const VS = /* glsl */ `${HEAD}
in vec3 position; in vec3 aN; in vec3 aT; in vec2 aU; uniform mat4 viewMatrix, projectionMatrix; uniform float uWide; out vec3 vP, vN, vT; out vec2 vU;
void main() { vec3 p = position - aN * (uWide - 1.); vP = p; vN = aN; vT = aT; vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vN, vT; in vec2 vU; out vec4 o; uniform vec3 uEye, uFrom[3], uTo[3]; uniform vec2 uChange; uniform float uTime, uLen, uLight, uWave; uniform vec4 uTouch[3]; ${NOISE}${LENS}${LIGHT}
void main() {
  vec3 v = normalize(uEye - vP), n = normalize(vN), Y = normalize(vT), X = cross(Y, n); float dist = length(uEye - vP); const float N = 14.; vec2 q = vec2(vU.x * N, vU.y * 2.3); q.x += .16 * sin(q.y * 1.7); vec2 id = floor(q);
  float d1 = 9., d2 = 9.; vec2 r1 = vec2(0.), r2 = vec2(0.), c = vec2(0.);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = id + vec2(i, j), w = vec2(mod(g.x, N), g.y), r = g + vec2(hash(w + 3.1), hash(w * 1.7 + 11.3)) * .82 + .09 - q; float d = dot(r, r); if (d < d1) { d2 = d1; r2 = r1; d1 = d; r1 = r; c = w; } else if (d < d2) { d2 = d; r2 = r; } }
  vec2 way = normalize(r2 - r1 + 1e-5); float e = dot(.5 * (r1 + r2), way), aa = fwidth(e) + .002, W = .038, wire = 1. - smoothstep(W - aa, W + aa, e), h = hash(c + 5.7), h2 = hash(c * 2.3 + 1.9);
  // the colour of this piece of glass; further on they are other ones
  float k = smoothstep(uChange.x, uChange.y, vU.y / uLen + (h2 - .5) * .22); vec3 a = h < .46 ? uFrom[0] : h < .82 ? uFrom[1] : uFrom[2], b = h < .46 ? uTo[0] : h < .82 ? uTo[1] : uTo[2]; vec3 glass = mix(a, b, k);
  float wave = exp(-sq(fract(vU.y / 7.5 - uWave) - .5) * 60.), here = 0.; vec2 own = vU + r1 / vec2(N, 2.3); for (int i = 0; i < 3; i++) { float age = uTime - uTouch[i].z; if (age < 0. || age > 5.) continue; float far = length(vec2((fract(own.x - uTouch[i].x + .5) - .5) * 6.2832, own.y - uTouch[i].y)); here += (exp(-sq((far - age * 2.7) / (.26 + .20 * age))) * exp(-age * .75) + 1.3 * exp(-far * far * 5. - age * 1.8)) * uTouch[i].w; }
  float lamp = ((.10 + .62 * h2 * h2 + .07 * sin(uTime * (.5 + h) + h2 * 40.)) * (.55 + 3.6 * wave) + (.35 + .75 * h2) * 2.6 * here) * uLight;
  float body = smoothstep(.0, .42, e), streak = fbm(vec2(vU.x * 40. + h * 9., vU.y * 7.) + h2 * 20.); float rays = .5 + .5 * sin(atan(r1.y, r1.x) * 34. + h * 9.); vec3 col = pow(glass, vec3(1.30 - .34 * body)) * lamp * (.26 + 1.45 * body * body) * (.70 + .60 * streak) * (1. - .16 * rays * smoothstep(.02, .30, d1));
  vec3 m = normalize(n + (X * (noise(vP.xy * 7. + h * 30.) - .5) + Y * (noise(vP.yz * 7. + h2 * 30.) - .5)) * .28 + (X * way.x + Y * way.y) * .5 * smoothstep(.20, .04, e)); float nv = abs(dot(m, v)), fr = .030 + .42 * pw(1. - nv, 5.); col = col * (1. - fr) + env(reflect(-v, m), .10) * fr * .8;
  // the wire is round
  float s = clamp(e / W, 0., 1.); vec3 g = normalize(n * sqrt(max(1. - s * s, .02)) - (X * way.x + Y * way.y) * s), gold = vec3(1., .66, .28); vec3 L = normalize(uKeyAt - vP); vec3 rim = env(reflect(-v, g), .20) * gold + gold * uKeyCol * .10 * pw(sat(dot(g, normalize(L + v))), 40.) + glass * lamp * .10;
  col = mix(col, rim, wire); col *= .05 + .95 * exp(-dist * .135); o = vec4(col, blur(dist));
}`;
export type Glass = [V3, V3, V3];
export const GLASS: Record<"vein" | "blue" | "red", Glass> = { vein: [[.62, .012, .030], [.86, .045, .060], [.98, .30, .16]], blue: [[.020, .050, .46], [.14, .030, .50], [.030, .24, .56]], red: [[.90, .022, .030], [1.0, .15, .055], [1.0, .42, .20]] };

export class Vessel implements Act {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(60, 1, .008, 40); look: Partial<Look> = { exposure: 1.0, glow: .20, cut: 1.2, vignette: .55, grain: .024, rush: 0 }; readonly entry = new Vector3(); readonly exit: Vector3; readonly opens: number; readonly window;
  readonly light: Light; private rig: Rig; private motes: Motes; private wall: Mesh; private u; private seeds: number[][]; private core: V3[]; private hits = new Map<number, number>(); private next = 0;
  constructor(private stage: Stage, private o: { model: Model; env: Texture; words: Texture; len: number; bend: V2; from: Glass; to: Glass; change: V2; opens?: number }) {
    const { len, bend } = o; this.exit = new Vector3(0, 0, -len); this.opens = o.opens ?? .5; this.window = pane(-len - .02, 0, 1.05); this.window.mesh.visible = false; const L = (this.light = new Light(stage)); L.u.uEnv.value = o.env; L.u.uEnvK.value = .85; L.u.uWords.value = o.words; L.u.uWordsOn.value = 1; L.u.uWordsAt.value.set(1, 1, 0, 0); L.u.uKeyCol.value.set(3.2, 2.2, 1.7); L.u.uBounce.value.set(.30, .06, .04);
    const nu = 80, nv = Math.round(len * 11), P: number[] = [], N: number[] = [], T: number[] = [], U: number[] = [], F: number[] = [];
    for (let j = 0; j <= nv; j++) { const t = -.03 + (j / nv) * 1.045, q = middle(t, len, bend), d = ahead(t, len, bend), x = unit(cross([0, 1, 0], d)), y = cross(d, x); for (let i = 0; i <= nu; i++) { const a = (i / nu) * TAU, c = Math.cos(a), s = Math.sin(a), r: V3 = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; P.push(q[0] + r[0], q[1] + r[1], q[2] + r[2]); N.push(-r[0], -r[1], -r[2]); T.push(...d); U.push(i / nu, t * len); if (i && j) { const b = j * (nu + 1) + i; F.push(b, b - 1, b - nu - 2, b, b - nu - 2, b - nu - 1); } } }
    const g = new BufferGeometry(), put = (n: string, a: number[], k: number) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), k)); put("position", P, 3); put("aN", N, 3); put("aT", T, 3); put("aU", U, 2); g.setIndex(F); g.boundingSphere = new Sphere(new Vector3(), 1e4);
    const v3 = (c: Glass) => c.map((x) => new Vector3(...x)); this.u = { ...L.u, uEnvK: { value: .55 }, uFrom: { value: v3(o.from) }, uTo: { value: v3(o.to) }, uChange: { value: { x: o.change[0], y: o.change[1] } }, uTime: { value: 0 }, uLen: { value: len }, uLight: { value: 3.0 }, uWave: { value: 0 }, uWide: { value: 1 }, /** where the glass was touched: around, along, when, how much */ uTouch: { value: [0, 1, 2].map(() => new Vector4(0, 0, -99, 0)) } };
    this.wall = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: 2, blending: NoBlending })); this.wall.frustumCulled = false; this.rig = new Rig(o.model); this.motes = new Motes(L.u.uLens, { dust: 150, box: [1.5, 1.5, len], mid: [0, 0, -len / 2], seed: 12 }); this.scene.add(this.wall, jewel(this.rig, L, { shadow: false }), this.window.mesh, this.motes.mesh);
    this.core = cores(this.rig.parts); const r = dice(77); this.seeds = this.rig.parts.map(() => [r(), r(), r(), r(), r(), r(), r()]);
  }
  private set(p: number, t: number) {
    const { len, bend } = this.o, u = this.u, breath = 1 + .045 * Math.sin(t * .9); u.uTime.value = t; u.uWave.value = t * .16 + p * .5; u.uWide.value = breath;
    this.rig.parts.forEach((q, i) => {
      if (q.tag === "ring") return void this.rig.set(i, after(q.rest, scaled(breath))); const s = this.seeds[i], x = (s[0] + t * (.010 + .012 * s[6]) + p * .16) % 1, m = middle(x, len, bend), a = s[1] * TAU + t * (s[5] - .5) * .3, w = q.tag === "cell" ? .44 + .30 * s[2] : .50 + .34 * s[2], axis = unit([s[3] - .5, s[4] - .5, s[5] - .5]), size = smooth(.01, .07, x) * (1 - smooth(.84, .94, x)) * (q.tag === "cell" ? .72 + .5 * s[4] : 1);
      this.rig.set(i, after(place(m[0] + Math.cos(a) * w, m[1] + Math.sin(a) * w, m[2]), turn(axis, s[6] * 20 + t * (.25 + .5 * s[2]) + (this.hits.size ? this.whirl(i, t) : 0)))); this.rig.more(i, 0, size, 1);
    }); this.rig.done(); this.motes.u.uTime.value = t; this.motes.u.uPx.value = 1 / this.stage.height; this.motes.u.uDust.value = .9;
  }
  private whirl(i: number, t: number) { const q = t - (this.hits.get(i) ?? 1e9); if (q > 3) this.hits.delete(i); return q > 0 && q < 3 ? TAU * 2 * ease.out(q / 3, 3) : 0; }
  /** along the look until it meets the glass */
  tap(x: number, y: number, _: number, t: number): Answer | null {
    const { len, bend } = this.o, { at, d } = look(this.cam, x, y), i = nearest(this.rig, this.core, this.cam, x, y, (q) => q.tag !== "ring"); if (i >= 0 && !this.hits.has(i)) this.hits.set(i, t);
    for (let k = .2; k < 9; k += .04) {
      const p: V3 = [at[0] + d[0] * k, at[1] + d[1] * k, at[2] + d[2] * k], u = clamp(-p[2] / len, 0, 1), m = middle(u, len, bend), v: V3 = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; if (Math.hypot(...v) < .985 && k < 8.9) continue;
      const a = ahead(u, len, bend), X = unit(cross([0, 1, 0], a)), Y = cross(a, X); this.u.uTouch.value[this.next++ % 3].set((Math.atan2(dot(v, Y), dot(v, X)) / TAU + 1) % 1, u * len, t, 1); break;
    } return { play: [["pluck", 1.1], ["wave", .5, .04]] };
  }
  get sharp() { return this.light.u.uLens.value.x; }
  play(p: number, t: number) {
    const { len, bend } = this.o; this.set(p, t); const at = middle(p, len, bend), q = 1.3 / len, w = smooth(0, .14, p) * (1 - smooth(.80, 1, p)), to = middle(p + q, len, bend), /** straight through both doors, along the bend in between */ e = smooth(0, .20, p) * (1 - smooth(.80, 1, p)), dx = (to[0] - at[0]) * e, dy = (to[1] - at[1]) * e;
    this.stage.shoot(this.cam, { at: new Vector3(...at), to: new Vector3(at[0] + dx, at[1] + dy, at[2] - 1.3), fov: 60, roll: w * .22 * Math.sin(p * TAU), shiftY: lift(this.stage.aspect) }); this.light.u.uLens.value.set(2.1, .55, 1, 0); this.look.rush = .020 * w; this.lamp();
  }
  private lamp() { const c = this.cam.position; this.light.u.uKeyAt.value.set(c.x + .3, c.y + .65, c.z - .9); }
  through(from: PerspectiveCamera, door: Vector3, k: number, t: number) { this.set(0, t); follow(this.cam, from, door, this.entry, k); this.light.u.uLens.value.set(2.1 + from.position.distanceTo(door) * k, .55, 1, 0); this.lamp(); }
  before() { this.light.before(this.cam.position); }
  dispose() { this.rig.dispose(); this.light.dispose(); this.wall.geometry.dispose(); }
}
export { BackSide };
