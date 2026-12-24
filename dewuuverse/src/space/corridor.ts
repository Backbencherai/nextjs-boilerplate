import { PerspectiveCamera, Scene, Vector2, Vector4, type Data3DTexture, type Texture } from "three";
import type { Stage, World } from "../engine/stage";
import { tex } from "../engine/tex";
import { ratio } from "../photos";
import { clamp, cover, ease, mix, type Uniforms } from "./view";

/* Inside the black hole. Time is a place here: every moment has its own hall of light, and the walls
   are the colours of its photo, pulled out into long threads. At the end of each hall hangs the photo. */
const FS = /* glsl */ `
uniform sampler3D uN; uniform sampler2D tA, tB, tAd, tBd; uniform vec4 uA, uB; uniform vec2 uTan, uMid, uLean; uniform float T, uGo, uK, uRush, uDark;
vec3 pic(sampler2D t, sampler2D d, vec2 uv) { float z = texture(d, uv).r; z = texture(d, uv - (z - .45) * uLean).r; return texture(t, clamp(uv - (z - .45) * uLean, .002, .998)).rgb; }
/* the walls: light threads in the colours at the edge of the photo */
vec3 hall(sampler2D t, vec2 p, vec2 half_, float d, float seed) {
  vec2 k = half_ / max(abs(p), 1e-4); float w = min(k.x, k.y); bool side = k.x < k.y; vec2 q = clamp(p * w / half_, -1., 1.); float along = side ? q.y : q.x, z = d - w;
  float line = floor((along * .5 + .5) * (side ? 170. : 120.)), r = hash(vec2(line, seed + (side ? (p.x > 0. ? 3. : 5.) : (p.y > 0. ? 7. : 9.)))), r2 = hash(vec2(line + 31., seed));
  float deep = .012 + .05 * r2; vec2 uv = q * (1. - deep) * .5 + .5; vec3 c = textureLod(t, uv, 3.2).rgb, own = textureLod(t, uv, 1.6).rgb; c = mix(c, own, .5); { float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.45); c = max(c, 0.) / (1. + 1.9 * l); }
  float run = uGo + d - w, puls = fract(run * .045 * (.5 + r) + r * 9. - T * .05); puls = pow(puls, 9.) * 5. + pw(1. - puls, 14.) * .6;
  vec4 n = texture(uN, vec3(along * 1.7 + seed, run * .012, r * .15)); float th = .20 + 1.5 * pow(r, 3.) + 1.1 * n.g * n.r;
  float near = smoothstep(0., d * .55, w), glow = exp(-z * .30) * 2.2 + .35;
  vec3 warm = mix(vec3(1., .42, .30), vec3(.45, .55, 1.), n.b); c = c * (1.0 + glow) * th + (c + .10) * warm * puls * (.55 + r2) * 1.3 + warm * .03 * th;
  float edge = min(1. - abs(side ? q.y : q.x), 1.) ; c *= mix(.55, 1., smoothstep(0., .22, edge)); return c * mix(.25, 1., near);
}
vec4 frame(sampler2D t, sampler2D d, vec2 p, vec4 f, float seed, bool deep) {
  vec2 q = p * f.z / f.xy; vec2 a = abs(q); vec2 px = f.xy / f.z * 700.; float in_ = clamp((1. - a.x) * px.x, 0., 1.) * clamp((1. - a.y) * px.y, 0., 1.);
  vec3 c = f.w > .001 && in_ > 0. ? pic(t, d, q * .5 + .5) : vec3(0.); return vec4(c, in_ * f.w);
}
void main() {
  vec2 p = (vUv * 2. - 1. - uMid) * uTan; vec4 fa = frame(tA, tAd, p, uA, 1., true); vec2 qa = abs(p * uA.z / uA.xy); bool in_ = max(qa.x, qa.y) < 1. || uA.z <= 0.;
  vec3 c = vec3(0.); float own = 0.;
  if (in_ && fa.a < .999) { vec4 fb = frame(tB, tBd, p, uB, 2., true); vec2 qb = abs(p * uB.z / uB.xy); if (max(qb.x, qb.y) < 1.) { c = fb.rgb * fb.a; own = fb.a; } else c = hall(tB, p, uB.xy, uB.z, uB.x * 7.); }
  if (in_) { c = mix(c, fa.rgb, fa.a); own = mix(own, 1., fa.a); } else c = hall(tA, p, uA.xy, uA.z, uA.x * 7.);
  // the frame around the photo is light itself
  float rim = max(qa.x, qa.y); c += vec3(1., .78, .60) * exp(-abs(rim - 1.) * 60.) * .9 * step(.0, uA.z) * uA.w * (1. - own * .75);
  c *= mix(1., mix(1., .13, uDark), (1. - own) * (1. - smoothstep(.20, .40, vUv.y)));
  o = vec4(c * uK, own * uK);
}`;

