import { BufferAttribute, BufferGeometry, Group, Mesh, SphereGeometry, Vector3, type Data3DTexture } from "three";
import { HUE } from "../engine/hue";
import { solid, type Uniforms } from "./view";

/* The sun: boiling light, a crown of fire around it, and bows of gas along its edge. */
const V = /* glsl */ `in vec3 position, normal; out vec3 vN, vP, vO; void main() { vO = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `in vec3 vN, vP, vO; uniform sampler3D uN; uniform float T, uK, uLit; uniform mat3 uHue;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), p = normalize(vO); float mu = max(dot(N, V), 0.);
  vec3 w = texture(uN, p * .55 + vec3(0., T * .004, 0.)).rga - .5, w2 = texture(uN, p * 1.7 + w * .3 - T * .006).gra - .5;
  float a = texture(uN, p * 1.5 + w * .30 + T * .010).b, b = texture(uN, p * 4.6 + w2 * .16 - T * .016).b, c = texture(uN, p * .9 + w2 * .22 + .3).g, d = texture(uN, p * 9. + w2 * .2).b;
  float h = a * .42 + b * .30 + c * .50 + d * .14 + w.x * .25; float spot = (1. - smoothstep(.27, .36, texture(uN, p * .62 + w * .12 + .55).r));
  vec3 col = mix(vec3(.78, .09, .015), vec3(1., .40, .07), smoothstep(.22, .55, h)); col = mix(col, vec3(1., .74, .28), smoothstep(.48, .80, h)); col = mix(col, vec3(1., .95, .78), smoothstep(.78, 1.08, h));
  col *= mix(1., .28, spot * (1. - smoothstep(.40, .62, h))); float limb = .42 + .58 * pow(mu, .55); vec3 o_ = col * limb * (1.15 + 1.5 * smoothstep(.6, 1.05, h)) * 1.35 + vec3(1., .42, .12) * pw(1. - mu, 3.) * 1.1;
  o = vec4(max(uHue * o_, 0.) * uK * uLit, 0.);
}`;
const CV = /* glsl */ `in vec3 position; uniform vec3 uRight, uUp; uniform float uWide; out vec2 vQ; void main() { vec3 c = modelMatrix[3].xyz; float s = length(modelMatrix[0].xyz), D = max(distance(cameraPosition, c) / s, 1.2); float limb = (D - 1.) / sqrt(D * D - 1.); vQ = position.xy * uWide / limb; vec3 to = normalize(cameraPosition - c); gl_Position = projectionMatrix * viewMatrix * vec4(c + to * s * 1.0 + (uRight * position.x + uUp * position.y) * s * uWide, 1.); }`;
const CF = /* glsl */ `in vec2 vQ; uniform sampler3D uN; uniform float T, uK, uLit, uWide, uFar; uniform mat3 uHue;
void main() {
  float r = length(vQ), e = r - 1.; if (r > uWide) discard; vec2 d = vQ / max(r, 1e-3); float in_ = smoothstep(.975, 1.0, r);
  float n = texture(uN, vec3(d * .55, e * .12 - T * .012)).r, m = texture(uN, vec3(d * 1.6, e * .3 - T * .02 + .4)).b, k = texture(uN, vec3(d * 4.2, e * .5 - T * .03)).g;
  float rays = .45 + 1.1 * smoothstep(.35, .75, n * .7 + m * .3); float glow = exp(-e * 5.5) * .95 + exp(-e * 1.7) * .22 * rays + .030 / (e * e + .10) * (1. - smoothstep(0., uWide - 1., e));
  // bows of gas at the edge
  vec3 q = vec3(d * 1.15, .2 + T * .003); float base = texture(uN, q).g, high = .03 + .26 * smoothstep(.45, .95, base); float loop_ = texture(uN, vec3(d * 3.1, e * 2.2 + T * .008)).g; float bow = (1. - smoothstep(high * .35, high, e)) * smoothstep(.45, .85, loop_ + .25 * k) * smoothstep(.40, .7, base);
  vec3 c = mix(vec3(1., .28, .07), vec3(1., .72, .38), exp(-e * 2.6)) * glow * (.75 + .5 * m) + vec3(1., .26, .10) * bow * 1.9; o = vec4(max(uHue * c, 0.) * in_ * uK * uLit * mix(1., .8, uFar), 0.);
}`;
export class Sun {
  readonly group = new Group(); readonly u: Uniforms;
  constructor(noise: Data3DTexture, time: { value: number }) {
    this.u = { uN: { value: noise }, T: time, uK: { value: 1 }, uLit: { value: 1 }, uRight: { value: new Vector3() }, uUp: { value: new Vector3() }, uWide: { value: 6 }, uFar: { value: 0 }, uHue: HUE };
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const ball = new Mesh(new SphereGeometry(1, 96, 64), solid(V, F, this.u)), crown = new Mesh(g, solid(CV, CF, this.u, { blend: "add", depthWrite: false })); crown.renderOrder = 2; crown.frustumCulled = false; this.group.add(ball, crown);
  }
}
