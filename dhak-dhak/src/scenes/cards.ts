import { BufferAttribute, CanvasTexture, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4 } from "three";
import { decode, file } from "../engine/assets";
import { CURVE, HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import type { Light } from "../engine/jewel";
import { light as small } from "../engine/light";
import { CARD } from "../shape/reel";

/* The cards of the reel: paper that bends. Every card knows how many turns it is away from the one that is being looked at. */
export type Card = { photo?: string; note: string; title?: string; under?: string };
const VS = /* glsl */ `${HEAD}
in vec2 position; in float aI; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uSun; uniform float uAt, uCount, uFan; uniform vec4 uCard; out vec3 vP, vN; out vec2 vU; out vec4 vS; flat out float vI; out float vX;
void main() {
  float n = uCount, x = mod(uAt - aI + n * .62, n) - n * .62;                    // 0: this one, below: not yet, above: already fallen
  float D = .0174533, f = clamp(x / .82, 0., 1.), fall = f * f * (3. - 2. * f), wait = max(-x, 0.), done = max(x - .82, 0.);
  float a = x < 0. ? -(1.4 + 1.7 * min(wait, 3.) + 4.35 * max(wait - 3., 0.)) * D * smoothstep(0., .9, wait) - .012 : -.012 + fall * 101. * D + done * 3.55 * D;
  float k = x < 0. ? .03 * smoothstep(2., 12., wait) : 1.35 * sin(3.14159 * pow(f, .8)) * (1. - .3 * f) + (x > .82 ? -.10 * exp(-done * 1.6) : 0.);      // the air holds its tip back
  k += .16 * exp(-done * 5.) * sin(done * 26.) * step(.82, x);
  float s = position.y, q = a - k * s; vec2 dir = abs(k) < .01 ? s * vec2(sin(a), cos(a)) : vec2(cos(q) - cos(a), sin(a) - sin(q)) / k; vec2 c = uCard.z * vec2(sin(a), cos(a)) + dir * uCard.y;
  vec4 w = modelMatrix * vec4(position.x * uCard.x, c.y, c.x, 1.); vP = w.xyz; vN = vec3(0., -sin(q), cos(q)); vU = vec2(position.x + .5, s); vI = mod(aI, 16.); vX = x; vS = uSun * w; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU; in vec4 vS; flat in float vI; in float vX; out vec4 o; uniform sampler2D uCards; uniform vec3 uEye; uniform float uPhotoK, uAt; uniform vec4 uCard; ${NOISE}${LENS}${CURVE}${LIGHT}
void main() {
  vec2 q = (abs(vU - .5) - .5) * uCard.xy + .018; if (length(max(q, 0.)) > .018) discard;
  vec3 v = normalize(uEye - vP), n = normalize(vN); bool front = dot(n, v) > 0.; if (!front) n = -n; vec2 cell = vec2(mod(vI, 4.), 3. - floor(vI / 4.)), uv = (cell + clamp(vU, .003, .997)) * .25;
  vec3 paper = vec3(.80, .74, .65), t = front ? textureGrad(uCards, uv, dFdx(vU) * .25, dFdy(vU) * .25).rgb : vec3(0.);
  // the lamps look at the one in front; the ones behind it stand in its shadow, and a falling one throws a shadow of its own
  float falling = fract(uAt), near = 1. - .55 * smoothstep(.2, 2.4, -vX), sh = vX < 0. && vX > -1.05 ? 1. - .55 * (1. - smoothstep(.05, .55, vX + 1.)) * smoothstep(.0, .12, vX + 1.) : 1.;
  float lit = front ? mix(.30, 1., smoothstep(.15, .9, n.z)) * near * sh * mix(.72, 1., shade(vS, 1.)) : .20 + .22 * sat(n.y);
  vec3 c = uncurve(linear(t)) * uPhotoK * lit; if (!front) { // the back: a thin golden line, and a small heart
    vec2 b = abs(vU - .5) * uCard.xy, e2 = .5 * uCard.xy - b; float edge = min(e2.x, e2.y), ln = smoothstep(.0016, .0006, abs(edge - .030)) + .6 * smoothstep(.0012, .0004, abs(edge - .036)); vec2 h = (vU - vec2(.5, .52)) * uCard.xy / .052; h.x = abs(h.x); h.y -= .32 * sqrt(h.x + .02) - .1; float heart = smoothstep(.04, -.04, length(h) - .72);
    vec3 ink = vec3(.42, .10, .07); c = mix(paper * (.86 + .1 * fbm(vU * vec2(30., 46.))), ink, sat(ln * .55 + heart * .8)) * lit * mix(.5, 1., shade(vS, .5)); } float e = pw(1. - abs(dot(n, v)), 4.); c += env(reflect(-v, n), .35) * (.02 + .10 * e) * lit; o = vec4(c, blur(length(uEye - vP)) );
}`;
export class Cards {
  readonly mesh: Mesh; private tex: CanvasTexture; readonly u;
  constructor(light: Light, sheet: HTMLCanvasElement, at: Vector3) {
    const S = 14, P: number[] = [], F: number[] = []; for (let j = 0; j <= S; j++) for (let i = 0; i <= 2; i++) P.push(i / 2 - .5, j / S); for (let j = 0; j < S; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i; F.push(a, a + 1, a + 4, a, a + 4, a + 3); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 2)); g.setIndex(F); g.setAttribute("aI", new InstancedBufferAttribute(Float32Array.from({ length: CARD.n }, (_, i) => i), 1)); g.instanceCount = CARD.n; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.tex = new CanvasTexture(sheet); this.tex.colorSpace = NoColorSpace; this.tex.minFilter = LinearMipmapLinearFilter; this.tex.magFilter = LinearFilter; this.tex.anisotropy = 4; this.tex.generateMipmaps = true;
    this.u = { ...light.u, uCards: { value: this.tex }, uAt: { value: 0 }, uCount: { value: CARD.n }, uFan: { value: 1 }, uCard: { value: new Vector4(CARD.w, CARD.h, CARD.hub, 0) } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: DoubleSide, blending: NoBlending })); this.mesh.position.copy(at); this.mesh.frustumCulled = false;
  }
  dispose() { this.tex.dispose(); }
}

