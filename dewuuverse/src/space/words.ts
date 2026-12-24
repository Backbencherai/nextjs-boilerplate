import { CanvasTexture, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, RedFormat, Vector3, type Data3DTexture } from "three";
import { LANGUAGES } from "../lib/languages";
import { solid, type Uniforms } from "./view";

/* The ring. From far it is a ring like Saturn's. From near it is 22,000 times "I love you", each one written out. */
export const COUNT = 22000, IN = 1.42, OUT = 2.65;
const COLS = 4, ROWS = 30, CW = 512, CH = 68;

/** all languages on one picture */
export function wordSheet() {
  const c = document.createElement("canvas"); c.width = CW * COLS; c.height = CH * ROWS; const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff"; const long: number[] = [];
  LANGUAGES.forEach((l, i) => { let px = 46; const set = () => (g.font = `600 ${px}px "Figtree", "Noto Sans", "Noto Sans Devanagari", system-ui, sans-serif`); set(); while (g.measureText(l.text).width > CW - 24 && px > 16) { px -= 2; set(); } const w = g.measureText(l.text).width; long.push(Math.min(1, (w + 16) / CW)); g.fillText(l.text, ((i % COLS) + .5) * CW, (Math.floor(i / COLS) + .54) * CH); });
  const t = new CanvasTexture(c); t.flipY = false; t.format = RedFormat; t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return { t, long };
}

const V = /* glsl */ `
in vec3 position; in vec4 at; in vec3 say; uniform float T, uBuild, uPick, uSize, uOnly; uniform vec3 uSun, uAt; uniform sampler3D uN; out vec2 vU; out vec3 vC; out float vA;
void main() {
  float w = .11 / pow(at.y, 1.5), a = at.x + T * w; float b = clamp(uBuild * 1.8 - at.w * .8, 0., 1.); b = b * b * (3. - 2. * b); float R = mix(at.y * (1.5 + at.w * 2.), at.y, b); a += (1. - b) * (2. + at.w * 3.);
  float mine = step(abs(say.z - uPick), .5), h = uSize * (1. + mine * .12), half_ = h * ${(CW / CH).toFixed(3)} * say.y, y = at.z + (1. - b) * (at.w - .5) * 1.6 + mine * .0012; a -= position.x * half_ / R; vec2 d = vec2(cos(a), sin(a)); R -= position.y * h;
  vec4 wp = modelMatrix * vec4(d.x * R, y, d.y * R, 1.); float s = length(modelMatrix[0].xyz), D = distance(wp.xyz, cameraPosition) / s; gl_Position = projectionMatrix * viewMatrix * wp;
  float col = mod(say.x, ${COLS.toFixed(1)}), row = floor(say.x / ${COLS.toFixed(1)}); vU = vec2((col + .5 + position.x * .5 * say.y) / ${COLS.toFixed(1)}, (row + .5 - position.y * .5) / ${ROWS.toFixed(1)});
  float t = (at.y - ${IN.toFixed(2)}) / ${(OUT - IN).toFixed(2)}, band = texture(uN, vec3(at.y * 1.9, .2, .3)).r * .6 + texture(uN, vec3(at.y * 7., .6, .1)).b * .5; vC = mix(mix(vec3(1., .52, .28), vec3(1., .84, .62), fract(at.w * 7.3)), mix(vec3(1., .26, .42), vec3(1., .62, .66), fract(at.w * 3.1)), smoothstep(.3, .9, t)) * (.35 + 1.1 * smoothstep(.3, .75, band)) * (.75 + .5 * at.w); vC = mix(vC * mix(1., .34, uOnly), vec3(1.25, 1.12, .92), mine * uOnly);
  vec3 L = normalize(uSun - wp.xyz), c = uAt - wp.xyz; float along = dot(c, L), off = length(c - L * along) / s; vC *= mix(1., mix(.10, 1., smoothstep(.95, 1.05, off)), step(0., along));
  vA = (1. - smoothstep(1.2, 3.4, D)) * smoothstep(.015, .05, D) * min(1., uBuild * 3.); if (vA < .004) gl_Position = vec4(2., 2., 2., 1.);
}`;
const F = /* glsl */ `in vec2 vU; in vec3 vC; in float vA; uniform sampler2D tWords; uniform float uK; void main() { float a = texture(tWords, vU, -.7).r; o = vec4(vC * a * vA * uK * 1.25, 0.); }`;