export type Hang = { id: string; hold: number };
export class Corridor implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(60, 1, .1, 100); readonly look = { exposure: 1, glow: .5, cut: .55, vignette: .3, fade: 1 };
  private u: Uniforms; private pics = new Map<number, { t: Texture; d: Texture }>(); private asked = new Map<number, Promise<void>>(); readonly starts: number[] = []; readonly end: number;
  readonly ready: Promise<void>;
  constructor(private stage: Stage, noise: Data3DTexture, readonly list: Hang[]) {
    this.u = { uN: { value: noise }, tA: { value: null }, tB: { value: null }, tAd: { value: null }, tBd: { value: null }, uA: { value: new Vector4(1, 1, 5, 1) }, uB: { value: new Vector4(1, 1, 20, 1) }, uTan: { value: new Vector2(1, 1) }, uMid: { value: new Vector2(0, 0) }, uLean: { value: new Vector2() }, T: stage.time, uGo: { value: 0 }, uK: { value: 1 }, uRush: { value: 0 }, uDark: { value: 1 } };
    this.scene.add(cover(FS, this.u)); let at = 0; for (const h of list) { this.starts.push(at); at += h.hold; } this.end = at;
    this.ready = Promise.all([this.need(0), this.need(1)]).then(() => {});
  }
  /** loads one photo and hands it to the graphics chip before it is needed */
  need(k: number): Promise<void> {
    if (k < 0 || k >= this.list.length || this.pics.has(k)) return Promise.resolve(); let p = this.asked.get(k);
    if (!p) { const id = this.list[k].id; p = Promise.all([tex(`/photos/${id}.webp`), tex(`/photos/${id}-d.webp`, { color: false, mips: false })]).then(([t, d]) => { this.asked.delete(k); this.pics.set(k, { t, d }); this.stage.gl.initTexture(t); this.stage.gl.initTexture(d); }); this.asked.set(k, p); p.catch(() => this.asked.delete(k)); } return p;
  }
  async load(i: number) { for (let k = 0; k <= Math.min(i, this.list.length - 1); k++) await this.need(k); }
  has(k: number) { return this.pics.has(k); }
  /** the photo for this moment has not arrived yet */
  lacks(t: number) { let i = this.starts.length - 1; while (i > 0 && t < this.starts[i]) i--; if (this.pics.has(i)) return false; void this.need(i); return true; }
  /** only these stay in memory */
  keep(...k: number[]) { for (const [i, p] of this.pics) if (!k.includes(i)) { p.t.dispose(); p.d.dispose(); this.pics.delete(i); } }
  /** size of a photo at the distance where one looks at it (distance 1) */
  private size(i: number) { const s = this.stage, q = this.room; if (q) { const r = ratio(this.list[i].id), H = Math.tan(Math.PI / 6), h = Math.min((q[3] - q[1]) * H, ((q[2] - q[0]) * H * s.aspect) / r) * .955; return [h * r, h]; } return this.fill(i); }
  /** the part of the screen that is free for the photo: left, top, right, bottom, from 0 to 1. Without it the photo takes what it likes */
  room: [number, number, number, number] | null = null;
  /** how much of the height is free between the age of the universe and the words, and how far the middle of it is above the middle of the screen */
  private free(): [number, number] {
    // the age stands in the middle of the top or, in wide windows, in the corner; the longest sentence takes three lines, or two where there is more room (see film.css)
    const { cssW: w, cssH: h, aspect: a } = this.stage, low = h <= 520 && w > h, size = low ? 20 : clamp(w * .061, 21, 34), lines = low ? (w < 760 ? 2 : 1) : w >= 900 ? 2 : 3, top = low ? 22 : a >= 1.2 ? 56 : Math.max(78, h * .12);
    const end = Math.min(h - (low ? 66 : w >= 900 && h >= 560 ? 96 : 92) - size * 1.3 * lines - 14, a < .9 ? h * .71 : h), room = (end - top) / h; return [room, 1 - (2 * top) / h - room];
  }
  private fill(i: number) { const s = this.stage, r = ratio(this.list[i].id), tall = s.aspect < .9, H = Math.tan(Math.PI / 6), W = H * s.aspect, h = Math.min(H * this.free()[0], (W * (tall ? .90 : .75)) / r); return [h * r, h]; }
  tick(t: number) {
    const { starts, list } = this; let i = starts.length - 1; while (i > 0 && t < starts[i]) i--; if (!this.pics.has(i)) { this.u.uK.value = 0; return; }
    this.show(i, i + 1, (t - starts[i]) / list[i].hold, t, i === 0, t * 5 + i * 30); void this.need(i + 1).then(() => this.need(i + 2)).then(() => this.need(i + 3)).catch(() => {}); this.keep(i - 1, i, i + 1, i + 2, i + 3);
  }
  /** photo i, and photo j far behind it. v: 0 it has just come, .42 to .74 one looks at it, 1 one has flown through it */
  show(i: number, j: number, v: number, t: number, start = false, go = t * 5) {
    const { stage: s, u } = this, H = Math.tan(Math.PI / 6), a = this.pics.get(i), b = this.pics.get(j); if (!a) return;
    // far away, close, slow while one looks, and through
    const come = start ? 1 - Math.pow(1 - clamp(v / .42), 3) : 1, z = start && v < .42 ? mix(26, 1.10, come) : mix(1.10, .93, clamp((v - (start ? .42 : 0)) / (start ? .32 : .74))) * (1 - Math.pow(clamp((v - .74) / .26), 2.1));
    const through = ease(v, .76, .93), [w, h] = this.size(i); (u.uA.value as Vector4).set(w, h, Math.max(z, .0001), 1 - through); u.tA.value = a.t; u.tAd.value = a.d;
    if (b) { const [w2, h2] = this.size(j), c = 1 - Math.pow(1 - clamp((v - .74) / .26), 1.7); (u.uB.value as Vector4).set(w2, h2, mix(15, 1.10, c), 1); u.tB.value = b.t; u.tBd.value = b.d; } else (u.uB.value as Vector4).set(w, h, 40, 0);
    (u.uTan.value as Vector2).set(H * s.aspect, H); const q = this.room; if (q) (u.uMid.value as Vector2).set(q[0] + q[2] - 1, 1 - q[1] - q[3]); else (u.uMid.value as Vector2).set(0, this.free()[1]); const lean = .020; (u.uLean.value as Vector2).set(Math.sin(t * 1.1) * lean + this.lean[0], Math.cos(t * .9) * lean * .5 + this.lean[1]);
    u.uGo.value = go + 30 * ease(v, .74, 1); u.uK.value = start ? ease(v, 0, .3) : 1; this.look.glow = mix(.5, 1.1, ease(v, .74, .9) * (1 - ease(v, .93, 1)));
  }
  /** the finger moves the view a little */
  lean = [0, 0];
  dispose() { this.keep(); }
}
