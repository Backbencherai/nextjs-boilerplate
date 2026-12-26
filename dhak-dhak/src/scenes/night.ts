import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix3, Matrix4, Mesh, NoBlending, OneFactor, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, ZeroFactor, type Texture } from "three";
import { CURVE, HEAD, LENS } from "../engine/glsl";
import type { Light } from "../engine/jewel";
import { Screen } from "../engine/post";
import type { Size } from "../shape/frame";
import { clamp, dice, mix, smooth } from "../shape/kit";

/* Behind the glass of the last picture lies the evening on which it was taken. The two stand in it as one solid layer that
   never changes. The garden with its lamps is further away, and strings of small lights hang in between. Seen from the place
   where the picture hangs, all of it is exactly the photo, and that is why one can simply walk in. */
/** how far behind the glass the two stand, and the garden */
export const TWO = 5, GARDEN = 7;
/** in widths of the photo, from its lower left corner: what the picture of the whole garden shows */
const RECT = [-2.5 / 1.08 + .5, -1.1 / 1.533 + .5, 1.7 / 1.08 + .5, 1.15 / 1.533 + .5] as const, CUT = 337 / 1012;

const SPACE = /* glsl */ `
uniform vec4 uTouch[3]; uniform float uAspect;
/* she has touched the screen: a ring of light runs through all lamps */
float glad(vec2 at, float now) { float g = 0.; for (int i = 0; i < 3; i++) { float q = now - uTouch[i].z, r = length((at - uTouch[i].xy) * vec2(uAspect, 1.)); if (q > 0. && q < 5.) g += exp(-sq((r - q * 1.05) / (.13 + .13 * q))) * exp(-q * .75) + .7 * exp(-r * r * 26. - q * 2.6); } return g; }
uniform vec3 uFrom, uFar; uniform vec2 uHalf; uniform sampler2D uDeep; uniform float uParts; uniform vec3 uFoot;
/* the photo ends at their knees: down there the evening is dark */
float foot(float y) { return 1. - uFoot.x * smoothstep(uFoot.y, uFoot.z, y); }
/* everything is measured in the photo: where does this look meet a layer that stands z behind the glass? */
vec2 meet(vec3 d, float z, out float t) { t = (-z - uFrom.z) / d.z; return (uFrom.xy + d.xy * t) * uFar.z / (uFar.z + z) / (2. * uHalf) + .5; }
vec3 part(float k, vec2 p) { return textureLod(uDeep, vec2((k + clamp(p.x, .003, .997)) / uParts, clamp(p.y, .002, .998)), 0.).rgb; }
float within(vec2 p) { vec2 q = step(vec2(0.), p) * step(p, vec2(1.)); return q.x * q.y; }
/* from outside one only sees it through the frame */
bool wall(vec3 d) { if (uFrom.z <= 0.) return false; if (d.z > -1e-5) return true; vec2 w = abs(uFrom.xy - d.xy * (uFrom.z / d.z)) - uHalf; return max(w.x, w.y) > 0.; }`;

const VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform mat3 uTurn; out vec3 vD; out vec2 vAt;
void main() { vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); vD = uTurn * (transpose(mat3(viewMatrix)) * (v.xyz / v.w)); vAt = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }`;
const FS = /* glsl */ `${HEAD}
in vec3 vD; in vec2 vAt; out vec4 o; uniform sampler2D uPhoto, uPlace; uniform vec4 uRect; uniform float uTime, uPhotoK, uCut, uOn; ${LENS}${CURVE}${SPACE}
void main() {
  vec3 d = vD; float ta, tb; vec2 p = meet(d, uFar.x, ta), q = meet(d, uFar.y, tb), r = clamp(q, 0., 1.); vec3 us = texture(uPhoto, clamp(p, 0., 1.)).rgb, own = texture(uPhoto, r).rgb; if (wall(d)) discard;
  float two = smoothstep(.04, .96, part(1., p).r) * within(p);
  // the garden: what the photo itself shows of it, and around that the rest of the place. Beyond its end it begins again, turned around
  vec2 g = (q - uRect.xy) / (uRect.zw - uRect.xy); g = clamp(1. - abs(1. - abs(g)), .003, .997); vec2 e = min(q, 1. - q), m = vec2(clamp(g.x * .5, .002, .498), g.y * uCut * .99); float mine = smoothstep(0., .07 * min(1., uFar.x / 5.) + 1e-4, min(e.x, e.y)); // while it is closed the photo goes right to the frame
  vec3 far = mix(textureLod(uPlace, vec2(g.x, mix(uCut + .003, 1., g.y)), 0.).rgb, mix(own, part(0., r), smoothstep(.03, .45, part(2., r).r)), mine);
  float l = mix(textureLod(uPlace, m, 0.).r, part(3., r).r, mine), h = mine > .5 ? part(4., r).r : textureLod(uPlace, m + vec2(.5, 0.), 0.).r, w; h = (floor(h * 12.) + .5) / 12.; w = .5 + .5 * sin(uTime * (1.1 + 1.7 * fract(h * 7.3)) + h * 61.);
  l *= 1. - two; far = mix(far, far * vec3(.98, .84, .60), .62 * l * (1. - w)); l *= w * w * w; float white = smoothstep(.86, 1., dot(far, vec3(.3, .59, .11))) * (1. - two);
  vec3 c = uncurve(linear(mix(far, us, two))) * uPhotoK * (1. + 1.7 * l) + vec3(1., .58, .20) * l * .55; // up to here it is the photo
  c += vec3(1., .54, .18) * (l * 1.9 + white * .55 + glad(vAt, uTime) * (max(l, 0.) * 5. + white * 2.2 + (1. - two) * .012)) * uOn; c *= mix(1., mix(.72, .30, smoothstep(.35, 1.75, length((q - vec2(.5, .62)) * vec2(1., .9)))), uOn * (1. - two)); c = mix(vec3(.0040, .0012, .0014), c, foot(p.y)); o = vec4(c, blur(length(d) * mix(tb, ta, two)));
}`;

/* strings of lights: every lamp, every piece of wire between two of them, and gold dust in the air */
const VS_STRING = /* glsl */ `${HEAD}
in vec2 position; in vec4 aA, aB, aC; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec4 uLens; uniform float uTime, uOn, uPx, uWide, uSeen; out vec2 vP; out vec3 vC, vQ; out vec2 vK; ${SPACE}
vec3 wind(vec3 p) { return p + vec3(sin(uTime * .53 + p.x * 1.1 + p.z * .7) * .030, sin(uTime * .71 + p.x * 1.9) * .012, cos(uTime * .47 + p.x * .8) * .02); }
float open(float dist) { return clamp(uLens.y * (1. - uLens.x / dist), -1., 1.); }
void main() {
  float kind = aA.w, k; vec3 p = aA.xyz, col; vec4 v; float R, soft = 0.;
  if (kind > 1.5) p += vec3(sin(uTime * .21 + aB.z * 9.) * .16, (fract(aB.y + uTime * .012 * (.5 + aB.z)) - .5) * aB.w, cos(uTime * .17 + aB.y * 9.) * .12); else p = wind(p);
  v = viewMatrix * modelMatrix * vec4(p, 1.); float dist = max(-v.z, .02), c = open(dist), disc = abs(c) * uWide * dist / projectionMatrix[1][1] * 2., px = uPx * dist / projectionMatrix[1][1];
  if (kind > .5 && kind < 1.5) { // a piece of wire
    vec3 e = wind(aB.xyz); vec4 b = viewMatrix * modelMatrix * vec4(e, 1.); vec2 s = b.xy - v.xy; float L = max(length(s), 1e-5), th = .0034, T = length(vec2(max(th, px * 1.2), disc * .7)); s /= L; k = th / T; v.xyz = mix(v.xyz, b.xyz, position.x * .5 + .5); v.xy += vec2(-s.y, s.x) * position.y * T; p = mix(p, e, position.x * .5 + .5); R = T; vP = vec2(0., position.y); col = vec3(.62, .46, .13) * .32 * smoothstep(0., .10, uOn - aC.x); soft = 1.;
  } else {
    float r = aB.x; R = length(vec2(max(r, px * 1.3), disc)); soft = smoothstep(1.2, 2.6, R / r); float grow = mix(2.6, 1., soft); k = min(1., r * r / (R * R) * (kind > 1.5 ? 10. : 3.4)); float tw = .5 + .5 * sin(uTime * (.8 + 2.1 * aB.z) + aB.z * 57.);
    if (kind > 1.5) { col = vec3(1., .72, .36) * (.25 + 1.6 * tw * tw * tw) * smoothstep(.2, .9, uOn) * smoothstep(.25, .9, dist); } else { float on = uOn - aB.y; col = mix(vec3(1., .47, .13), vec3(1., .62, .27), aB.w) * (1.9 + 1.2 * tw) * smoothstep(0., .05, on) * (1. + 2.2 * exp(-max(on, 0.) * 26.)); }
    k *= smoothstep(.04, .5, dist); v.xy += position * R * grow; vP = position * grow; R *= grow;
  }
  if (kind < 1.5) { vec4 w = projectionMatrix * v; col *= 1. + 2.6 * glad(w.xy / max(w.w, .01), uTime); }
  vec3 d = p - uFrom; float ta; vec2 m = meet(d, uFar.x, ta); float front = step(1., ta); // nothing that floats in front of the two may cover them
  if (front > .5) { vec2 q = R * ta * uFar.z / (uFar.z + uFar.x) / (2. * uHalf) * .9; float hit = part(2., m).r * within(m); hit = max(hit, part(2., m + vec2(q.x, 0.)).r * within(m + vec2(q.x, 0.))); hit = max(hit, part(2., m - vec2(q.x, 0.)).r * within(m - vec2(q.x, 0.))); hit = max(hit, part(2., m - vec2(0., q.y)).r * within(m - vec2(0., q.y))); hit = max(hit, part(2., m + vec2(0., q.y)).r * within(m + vec2(0., q.y))); k *= 1. - smoothstep(.02, .30, hit); }
  vQ = p; vC = col * k * uSeen * foot(m.y); vK = vec2(front, soft); gl_Position = max(vC.r, max(vC.g, vC.b)) < .0006 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; vQ += transpose(mat3(modelMatrix)) * transpose(mat3(viewMatrix)) * vec3(v.xy - (viewMatrix * modelMatrix * vec4(p, 1.)).xy, 0.);
}`;
const FS_STRING = /* glsl */ `${HEAD}
in vec2 vP; in vec3 vC, vQ; in vec2 vK; out vec4 o; ${SPACE}
void main() {
  vec3 d = vQ - uFrom; if (wall(d)) discard; float r = length(vP), k = mix(exp(-r * r * 2.2) * 1.5 * smoothstep(2.6, 1.2, r), smoothstep(1., .84, r) * (.78 + .42 * smoothstep(.55, .95, r)), vK.y);
  if (vK.x < .5) { float t; vec2 p = meet(d, uFar.x, t); k *= 1. - smoothstep(.04, .96, part(1., p).r) * within(p); } if (k < .001) discard; o = vec4(vC * k, 0.);
}`;

/** where she stands when she is inside: how high, how wide the look is, and where the middle sits on the screen */
export type Stand = { y: number; z: number; tan: number; side: number; aspect: number };
type Line = { a: [number, number, number]; b: [number, number, number]; sag: number; n: number; on: [number, number] };
export class Night {
  readonly group = new Group(); readonly u; private strings: Mesh; private far: [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute]; private count = 0; private laid = 0; private tall = 0; static readonly MOST = 760;
  constructor(light: Light, o: { photo: Texture; deep: Texture; parts: number; place: Texture; size: Size; eye: number }) {
    const { u } = light, g = new InstancedBufferGeometry(), make = () => { const a = new InstancedBufferAttribute(new Float32Array(Night.MOST * 4), 4); a.setUsage(DynamicDrawUsage); return a; };
    this.u = { uLens: u.uLens, uPhotoK: u.uPhotoK, uFrom: { value: new Vector3(0, 0, o.eye) }, uFar: { value: new Vector3(0, .16, o.eye) }, uHalf: { value: new Vector2(o.size.w / 2, o.size.h / 2) }, uTurn: { value: new Matrix3() }, uDeep: { value: o.deep }, uParts: { value: o.parts }, uPhoto: { value: o.photo }, uPlace: { value: o.place }, uRect: { value: new Vector4(...RECT) }, uCut: { value: CUT }, uTime: { value: 0 }, uOn: { value: 0 }, uPx: { value: .001 }, uWide: { value: .021 }, uSeen: { value: 1 }, uFoot: { value: new Vector3(0, .1, 0) }, uTouch: { value: [0, 1, 2].map(() => new Vector4(0, 0, -99, 0)) }, uAspect: { value: 1 } };
    const place = new Mesh(Screen.triangle(), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, blending: NoBlending })); place.frustumCulled = false; place.renderOrder = -20;
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.far = [make(), make(), make()]; ["aA", "aB", "aC"].forEach((n, i) => g.setAttribute(n, this.far[i])); g.instanceCount = 0; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.strings = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS_STRING, fragmentShader: FS_STRING, uniforms: this.u, depthWrite: false, transparent: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor })); this.strings.frustumCulled = false; this.strings.renderOrder = -19.5; this.group.add(place, this.strings); this.group.visible = false;
    // first the evening is drawn, then the glass over it, and then everything on this side of it. So the frame and the dust in the room look the same whether a photo hangs in it or an evening
    const x = o.size.w / 2, y = o.size.h / 2, f = new BufferGeometry(); f.setAttribute("position", new BufferAttribute(new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]), 3)); f.setIndex([0, 1, 2, 0, 2, 3]);
    const glass = new Mesh(f, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `${HEAD} in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`, fragmentShader: `${HEAD} out vec4 o; void main() { o = vec4(0.); }`, colorWrite: false, blending: NoBlending, side: DoubleSide })); glass.frustumCulled = false; glass.renderOrder = -19; this.group.add(glass);
  }
  /** the strings hang so that they frame the two from where she stands in the end: positions are given on the screen, and how far behind the glass */
  lay(s: Stand) {
    if (this.laid === s.aspect) return; this.laid = s.aspect; this.tall = clamp((1.12 - s.aspect) / .6); const r = dice(41), tall = s.aspect < 1, [A, B, C] = this.far; let n = 0; const put = (a: number[], b: number[], c: number[]) => { if (n >= Night.MOST) return; A.set(a, n * 4); B.set(b, n * 4); C.set(c, n * 4); n++; };
    const at = ([x, y, c]: [number, number, number]): [number, number, number] => { const d = c + s.z; return [(x - s.side) * d * s.tan * s.aspect, s.y + y * d * s.tan, -c]; };
    const hang = (l: Line) => { let was: number[] | null = null; for (let i = 0; i <= l.n; i++) { const k = i / l.n, p = at([mix(l.a[0], l.b[0], k), mix(l.a[1], l.b[1], k) - l.sag * 4 * k * (1 - k), mix(l.a[2], l.b[2], k)]), on = mix(l.on[0], l.on[1], k) + r() * .03; put([...p, 0], [.0135 + r() * .004, on, r(), r()], [0, 0, 0, 0]); if (was) put([...was, 1], [...p, 0], [on, 0, 0, 0]); was = p; } };
    // across the whole evening, above their heads; what hangs lower hangs behind them
    const lines: Line[] = tall ? [
      { a: [-1.35, 1.08, 1.5], b: [1.4, .92, 2.2], sag: .17, n: 8, on: [.0, .30] }, { a: [-1.4, .90, 3.1], b: [1.35, 1.12, 2.5], sag: .13, n: 11, on: [.42, .12] }, { a: [-1.3, .74, 5.6], b: [1.3, .92, 5.9], sag: .27, n: 25, on: [.25, .60] }, { a: [-1.3, 1.0, 6.3], b: [1.3, .66, 6.2], sag: .24, n: 27, on: [.80, .45] },
    ] : [
      { a: [-1.1, 1.06, 1.4], b: [.58, 1.02, 1.9], sag: .17, n: 10, on: [.0, .30] }, { a: [-.25, 1.10, 2.6], b: [1.15, .80, 2.2], sag: .13, n: 11, on: [.42, .12] }, { a: [-1.1, .90, 5.6], b: [.5, 1.06, 5.8], sag: .22, n: 31, on: [.25, .60] }, { a: [-.05, .92, 6.3], b: [1.1, .66, 6.1], sag: .20, n: 24, on: [.80, .45] },
    ];
    lines.forEach(hang); const drops: [number, number, number][] = tall ? [[-.97, .06, 5.5], [-.82, .30, 6.3], [-.66, .52, 5.9], [.34, .46, 6.4], [.52, .22, 5.6], [.68, .34, 6.2], [.84, .02, 5.7], [.97, .20, 6.4]] : [[-.93, .62, 5.6], [-.74, .52, 6.3], [-.55, .60, 5.9], [-.36, .50, 6.4], [-.17, .30, 5.8], [-.05, .02, 6.3], [.10, .44, 5.6], [.62, .30, 6.3], [.70, .08, 5.6], [.79, .28, 6.4], [.88, -.12, 5.8], [.965, .10, 6.2]];
    drops.forEach(([x, y, c], i) => hang({ a: [x, 1.16, c], b: [x + (r() - .5) * .02, y, c], sag: 0, n: Math.round((1.16 - y) * 9.5), on: [.45 + i * .035, .62 + i * .035] }));
    for (let i = 0; i < 70; i++) { const c = 1.3 + r() * 5, p = at([(r() - .5) * 2.4, (r() - .5) * 2.1, c]); put([...p, 2], [.0042 + r() * .0045, r(), r(), .9 * c * s.tan], [0, 0, 0, 0]); }
    this.count = n; for (const a of this.far) a.needsUpdate = true; (this.strings.geometry as InstancedBufferGeometry).instanceCount = n;
  }
  private inv = new Matrix4(); private next = 0;
  tap(x: number, y: number, t: number, aspect: number) { this.u.uAspect.value = aspect; this.u.uTouch.value[this.next++ % 3].set(x, y, t, 0); }
  /** frame: where the picture hangs. open: 0 the photo lies flat behind the glass, 1 it is a place. on: how many of the lights burn */
  show(frame: Matrix4, eye: Vector3, t: number, o: { open: number; on: number; seen: number; px: number; /** how far she has come in: at their feet it gets dark */ way: number }) {
    const { u } = this, i = this.inv.copy(frame).invert(); u.uTurn.value.setFromMatrix4(i); u.uFrom.value.copy(eye).applyMatrix4(i); u.uFar.value.set(TWO * o.open, mix(.16, GARDEN, o.open), u.uFar.value.z); u.uTime.value = t; u.uOn.value = o.on; const f = smooth(.06, .48, o.way); u.uFoot.value.set(smooth(0, .05, o.way), mix(.07, mix(.21, .34, this.tall), f), mix(.003, mix(.015, .10, this.tall), f)); u.uSeen.value = o.seen; u.uPx.value = o.px; this.group.matrixAutoUpdate = false; this.group.matrix.copy(frame); this.group.matrixWorldNeedsUpdate = true; this.group.visible = true; this.strings.visible = o.on > 0 && o.seen > 0 && this.count > 0;
  }
  /** what she sees in the end: the whole of them on a tall screen, on a wide one they stand at the right and the words have the left */
  static stand(aspect: number, size: Size, eye: number, side: number): Stand { const tall = clamp((1.12 - aspect) / .6), z = -.3, k = (eye + TWO) / eye, much = mix(.93, 1.18, tall), up = mix(.036, 0, tall); return { y: up * size.h * k, z, tan: (much * size.h * k) / 2 / (z + TWO), side, aspect }; }
}
