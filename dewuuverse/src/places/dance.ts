import { signal } from "@preact/signals";
import { BufferAttribute, BufferGeometry, Mesh, Vector3, type RawShaderMaterial } from "three";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import { plot } from "../content";
import { crop } from "../photos";
import { play } from "../app/sound";
import { buzz } from "../lib/haptic";
import { ORBITS } from "../space/system";
import { clamp, solid, type Uniforms } from "../space/view";
import type { Home } from "./home";

/* The dancing world. She turns it with a finger, and three evenings dance around it in a circle.
   In front nothing ever covers a photo. Behind the world one sees the painted back of the card. */
const V = /* glsl */ `in vec3 position; uniform vec3 uAt, uRight, uUp; uniform vec2 uHalf; uniform float uTurn; out vec2 vQ; void main() { vQ = position.xy; vec3 w = uAt + uRight * position.x * uHalf.x * uTurn + uUp * position.y * uHalf.y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const F = /* glsl */ `in vec2 vQ; uniform sampler2D tPic; uniform vec2 uHalf; uniform vec4 uCrop; uniform float uK, uDark, uTurn, uBack;
float in1(float d, float e, float w) { return 1. - smoothstep(e - w, e + w, d); }
vec3 back(vec2 q) {
  float r = length(q), a = atan(q.y, q.x + 1e-5), w = fwidth(q.x) + fwidth(q.y), k = 6.2832 / 18., b = mod(a + k * .5, k) - k * .5; vec3 cream = vec3(1., .93, .84), col = vec3(.42, .010, .11);
  vec2 c = vec2(.94, 1.29) - abs(q); float l = length(c); col = mix(col, cream, in1(l, .54, w)); col = mix(col, vec3(.030, .055, .34), in1(l, .50, w)); col = mix(col, vec3(1., .50, .02), in1(l, .20 + .04 * cos(atan(c.y, c.x + 1e-5) * 12.), w));
  col = mix(col, cream, in1(r, .80 + .025 * cos(a * 18.), w)); col = mix(col, vec3(.025, .26, .055), in1(r, .755 + .025 * cos(a * 18.), w)); col = mix(col, cream, in1(length(r * vec2(cos(b), sin(b)) - vec2(.645, 0.)), .042, w));
  col = mix(col, cream, in1(r, .53, w)); col = mix(col, vec3(.42, .010, .11), in1(r, .50, w)); col = mix(col, vec3(1., .50, .02), in1(r, .33 + .10 * cos(a * 8.), w)); return mix(col, vec3(.62, .02, .05), in1(r, .13, w));
}
void main() { vec2 p = vQ * uHalf, h = uHalf, c = h - uHalf.x * .085; vec2 q = abs(p) - c; float r = uHalf.x * .085, d = length(max(q, 0.)) - r; float w = fwidth(d) + 1e-5, a = (1. - smoothstep(-w, w, d)); if (a < .02) discard; vec2 inn = abs(p) - (h - uHalf.x * .06); float edge = smoothstep(-w, w, max(inn.x, inn.y)); vec2 u = vec2(p.x * sign(uTurn), p.y) / (h - uHalf.x * .06) * .5 + .5; vec3 pic = texture(tPic, vec2(uCrop.x + u.x * uCrop.z, 1. - uCrop.y - (1. - u.y) * uCrop.w)).rgb; if (uBack > .5) pic = back(p / uHalf.x); vec3 col = mix(pic, vec3(1., .93, .84), edge) * uDark; o = vec4(col * uK * a, a); }`;

const Q = new Vector3();
export class Dance {
  /** where the words begin, in pixels from the top: no photo ever hangs lower than that */ private low = 0;
  readonly rounds = signal(0); private all: { mesh: Mesh<BufferGeometry, RawShaderMaterial>; u: Uniforms; id: string }[] = []; private a = .6; private v = 0; private k = 0; private want = 0; private held = false; private beat = 0; private sum = 0;
  constructor(private stage: Stage, private home: Home) {}
  private async make() {
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.all = await Promise.all(plot.dancers.map(async (id) => { const c = crop(id, .74), u: Uniforms = { tPic: { value: await tex(`/photos/${id}.webp`, { sharp: 4 }) }, uAt: { value: new Vector3() }, uRight: { value: new Vector3() }, uUp: { value: new Vector3() }, uHalf: { value: { x: .74 * .5, y: .5 } }, uCrop: { value: { x: c[0], y: c[1], z: c[2], w: c[3] } }, uTurn: { value: 1 }, uBack: { value: 0 }, uK: { value: 0 }, uDark: { value: 1 } }; const mesh = new Mesh(g, solid(V, F, u, { blend: "over", side: 2 })); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; this.home.scene.add(mesh); return { mesh, u, id }; }));
  }
  private made: Promise<void> | null = null;
  on(yes: boolean) { this.want = yes ? 1 : 0; if (yes) { this.made ??= this.make(); this.home.extra = (dt) => this.tick(dt); if (Math.abs(this.v) < .3) this.v = .55; } }
  /** the finger: dx in parts of the screen */
  drag(dx: number, dt: number) { this.held = true; this.v = clamp(this.v * .6 + (dx * 5.2) / Math.max(.008, dt) * .4, -11, 11); }
  release() { this.held = false; }
  push(f = 1) { this.v = clamp(this.v + 3.2 * f, -11, 11); }
  get speed() { return Math.abs(this.v); }
  private tick(dt: number) {
    const h = this.home, o = ORBITS.garba, at = h.sys.at.garba, e = h.cam.matrixWorld.elements; this.k += clamp(this.want - this.k, -dt * 1.6, dt * 1.1); if (!this.all.length) return; if (this.k <= 0 && !this.want) { this.all.forEach((d) => (d.mesh.visible = false)); h.extra = null; h.sys.balls.garba.mesh.rotation.y += 0; return; }
    if (!this.held) this.v += (Math.sign(this.v || 1) * .42 - this.v) * (1 - Math.exp(-dt * .55)); const da = this.v * dt; this.a += da; this.held = false; this.sum += Math.abs(da) * (this.want ? 1 : 0); this.rounds.value = Math.floor(this.sum / 6.2832);
    h.sys.balls.garba.mesh.rotation.y = this.a * 1.0; const step = Math.floor(this.a / (Math.PI / 3)); if (step !== this.beat) { this.beat = step; if (this.want) { play("stick", .35 + Math.min(.5, this.speed * .06)); if (this.speed > 2.4) buzz(5); } }
    const tall = this.stage.aspect < .9, H = this.stage.cssH, f = (h.cam.projectionMatrix.elements[5] * H) / 2, R = o.size * (tall ? 1.16 : 1.72), right = new Vector3(e[0], e[1], e[2]), up = new Vector3(e[4], e[5], e[6]), back = new Vector3(e[8], e[9], e[10]), big = o.size * (tall ? .66 : .74) * (this.k * this.k * (3 - 2 * this.k)); if (h.floor) this.low = h.floor; const end = this.low || H;
    this.all.forEach((d, i) => { const a = this.a + (i * 6.2832) / 3, x = Math.sin(a), z = Math.cos(a), jump = Math.abs(Math.sin(this.a * 3 + i)) * Math.min(.16, this.speed * .035); const p = (d.u.uAt.value as Vector3).copy(at).addScaledVector(right, x * R * this.k).addScaledVector(back, z * R * (tall ? .92 : .5) * this.k + .02).addScaledVector(up, (-.10 - z * (tall ? .30 : .10) + jump) * o.size), lean = (d.u.uUp.value as Vector3).copy(up).addScaledVector(right, -x * .10).normalize(); (d.u.uRight.value as Vector3).copy(right); const face = Math.cos(a * 1); d.u.uTurn.value = face > -.12 && face < .12 ? .12 : Math.max(.12, Math.min(1, Math.abs(face) * 1.25));
      const deep = -Q.copy(p).applyMatrix4(h.cam.matrixWorldInverse).z, s = Math.min(big, ((end - 34) * deep) / (2 * f)); // all four corners stay on the screen and above the words
      const W = this.stage.cssW; let l = 1e9, r = -1e9, low = -1e9; for (let i = 0; i < 4; i++) { Q.copy(p).addScaledVector(right, (i & 1 ? 1 : -1) * .74 * s * (d.u.uTurn.value as number)).addScaledVector(lean, i & 2 ? s : -s).project(h.cam); const X = (Q.x * .5 + .5) * W; l = Math.min(l, X); r = Math.max(r, X); low = Math.max(low, (.5 - Q.y * .5) * H); }
      const over = low - end + 14, off = Math.max(0, 6 - l) - Math.max(0, r - W + 6); if (over > 0) p.addScaledVector(up, (over * deep) / f); if (off) p.addScaledVector(right, (off * deep) / f);
      d.u.uHalf.value = { x: .74 * s, y: s }; d.u.uK.value = Math.min(1, this.k * 1.4); d.u.uDark.value = .55 + .45 * clamp(z * .8 + .55); d.mesh.visible = this.k > .01; d.mesh.renderOrder = z > 0 ? 9 : 7; d.mesh.material.depthTest = z <= 0; d.u.uBack.value = z > 0 ? 0 : 1; });
  }
}
