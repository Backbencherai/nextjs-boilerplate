import { BufferAttribute, BufferGeometry, GLSL3, Mesh, OrthographicCamera, RawShaderMaterial, Scene, Vector2, Vector3, type Texture, type WebGLCubeRenderTarget, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { CURVE, HEAD, NOISE } from "./glsl";
import { light } from "./light";

const VS = /* glsl */ `${HEAD}
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

/** one triangle that covers the whole picture */
export class Screen {
  private scene = new Scene(); private cam = new OrthographicCamera(); private mesh: Mesh;
  static triangle() { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; }
  constructor() { this.mesh = new Mesh(Screen.triangle()); this.mesh.frustumCulled = false; this.scene.add(this.mesh); }
  draw(gl: WebGLRenderer, mat: RawShaderMaterial, to: WebGLRenderTarget | null) { this.mesh.material = mat; gl.setRenderTarget(to); gl.render(this.scene, this.cam); }
  level(gl: WebGLRenderer, mat: RawShaderMaterial, to: WebGLCubeRenderTarget, face: number, mip: number) { this.mesh.material = mat; gl.setRenderTarget(to, face, mip); gl.render(this.scene, this.cam); }
  /** builds a program ahead of time, without holding everything up */
  async warm(gl: WebGLRenderer, mat: RawShaderMaterial) { this.mesh.material = mat; await gl.compileAsync(this.scene, this.cam); }
}
export const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: HEAD + fragmentShader, uniforms, depthTest: false, depthWrite: false });

/* should a phone ever answer with "not a number" or "endless", that one pixel stays dark instead of spreading through the glow */
const SANE = /* glsl */ `vec4 sane(vec4 c) { uvec4 e = floatBitsToUint(c) & uvec4(0x7F800000u); return vec4(e.x == 0x7F800000u ? 0. : c.x, e.y == 0x7F800000u ? 0. : c.y, e.z == 0x7F800000u ? 0. : c.z, e.w == 0x7F800000u ? 0. : c.w); }`;

/* half the size; what is out of focus in front wins, so that its edge can grow over what is behind it */
const HALF = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; ${SANE}
void main() {
  vec4 a = sane(texture(t, vUv + px * vec2(-.5, -.5))), b = sane(texture(t, vUv + px * vec2(.5, -.5))), c = sane(texture(t, vUv + px * vec2(-.5, .5))), d = sane(texture(t, vUv + px * vec2(.5, .5)));
  vec4 w = 1. / (1. + vec4(max(a.r, a.g), max(b.r, b.g), max(c.r, c.g), max(d.r, d.g))); vec3 s = (a.rgb * w.x + b.rgb * w.y + c.rgb * w.z + d.rgb * w.w) / (w.x + w.y + w.z + w.w);
  o = vec4(min(s, vec3(48.)), min(min(a.a, b.a), min(c.a, d.a)));      // the nearest one decides, or bright edges would spread into the dark
}`;
/* a real lens turns every point that is out of focus into a disc. One walk along a spiral, every sample knows how large its own disc is */
const BOKEH = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float uMax, uStep; ${NOISE}
void main() {
  vec4 m = texture(t, vUv); float size = abs(m.a) * uMax, sum = 1., near = 0.; vec3 c = m.rgb; float r = uStep * .5, a = ign(gl_FragCoord.xy) * 6.2832;
  for (int i = 0; i < ${light ? 52 : 84}; i++) {
    if (r > uMax) break; a += 2.39996323; r += uStep / r;
    vec4 s = textureLod(t, vUv + vec2(cos(a), sin(a)) * px * r, 0.); float q = abs(s.a) * uMax; if (s.a > m.a) q = min(q, size * 2.);
    float k = smoothstep(r - .75, r + .75, q); c += mix(c / sum, s.rgb, k); sum += 1.; near += k * step(s.a, -.03);
  }
  o = vec4(c / sum, clamp(near / sum * 2.6, 0., 1.));
}`;
/* fills the small gaps the spiral leaves */
const FILL = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px;
void main() { vec4 c = texture(t, vUv) * .28; c += (texture(t, vUv + px * vec2(1.1, .4)) + texture(t, vUv + px * vec2(-.4, 1.1)) + texture(t, vUv + px * vec2(-1.1, -.4)) + texture(t, vUv + px * vec2(.4, -1.1))) * .18; o = c; }`;

const DOWN = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float uFirst, uCut; ${SANE}
vec3 s(vec2 d) { return min(uFirst > .5 ? sane(texture(t, vUv + d * px)).rgb : texture(t, vUv + d * px).rgb, vec3(40.)); }
vec3 soft(vec3 c) { if (uCut < .01) return c; float l = max(c.r, max(c.g, c.b)); float k = clamp(l - uCut, 0., .56); return c * max(k * k / 1.13, l - uCut - .28) / max(l, 1e-4); }
void main() {
  vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1)), e = s(vec2(0));
  if (uFirst > .5) {
    a = soft(a); b = soft(b); c = soft(c); d = soft(d); e = soft(e);
    vec4 w = 1. / (1. + vec4(max(a.r, a.g), max(b.r, b.g), max(c.r, c.g), max(d.r, d.g))); float we = 1. / (1. + max(e.r, e.g));
    o = vec4((a * w.x + b * w.y + c * w.z + d * w.w + e * we * 2.) / (w.x + w.y + w.z + w.w + we * 2.), 1.);
  } else o = vec4((a + b + c + d) * .1875 + e * .25, 1.);
}`;
const UP = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D t, tSame; uniform vec2 px; uniform float uK;
void main() {
  vec3 c = texture(t, vUv).rgb * 4.;
  c += (texture(t, vUv + vec2(px.x, 0)).rgb + texture(t, vUv - vec2(px.x, 0)).rgb + texture(t, vUv + vec2(0, px.y)).rgb + texture(t, vUv - vec2(0, px.y)).rgb) * 2.;
  c += texture(t, vUv + px).rgb + texture(t, vUv - px).rgb + texture(t, vUv + vec2(px.x, -px.y)).rgb + texture(t, vUv + vec2(-px.x, px.y)).rgb;
  o = vec4(texture(tSame, vUv).rgb + c / 16. * uK, 1.);
}`;