/** paints sixteen cards on one sheet: a photo in its own colours, a white border and a line in handwriting */
export async function paint(cards: Card[], hand = "Kalam") {
  const W = small ? 256 : 448, H = Math.round((W * CARD.h) / CARD.w), c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = W * 4; c.height = H * 4; const m = W * .052, pw = W - 2 * m, ph = pw / .704, unit = W / 448;
  for (let i = 0; i < 16; i++) {
    const k = cards[i % cards.length], x = (i % 4) * W, y = Math.floor(i / 4) * H; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = "#f6efe2"; g.fillRect(x, y, W, H); g.textAlign = "center"; g.textBaseline = "alphabetic";
    if (k.photo) {
      try { const b = await decode(await file(`/photos/${k.photo}.webp`)), s = Math.max(pw / b.width, ph / b.height), w = pw / s, h = ph / s; g.drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, x + m, y + m, pw, ph); if ("close" in b) b.close(); } catch { g.fillStyle = "#d9cbb8"; g.fillRect(x + m, y + m, pw, ph); }
      g.fillStyle = "#3a2624"; let f = 25 * unit; g.font = `${f}px ${hand}, cursive`; while (g.measureText(k.note).width > pw * .98 && f > 12 * unit) { f *= .96; g.font = `${f}px ${hand}, cursive`; } g.fillText(k.note, x + W / 2, y + m + ph + (H - m - ph) * .60);
    } else {
      g.strokeStyle = "#b98a4a"; g.lineWidth = 2.4 * unit; g.strokeRect(x + m, y + m, pw, H - 2 * m); g.lineWidth = 1 * unit; g.strokeRect(x + m * 1.5, y + m * 1.5, pw - m, H - 3 * m); g.fillStyle = "#8c1220"; g.font = `${70 * unit}px "Rozha One", serif`; const l = (k.title ?? "").split("\n"); l.forEach((s, j) => g.fillText(s, x + W / 2, y + H * .46 + (j - (l.length - 1) / 2) * 74 * unit + 20 * unit)); g.fillStyle = "#3a2624"; g.font = `${27 * unit}px ${hand}, cursive`; (k.under ?? "").split("\n").forEach((s, j) => g.fillText(s, x + W / 2, y + H * .72 + j * 34 * unit));
    }
    g.restore();
  }
  return c;
}
export { Vector2 };
