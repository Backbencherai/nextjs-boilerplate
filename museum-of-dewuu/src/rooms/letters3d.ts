import { BoxGeometry, BufferAttribute, BufferGeometry, GLSL3, Group, Mesh, RawShaderMaterial, Vector3 } from "three";
import { HEAD, NOISE, ROOM } from "../engine/glsl";
import { lettering, type Lettering } from "../engine/letters";
import type { Stage } from "../engine/stage";
import type { Gallery } from "./gallery";

/* The golden letters: "DEWUU" stands on the floor under the first arch, "THE MUSEUM OF" hangs above it.
   In the dark only a small light shows them, the one she holds under her finger. */

const VS = /* glsl */ `${HEAD}
in vec3 position, normal; in float letter; uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vP, vN, vO; flat out float vI;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vO = position; vN = mat3(modelMatrix) * normal; vI = letter; gl_Position = projectionMatrix * viewMatrix * p; }`;

const FS = /* glsl */ `${HEAD}
in vec3 vP, vN, vO; flat in float vI; out vec4 o;
uniform vec3 uEye, uLight, uAim; uniform float uTorch, uLit, uMoon, uTime, uUnder, uFill, uSweep;
${NOISE}${ROOM}
void main() {
  if (vP.y < -.001) discard;
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  // cast metal is never perfectly flat
  vec2 h = vec2(noise(vO.xy * 7.) - noise(vO.xy * 7. + 3.1), noise(vO.xy * 7. + 5.7) - noise(vO.xy * 7. + 9.2));
  N = normalize(N + vec3(h, 0.) * .022 * abs(N.z));
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 R = reflect(-V, N);
  vec3 gold = vec3(1., .69, .27);
  vec3 F = gold + (1. - gold) * pow(1. - nv, 5.);
  float fine = noise(vO.xy * 90.) * .5 + noise(vO.xy * 210.) * .5;
  // satin on the faces, polished on the edges; deep gold, so it stands out from the marble
  float face = smoothstep(.90, .995, abs(normalize(vN).z));
  vec3 deep = mix(vec3(1., .70, .30), vec3(1., .655, .235), face);
  vec3 c = deep * (room(vP, R, mix(.12, .46, face) + fine * .08) * mix(1.15, .74, face) + pow(1. - nv, 3.) * .10 + uFill) * uLit;
  // a light runs once over the whole word when it is there
  float run = (vP.x + vP.y * .55 - uSweep) * 2.1; c += vec3(1., .80, .46) * exp(-run * run) * (.35 + 1.5 * (1. - face)) * uLit * step(-90., uSweep);
  // the light in her hand: a small lamp, and its soft shine on everything around
  vec3 L = uLight - vP; float d = length(L); L /= d;
  vec3 A = normalize(uAim - uLight);
  float cone = smoothstep(.80, .985, dot(-L, A));
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.), rl = max(dot(R, L), 0.);
  float glow = pow(rl, 5.) * .30 + pow(rl, 26.) * .9 + pow(nh, 260.) * 14. + pow(nh, 1400.) * 60.;
  vec3 warm = vec3(1., .80, .56);
  c += F * warm * uTorch * (glow * (.10 + cone) + (.030 + .05 * max(dot(N, L), 0.)) * cone) / (.35 + d * d * .16);
  // two long, very faint windows far away, so that every edge draws a line
  float slit = exp(-pow((R.x - .62) * 9., 2.)) * smoothstep(-.1, .7, R.y) + exp(-pow((R.x + .70) * 12., 2.)) * .7;
  c += F * vec3(.30, .42, .72) * slit * .085 * uTorch;
  // light that comes up from the water while the palace rises
  c += F * vec3(1., .55, .18) * uUnder * (max(-R.y, 0.) * .9 + .06) * exp(-vP.y * .5);
  c += gold * vec3(.02, .028, .05) * uMoon * (.4 + .6 * max(R.y, 0.));
  c *= .55 + .45 * smoothstep(0., .22, vP.y);
  o = vec4(c, 0.);
}`;

