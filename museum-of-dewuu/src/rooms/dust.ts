import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, GLSL3, OneFactor, Points, RawShaderMaterial, Vector3, ZeroFactor } from "three";
import { HEAD } from "../engine/glsl";
import type { Stage } from "../engine/stage";

/** light that is added to the picture and leaves its alpha alone (alpha says "this is a photo", see post.ts) */
export const GLOW = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const;

/** fine dust in the air: only seen where light falls on it */
export class Dust {
  readonly points: Points;
  readonly u = { uK: { value: 0 }, uWarm: { value: new Vector3(1, 0.74, 0.44) }, uLight: { value: new Vector3() }, uAim: { value: new Vector3() }, uTorch: { value: 0 }, uPx: { value: 1 } };
  constructor(private stage: Stage, n = 520, size = new Vector3(6.4, 4.6, 12)) {
    const g = new BufferGeometry(), p = new Float32Array(n * 4);
    for (let i = 0; i < p.length; i++) p[i] = Math.random();
    g.setAttribute("position", new BufferAttribute(p, 4));
    const m = new RawShaderMaterial({
      glslVersion: GLSL3, ...GLOW,
      uniforms: { ...this.u, uEye: stage.eye, uTime: stage.time, uSize: { value: size } },
      vertexShader: /* glsl */ `${HEAD}
in vec4 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye, uSize, uLight, uAim; uniform float uTime, uPx, uTorch, uK; out float vK;
void main() {
  vec3 p = position.xyz * uSize + vec3(sin(uTime * .11 + position.w * 40.) * .4, uTime * (.012 + .02 * position.w), cos(uTime * .09 + position.w * 70.) * .4);
  // the cloud of dust always surrounds us
  vec3 o = vec3(-uSize.x * .5, .1, uEye.z - uSize.z * .8);
  p.z = mod(p.z - o.z, uSize.z) + o.z; p.y = mod(p.y, uSize.y) + .1; p.x -= uSize.x * .5;
  vec4 q = viewMatrix * vec4(p, 1.);
  float d = -q.z, tw = .6 + .4 * sin(uTime * (1. + position.w * 2.) + position.w * 90.);
  vec3 l = p - uLight; float r = length(l);
  float cone = smoothstep(.90, .995, dot(l / r, normalize(uAim - uLight))) / (.4 + r * r * .5);
  vK = (uK * .20 + uTorch * cone * 1.6) * tw * smoothstep(.25, .9, d) * smoothstep(9., 4., d);
  gl_PointSize = clamp((.010 + .014 * position.w) * uPx / d, 1.5, 26.);
  gl_Position = projectionMatrix * q;
}`,
      fragmentShader: /* glsl */ `${HEAD}
in float vK; uniform vec3 uWarm; out vec4 o; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; o = vec4(uWarm * vK * (1. - r) * (1. - r), 0.); }`,
    });
    this.points = new Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    stage.scene.add(this.points);
    stage.noMirror.push(this.points);
  }
  update() {
    const c = this.stage.cam;
    this.u.uPx.value = this.stage.height / Math.tan((c.fov * Math.PI) / 360);
    this.points.visible = this.u.uK.value > 0.001 || this.u.uTorch.value > 0.001;
  }
}
