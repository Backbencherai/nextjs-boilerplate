import { signal } from "@preact/signals";
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3 } from "three";
import type { Stage } from "../engine/stage";
import type { Roof } from "../roof/roof";
import { lettering, scatter } from "../space/letters";
import { clamp, solid, type Uniforms } from "../space/view";
import { load, save } from "../lib/store";
import { play } from "../app/sound";

/* A word in the stars above the roof. The stars leave their places and stand together until one can read it. */
const N = 2600;
const V = /* glsl */ `in vec3 position; in vec4 from, to; in vec2 more; uniform vec3 uEye, uRight, uUp, uFwd; uniform float uK, uShow, T, uPx, uWide; uniform vec2 uTan; out vec2 vQ; out vec3 vC;
void main() {
  float k = clamp(uK * 1.7 - more.x * .7, 0., 1.); k = k * k * k * (k * (k * 6. - 15.) + 10.); vec2 a = from.xy * uTan * 1.15, b = to.xy; float arc = sin(3.14159 * k); vec2 p = mix(a, b, k) + vec2(a.y, -a.x) * arc * .22 * (more.x - .5) * 2.; p += .0016 * vec2(sin(T * 1.3 + more.y * 40.), cos(T * 1.1 + more.x * 50.)) * k;
  float tw = .72 + .28 * sin(T * (2. + more.y * 3.) + more.x * 60.), s = mix(from.z, to.z, k); vec3 c = mix(vec3(.78, .86, 1.), vec3(1., .84, .62), step(.62, more.y)); vC = c * mix(from.w * .8, to.w, k) * tw * uShow * (1. + arc * .8); vQ = position.xy;
  vec3 w = uEye + (uFwd + uRight * p.x + uUp * p.y) * 60.; float z = 60. * s * uPx; w += (uRight * position.x + uUp * position.y) * z; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const F = /* glsl */ `in vec2 vQ; in vec3 vC; void main() { float r = dot(vQ, vQ); if (r > 1.) discard; float g = exp(-r * 7.) * 1.6 + exp(-r * 40.) * 5. ; o = vec4(vC * g * (1. - r), 0.); }`;

export class Wish {
  readonly text = signal(load("dv-sky", "")); private u: Uniforms; private mesh: Mesh; private to: InstancedBufferAttribute; private k = 0; private want = 0; private on = 0; private vis = 0; private busy = 0; private from: Float32Array; private more: Float32Array;
  constructor(private stage: Stage, private roof: Roof) {
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N; let q = 31; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647), from = new Float32Array(N * 4), more = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const big = Math.pow(r(), 9); from.set([(r() * 2 - 1), (r() * 2 - 1), 1.6 + big * 4.2, .10 + .30 * r() + big * 1.2], i * 4); more.set([r(), r()], i * 2); } this.from = from; this.more = more; g.setAttribute("from", new InstancedBufferAttribute(from, 4)); g.setAttribute("more", new InstancedBufferAttribute(more, 2)); this.to = new InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute("to", this.to);
    this.u = { uEye: { value: new Vector3() }, uRight: { value: new Vector3() }, uUp: { value: new Vector3() }, uFwd: { value: new Vector3() }, uK: { value: 0 }, uShow: { value: 0 }, T: stage.time, uPx: { value: .001 }, uWide: { value: 1 }, uTan: { value: { x: 1, y: 1 } } }; this.mesh = new Mesh(g, solid(V, F, this.u, { blend: "add", depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -15; this.mesh.visible = false; roof.scene.add(this.mesh);
  }
  show(yes: boolean) { this.on = yes ? 1 : 0; if (yes) { this.mesh.visible = true; if (this.text.value) void this.write(this.text.value, true); } }
  /** the stars stand together as these words */
  async write(text: string, quiet = false) {
    const me = ++this.busy; text = text.trim(); this.text.value = text; save("dv-sky", text); this.want = 0; if (!text) return; const tall = this.stage.aspect < .9, max = tall ? 9 : 16, words = text.split(/\s+/), lines: string[] = []; for (const w of words) { const l = lines[lines.length - 1]; if (l !== undefined && (l + " " + w).length <= Math.max(max, ...words.map((x) => x.length))) lines[lines.length - 1] = `${l} ${w}`; else lines.push(w); }
    const { canvas, aspect, fill } = await lettering(lines, { weight: 600, gap: 1.2, px: 160 }), p = scatter(canvas, N, .55, 9); await new Promise((r) => setTimeout(r, this.k > .05 ? 900 : 60)); if (me !== this.busy) return;
    const tan = this.u.uTan.value as { x: number; y: number }, wide = Math.min((tan.x * (tall ? 1.80 : 1.30)) / fill, tan.y * (tall ? .95 : 1.05) * aspect), a = this.to.array as Float32Array, { from, more } = this; for (let i = 0; i < N; i++) { const spare = i % 7 === 0, b = more[i * 2], c = more[i * 2 + 1]; a.set(spare ? [from[i * 4] * tan.x * 1.1, from[i * 4 + 1] * tan.y * 1.1, 1.5, .16] : [p[i * 2] * wide, p[i * 2 + 1] * wide + tan.y * (tall ? .22 : .16), 1.5 + b * b * 1.8, .34 + .5 * c], i * 4); }
    this.to.needsUpdate = true; this.k = 0; this.want = 1; if (!quiet) { play("stars", 1); play("chime", 4, .9); }
  }
  tick(t: number, dt: number, up: number) {
    void t; this.vis = clamp(this.vis + clamp(this.on - this.vis, -dt * 1.5, dt * .8)); if (!this.vis && !this.on) { this.mesh.visible = false; return; } this.k = clamp(this.k + clamp(this.want - this.k, -dt * .9, dt * .42)); const c = this.roof.cam, e = c.matrixWorld.elements, u = this.u, f = Math.tan((c.fov * Math.PI) / 360); (u.uEye.value as Vector3).copy(c.position); (u.uRight.value as Vector3).set(e[0], e[1], e[2]); (u.uUp.value as Vector3).set(e[4], e[5], e[6]); (u.uFwd.value as Vector3).set(-e[8], -e[9], -e[10]); const tan = u.uTan.value as { x: number; y: number }; tan.x = f * this.stage.aspect; tan.y = f; u.uPx.value = ((2 * f) / this.stage.height) * Math.max(1, this.stage.dpr * .8); u.uK.value = this.k; u.uShow.value = this.vis * up;
  }
}