/** the sign: black marble with a golden edge */
const PLATE = /* glsl */ `${HEAD}
in vec3 vP, vN, vO; out vec4 o; uniform vec3 uEye; uniform vec2 uHalf; uniform float uLit, uTorch, uMoon;
${NOISE}${ROOM}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP); float nv = clamp(dot(N, V), 0., 1.);
  float v = fbm(vO.xy * 3.1 + fbm(vO.xy * 1.7) * 2.6);
  vec3 stone = mix(vec3(.006, .010, .010), vec3(.12, .11, .08), smoothstep(.012, .0, abs(v - .5)) * .22);
  vec2 e = uHalf - abs(vO.xy); float d = min(e.x, e.y);
  float edge = step(.028, d) * step(d, .040);
  vec3 r = room(vP, reflect(-V, N), .12);
  vec3 c = stone * (.10 + .55 * uLit) + r * (.05 + .8 * pow(1. - nv, 5.)) * uLit;
  c = mix(c, vec3(1., .62, .20) * (r * .8 + .06) * uLit, edge);
  o = vec4(c + vec3(.001, .0015, .003) * uMoon, 0.);
}`;

const CHAIN = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o; uniform float uLit, uTorch; void main() { float r = sin(vP.y * 160.) * .5 + .5; o = vec4(vec3(.55, .36, .14) * (.25 + r) * (uLit * .22 + uTorch * .02), 0.); }`;

export class Title {
  readonly group = new Group();
  readonly torch = { light: new Vector3(0, 1.2, 3), aim: new Vector3(), k: { value: 0 } };
  readonly lit = { value: 0 };
  readonly under = { value: 0 };
  /** where the running light is (x), -99 when there is none */
  readonly sweep = { value: -99 };
  word!: Lettering; line!: Lettering;
  private sign = new Group();

  constructor(private stage: Stage, private gallery: Gallery) {}

  async load(word: string, line: string, width = 4.7) {
    let h = 1.42;
    this.word = await lettering(word, h, 0.34, 0.012, 0.035, 0.09);
    if (this.word.width > width) { h *= width / this.word.width; this.word = await lettering(word, h, 0.34 * Math.min(1, h), 0.010, 0.035, 0.09); }
    // the small line is as wide as the word below it
    const lh = 0.27, close = await lettering(line, lh, 0.06, 0.004, 0.1), n = Math.max(1, [...line].length - 1);
    this.line = await lettering(line, lh, 0.06, 0.004, 0.1 + Math.min(0.9, Math.max(0, (this.word.width * 0.94 - close.width) / n / lh)));
    const { stage, gallery } = this;
    const metal = (fill: number) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uFill: { value: fill }, uSweep: this.sweep, uEye: stage.eye, uLight: { value: this.torch.light }, uAim: { value: this.torch.aim }, uTorch: this.torch.k, uLit: this.lit, uMoon: gallery.moon, uTime: stage.time, uUnder: this.under, ...gallery.room } });
    const w = new Mesh(this.word.geometry, metal(0.05));
    this.group.add(w);
    const pw = this.line.width / 2 + 0.26, ph = this.line.height / 2 + 0.17;
    const box = new BoxGeometry(pw * 2, ph * 2, 0.07); box.translate(0, this.line.height / 2, -0.066);
    const plate = new Mesh(box, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS.replace("in float letter;", "").replace("position, 1.); vP", "position, 1.); vP").replace("vO = position;", `vO = position - vec3(0., ${(this.line.height / 2).toFixed(4)}, 0.);`).replace("vI = letter;", "vI = 0.;"), fragmentShader: PLATE, uniforms: { uEye: stage.eye, uHalf: { value: [pw, ph] }, uLit: this.lit, uTorch: this.torch.k, uMoon: gallery.moon, ...gallery.room } }));
    this.sign.add(plate);
    // the small line hangs on two chains from the arch
    const s = new Mesh(this.line.geometry, metal(0.34));
    this.sign.add(s);
    const c = new BufferGeometry(), p: number[] = [], top = 2.6;
    for (const x of [-this.line.width * 0.36, this.line.width * 0.36]) for (const [a, b] of [[-0.006, 0], [0.006, 0], [0.006, 1], [-0.006, 0], [0.006, 1], [-0.006, 1]]) p.push(x + a, this.line.height / 2 + ph + b * top, -0.066);
    c.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    const chain = new Mesh(c, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `${HEAD} in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: CHAIN, uniforms: { uLit: this.lit, uTorch: this.torch.k }, side: 2 }));
    this.sign.add(chain);
    this.sign.position.set(0, h + 0.46, 0);
    this.group.add(this.sign);
    for (const m of [w, s, chain, plate]) m.frustumCulled = false;
    stage.scene.add(this.group);
  }

  /** the hanging line comes down from the dark: 0 up in the vault, 1 in place */
  hang(k: number, t: number) {
    const h = this.word.height;
    this.sign.visible = k > 0;
    this.sign.position.y = h + 0.46 + (1 - k) * 3.6;
    this.sign.rotation.x = Math.sin(t * 1.7) * 0.012 + Math.sin(t * 5) * 0.05 * (1 - k);
  }
}