/* The last step: what is out of focus, glow, exposure, the film curve, a little grain */
const FILM = /* glsl */ `
in vec2 vUv; out vec4 o;
uniform sampler2D tMain, tGlow, tBlur; uniform float uGlow, uExposure, uVignette, uGrain, uTime, uFade, uAspect, uBlur, uRush, uWarp; uniform vec3 uTint, uFadeColor; uniform vec2 uMid;
${NOISE}${SANE}${CURVE}
vec3 seen(vec2 uv) { vec4 m = sane(texture(tMain, uv)); if (uBlur < .5) return m.rgb; vec4 b = texture(tBlur, uv); return mix(m.rgb, b.rgb, max(smoothstep(.05, .22, abs(m.a)), smoothstep(.02, .55, b.a))); }
void main() {
  vec2 uv = vUv; vec3 c;
  if (uRush > .001) { vec2 d = (uMid - vUv) * uRush; float j = ign(gl_FragCoord.xy); c = vec3(0.); for (int i = 0; i < 7; i++) c += seen(uv + d * ((float(i) + j) / 7.)); c /= 7.; }
  else if (uWarp > .001) { vec2 d = (vUv - .5) * dot(vUv - .5, vUv - .5) * uWarp; c = vec3(seen(uv + d).r, seen(uv).g, seen(uv - d).b); }
  else c = seen(uv);
  c += texture(tGlow, vUv).rgb * uGlow;
  c = srgb(curve(c * uExposure));
  vec2 q = (vUv - .5) * vec2(min(uAspect, 1.), min(1. / uAspect, 1.)) * 2.;
  c *= 1. - uVignette * smoothstep(.3, 1.6, dot(q, q)); c = mix(c, c * uTint, .5);
  c += (hash(vUv * 917. + fract(uTime) * 61.) - .5) * uGrain * (1. - .5 * dot(c, LUMA));
  o = vec4(mix(uFadeColor, c, uFade), 1.);
}`;