/* the ring as one sees it from far: fine lines with gaps */
const RV = /* glsl */ `in vec3 position; out vec3 vP; out vec2 vR; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vR = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RF = /* glsl */ `in vec3 vP; in vec2 vR; uniform sampler3D uN; uniform vec3 uSun, uAt; uniform float uBuild, uK, T;
void main() {
  float r = length(vR), t = (r - ${IN.toFixed(2)}) / ${(OUT - IN).toFixed(2)}; if (t < 0. || t > 1.) discard; float s = length(vP - uAt) / r, d = distance(vP, cameraPosition) / s;
  float a = texture(uN, vec3(r * 1.9, .2, .3)).r, b = texture(uN, vec3(r * 7., .6, .1)).b, c = texture(uN, vec3(r * 23., .1, .8)).r; float g = smoothstep(.28, .70, a * .55 + b * .35 + c * .30) * smoothstep(0., .05, t) * (1. - smoothstep(.93, 1., t)); g *= 1. - .85 * exp(-sq((t - .64) * 46.)); g *= 1. - .6 * exp(-sq((t - .30) * 60.));
  float an = atan(vR.y, vR.x), dust = texture(uN, vec3(cos(an) * r * .43, sin(an) * r * .43, .4 + r * .7)).r, grain_ = texture(uN, vec3(cos(an) * r, sin(an) * r, .7) * 3.7).b; vec3 L = normalize(uSun - vP), q = uAt - vP; float al = dot(q, L), off = length(q - L * al) / s, sh = mix(1., mix(.06, 1., smoothstep(.95, 1.04, off)), step(0., al));
  vec3 col = mix(mix(vec3(.95, .36, .20), vec3(1., .74, .50), smoothstep(.3, .7, b)), mix(vec3(.75, .16, .30), vec3(1., .52, .58), c), smoothstep(.35, .95, t) * .8); float far = mix(.10, 1., smoothstep(.45, 3., d)); float on = smoothstep(0., .25, uBuild * 1.25 - t * .25 - dust * .12);
  float k = g * (.62 + .5 * dust + .35 * (grain_ - .5) * (1. - smoothstep(3., 9., d))) * far * on; o = vec4(col * k * sh * .62 * uK, 1. - k * .55 * uK);
}`;

export type Ring = { ring: Mesh; words: Mesh; u: Uniforms; /** language of every word */ lang: Uint8Array };
export function wordRing(noise: Data3DTexture, time: { value: number }): Ring {
  const { t, long } = wordSheet(), g = new InstancedBufferGeometry(), at = new Float32Array(COUNT * 4), say = new Float32Array(COUNT * 3), lang = new Uint8Array(COUNT); let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // like the groove of a record: every line of the ring is a line of words, one after another, never one over the other
  const mean = long.reduce((q, l) => q + l, 0) / long.length, ratio = (CW / CH) * mean * 2, gap = (R: number) => Math.abs((R - IN) / (OUT - IN) - .64) < .016 || Math.abs((R - IN) / (OUT - IN) - .30) < .008, lanes = (h: number) => { const l: number[] = []; for (let R = IN + .02; R < OUT - .02; R += h * 2.02) if (!gap(R)) l.push(R); return l; };
  let lo = .002, hi = .02; for (let k = 0; k < 24; k++) { const h = (lo + hi) / 2, n = lanes(h).reduce((q, R) => q + (6.2832 * R * .94) / (h * ratio), 0); if (n > COUNT) lo = h; else hi = h; }
  const size = hi, rows = lanes(size), all = rows.reduce((q, R) => q + R, 0); let i = 0, sum = 0;
  rows.forEach((R, k) => { sum += R; const end = k === rows.length - 1 ? COUNT : Math.round((sum / all) * COUNT), n = end - i, shade = r(); let len = 0; for (let j = i; j < end; j++) { lang[j] = (j * 1 + k * 7) % LANGUAGES.length; len += (long[lang[j]] * 2 * size * CW) / CH; } const space = (6.2832 * R - len) / n; let a = r() * 6.2832; for (; i < end; i++) { const l = (long[lang[i]] * 2 * size * CW) / CH; at.set([a - l / 2 / R, R, (shade - .5) * .0024, r()], i * 4); say.set([lang[i], long[lang[i]], i], i * 3); a -= (l + space) / R; } });
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("at", new InstancedBufferAttribute(at, 4)); g.setAttribute("say", new InstancedBufferAttribute(say, 3)); g.instanceCount = COUNT;
  const u: Uniforms = { T: time, uN: { value: noise }, uBuild: { value: 1 }, uSize: { value: size }, uPick: { value: -9 }, /** how much the chosen word stands out */ uOnly: { value: 0 }, uSun: { value: new Vector3() }, uAt: { value: new Vector3() }, tWords: { value: t }, uK: { value: 1 } };
  const words = new Mesh(g, solid(V, F, u, { blend: "add", side: 2, depthWrite: false })); words.frustumCulled = false; words.renderOrder = 6;
  const q = new InstancedBufferGeometry(); const R = OUT; q.setAttribute("position", new BufferAttribute(new Float32Array([-R, 0, -R, R, 0, -R, R, 0, R, -R, 0, R]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.instanceCount = 1; const ring = new Mesh(q, solid(RV, RF, u, { blend: "gas", side: 2, depthWrite: false })); ring.renderOrder = 5; ring.frustumCulled = false;
  return { ring, words, u, lang };
}
/** half the width and half the height of word i, in the space of its world */
export function wordSize(ring: Ring, i: number) { const h = ring.u.uSize.value as number; return [(h * CW * ((ring.words.geometry as InstancedBufferGeometry).getAttribute("say").array as Float32Array)[i * 3 + 1]) / CH, h]; }
/** where word i is right now, in the space of its world */
export function wordAt(ring: Ring, i: number, t: number, to = new Vector3()) { const a = (ring.words.geometry as InstancedBufferGeometry).getAttribute("at").array as Float32Array, R = a[i * 4 + 1], an = a[i * 4] + (t * .11) / Math.pow(R, 1.5); return to.set(Math.cos(an) * R, a[i * 4 + 2], Math.sin(an) * R); }
