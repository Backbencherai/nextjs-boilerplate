import { BufferAttribute, BufferGeometry, GLSL3, Mesh, OrthographicCamera, RawShaderMaterial, Scene, Vector2, Vector3, type Texture, type WebGL3DRenderTarget, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { HEAD, NOISE } from "./glsl";
import { HUE } from "./hue";

const VS = /* glsl */ `${HEAD}
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

/** one triangle that covers the whole screen */
export class Screen {
  private scene = new Scene();
  private cam = new OrthographicCamera();
  private mesh: Mesh;
  constructor() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mesh = new Mesh(g);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }
  draw(gl: WebGLRenderer, mat: RawShaderMaterial, to: WebGLRenderTarget | WebGL3DRenderTarget | null, layer = 0) {
    this.mesh.material = mat;
    gl.setRenderTarget(to as WebGLRenderTarget | null, layer);
    gl.render(this.scene, this.cam);
  }
  /** builds a program ahead of time, without holding everything up */
  async warm(gl: WebGLRenderer, mat: RawShaderMaterial) { this.mesh.material = mat; await gl.compileAsync(this.scene, this.cam); }
}

export const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
  new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: HEAD + fragmentShader, uniforms, depthTest: false, depthWrite: false });

/* should a phone ever answer with "not a number" or "endless", that one pixel stays dark instead of spreading through the glow */
const SANE = /* glsl */ `vec3 sane(vec3 c) { uvec3 e = floatBitsToUint(c) & uvec3(0x7F800000u); return vec3(e.x == 0x7F800000u ? 0. : c.x, e.y == 0x7F800000u ? 0. : c.y, e.z == 0x7F800000u ? 0. : c.z); }`;

const DOWN = /* glsl */ `
in vec2 vUv; out vec4 o;
uniform sampler2D t; uniform vec2 px; uniform float uFirst, uCut;
${SANE}
vec3 s(vec2 d) { return min(uFirst > .5 ? sane(texture(t, vUv + d * px).rgb) : texture(t, vUv + d * px).rgb, vec3(40.)); }
vec3 soft(vec3 c) { if (uCut < .01) return c; float l = max(c.r, max(c.g, c.b)); float k = clamp(l - uCut, 0., .56); return c * max(k * k / 1.13, l - uCut - .28) / max(l, 1e-4); }
void main() {
  vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1)), e = s(vec2(0));
  if (uFirst > .5) {
    a = soft(a); b = soft(b); c = soft(c); d = soft(d); e = soft(e);
    // one very bright dot must not flicker
    vec4 w = 1. / (1. + vec4(max(a.r, a.g), max(b.r, b.g), max(c.r, c.g), max(d.r, d.g)));
    float we = 1. / (1. + max(e.r, e.g));
    o = vec4((a * w.x + b * w.y + c * w.z + d * w.w + e * we * 2.) / (w.x + w.y + w.z + w.w + we * 2.), 1.);
  } else o = vec4((a + b + c + d) * .1875 + e * .25, 1.);
}`;

const UP = /* glsl */ `
in vec2 vUv; out vec4 o;
uniform sampler2D t, tSame; uniform vec2 px; uniform float uK;
void main() {
  vec3 c = texture(t, vUv).rgb * 4.;
  c += (texture(t, vUv + vec2(px.x, 0)).rgb + texture(t, vUv - vec2(px.x, 0)).rgb + texture(t, vUv + vec2(0, px.y)).rgb + texture(t, vUv - vec2(0, px.y)).rgb) * 2.;
  c += texture(t, vUv + px).rgb + texture(t, vUv - px).rgb + texture(t, vUv + vec2(px.x, -px.y)).rgb + texture(t, vUv + vec2(-px.x, px.y)).rgb;
  o = vec4(texture(tSame, vUv).rgb + c / 16. * uK, 1.);
}`;

/* The last step: glow, exposure, a film curve, a little grain. Pictures are drawn with alpha 1:
   they keep their own colours and are not bent by the curve. */
const FILM = /* glsl */ `
in vec2 vUv; out vec4 o;
uniform sampler2D tMain, tGlow; uniform float uGlow, uExposure, uVignette, uGrain, uTime, uFade, uAspect, uHueK; uniform vec3 uTint, uFadeColor; uniform mat3 uHue;
${NOISE}${SANE}
vec3 curve(vec3 x) {
  // soft shoulder, slightly deep blacks; very bright light loses its colour like on film
  float l = dot(x, vec3(.2627, .678, .0593));
  x = mix(x, vec3(l), smoothstep(1.2, 9., l) * .55);
  const float a = 2.35, b = .045, c = 2.28, d = .60, e = .12;
  return clamp(x * (a * x + b) / (x * (c * x + d) + e), 0., 1.);
}
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec4 m = texture(tMain, vUv); m.rgb = sane(m.rgb);
  vec3 g = texture(tGlow, vUv).rgb * uGlow;
  vec3 film = srgb(curve((m.rgb + g) * uExposure)); if (uHueK > 0.) film = mix(film, clamp(uHue * film, 0., 1.), uHueK);
  vec3 own = srgb(clamp(m.rgb + g * .35, 0., 1.));
  vec3 c = mix(film, own, clamp(m.a, 0., 1.));
  vec2 q = (vUv - .5) * vec2(min(uAspect, 1.), min(1. / uAspect, 1.)) * 2.;
  c *= 1. - uVignette * smoothstep(.35, 1.55, dot(q, q));
  c = mix(c, c * uTint, .5);
  c += (hash(vUv * 917. + fract(uTime) * 61.) - .5) * uGrain;
  o = vec4(mix(uFadeColor, c, uFade), 1.);
}`;

export class Post {
  private screen = new Screen();
  private levels: WebGLRenderTarget[] = [];
  private sums: WebGLRenderTarget[] = [];
  readonly down = pass(DOWN, { t: { value: null }, px: { value: new Vector2() }, uFirst: { value: 0 }, uCut: { value: .72 } });
  private up = pass(UP, { t: { value: null }, tSame: { value: null }, px: { value: new Vector2() }, uK: { value: 0.85 } });
  readonly film = pass(FILM, {
    tMain: { value: null }, tGlow: { value: null }, uGlow: { value: 0.32 }, uExposure: { value: 1 }, uVignette: { value: 0.42 }, uGrain: { value: 0.022 },
    uTime: { value: 0 }, uFade: { value: 1 }, uAspect: { value: 1 }, uTint: { value: new Vector3(1, 0.985, 0.96) }, uFadeColor: { value: new Vector3(0, 0, 0) }, uHue: HUE, uHueK: { value: 0 },
  });
  constructor(private stage: { gl: WebGLRenderer; target(w: number, h: number): WebGLRenderTarget }) {}

  resize(w: number, h: number) {
    for (const r of [...this.levels, ...this.sums]) r.dispose();
    this.levels = []; this.sums = [];
    let a = Math.max(8, w >> 1), b = Math.max(8, h >> 1);
    for (let i = 0; i < 6 && Math.min(a, b) >= 6; i++) {
      this.levels.push(this.stage.target(a, b));
      this.sums.push(this.stage.target(a, b));
      a >>= 1; b >>= 1;
    }
    this.film.uniforms.uAspect.value = w / h;
  }

  run(main: Texture, w: number, h: number, to: WebGLRenderTarget | null = null) {
    const { screen, levels, sums, down, up, film } = this, { gl } = this.stage;
    let from = main, fw = w, fh = h;
    levels.forEach((r, i) => {
      down.uniforms.t.value = from; down.uniforms.uFirst.value = i ? 0 : 1;
      (down.uniforms.px.value as Vector2).set(1 / fw, 1 / fh);
      screen.draw(gl, down, r);
      from = r.texture; fw = r.width; fh = r.height;
    });
    for (let i = levels.length - 2; i >= 0; i--) {
      const small = i === levels.length - 2 ? levels[i + 1] : sums[i + 1];
      up.uniforms.t.value = small.texture; up.uniforms.tSame.value = levels[i].texture;
      (up.uniforms.px.value as Vector2).set(1 / small.width, 1 / small.height);
      screen.draw(gl, up, sums[i]);
    }
    film.uniforms.tMain.value = main; film.uniforms.tGlow.value = sums[0].texture;
    screen.draw(gl, film, to);
  }
}