type Maker = { gl: WebGLRenderer; hdr: boolean; target(w: number, h: number): WebGLRenderTarget };
export class Post {
  private screen = new Screen(); private levels: WebGLRenderTarget[] = []; private sums: WebGLRenderTarget[] = []; private half?: WebGLRenderTarget; private wide?: WebGLRenderTarget; private full?: WebGLRenderTarget;
  private halve = pass(HALF, { t: { value: null }, px: { value: new Vector2() } });
  private bokeh = pass(BOKEH, { t: { value: null }, px: { value: new Vector2() }, uMax: { value: 8 }, uStep: { value: 1 } });
  private fill = pass(FILL, { t: { value: null }, px: { value: new Vector2() } });
  readonly down = pass(DOWN, { t: { value: null }, px: { value: new Vector2() }, uFirst: { value: 0 }, uCut: { value: .8 } });
  private up = pass(UP, { t: { value: null }, tSame: { value: null }, px: { value: new Vector2() }, uK: { value: .85 } });
  readonly film = pass(FILM, { tMain: { value: null }, tGlow: { value: null }, tBlur: { value: null }, uBlur: { value: 0 }, uGlow: { value: .3 }, uExposure: { value: 1 }, uVignette: { value: .42 }, uGrain: { value: .022 }, uTime: { value: 0 }, uFade: { value: 1 }, uAspect: { value: 1 }, uTint: { value: new Vector3(1, 1, 1) }, uFadeColor: { value: new Vector3() }, uRush: { value: 0 }, uWarp: { value: 0 }, uMid: { value: new Vector2(.5, .5) } });
  /** how much of the height the largest disc of light may have */
  static readonly WIDE = .021;
  constructor(private stage: Maker) {}
  get all() { return [this.halve, this.bokeh, this.fill, this.down, this.up, this.film]; }
  async warm() { for (const m of this.all) await this.screen.warm(this.stage.gl, m); }

  resize(w: number, h: number) {
    for (const r of [...this.levels, ...this.sums, this.half, this.wide, this.full]) r?.dispose();
    this.levels = []; this.sums = []; let a = Math.max(8, w >> 1), b = Math.max(8, h >> 1);
    if (this.stage.hdr) { this.half = this.stage.target(a, b); this.wide = this.stage.target(a, b); this.full = this.stage.target(a, b); }
    for (let i = 0; i < 6 && Math.min(a, b) >= 6; i++) { if (i || !this.stage.hdr) { this.levels.push(this.stage.target(a, b)); this.sums.push(this.stage.target(a, b)); } a >>= 1; b >>= 1; }
    this.film.uniforms.uAspect.value = w / h;
  }
  private px(m: RawShaderMaterial, w: number, h: number) { (m.uniforms.px.value as Vector2).set(1 / w, 1 / h); }

  /** blur: whether the lens is open at all */
  run(main: Texture, w: number, h: number, blur: boolean, to: WebGLRenderTarget | null = null) {
    const { screen, levels, sums, halve, bokeh, fill, down, up, film, half, wide, full } = this, { gl } = this.stage; let from = main, fw = w, fh = h;
    if (half && wide && full) {
      halve.uniforms.t.value = main; this.px(halve, w, h); screen.draw(gl, halve, half); from = half.texture; fw = half.width; fh = half.height;
      if (blur) {
        const max = Math.max(3, Math.max(w, h * .75) * Post.WIDE * .5); bokeh.uniforms.t.value = half.texture; this.px(bokeh, fw, fh); bokeh.uniforms.uMax.value = max; bokeh.uniforms.uStep.value = Math.max(.55, (max * max) / (light ? 94 : 152)); screen.draw(gl, bokeh, wide);
        fill.uniforms.t.value = wide.texture; this.px(fill, fw, fh); screen.draw(gl, fill, full); film.uniforms.tBlur.value = full.texture;
      }
    }
    film.uniforms.uBlur.value = blur && half ? 1 : 0;
    levels.forEach((r, i) => { down.uniforms.t.value = from; down.uniforms.uFirst.value = i ? 0 : 1; this.px(down, fw, fh); screen.draw(gl, down, r); from = r.texture; fw = r.width; fh = r.height; });
    for (let i = levels.length - 2; i >= 0; i--) { const s = i === levels.length - 2 ? levels[i + 1] : sums[i + 1]; up.uniforms.t.value = s.texture; up.uniforms.tSame.value = levels[i].texture; this.px(up, s.width, s.height); screen.draw(gl, up, sums[i]); }
    film.uniforms.tMain.value = main; film.uniforms.tGlow.value = sums[0].texture; screen.draw(gl, film, to);
  }
}
