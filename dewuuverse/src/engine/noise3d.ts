import { LinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType, WebGL3DRenderTarget, type Data3DTexture, type WebGLRenderer } from "three";
import { Screen, pass } from "./post";
import { NOISE } from "./glsl";

/* A block of clouds that repeats without a seam in all directions, worked out by the graphics chip in a moment.
   r: soft clouds, g: threads, b: billows, a: more soft clouds (for bending the others) */
const FS = /* glsl */ `
in vec2 vUv; out vec4 o; uniform float uZ;
${NOISE}
ivec3 wrap(ivec3 p, int n) { return ((p % n) + n) % n; }
float grad(vec3 p, int n, int s) {
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); float v[8];
  for (int k = 0; k < 8; k++) { ivec3 c = ivec3(k & 1, (k >> 1) & 1, (k >> 2) & 1); v[k] = dot(normalize(rnd(wrap(i + c, n) + s * 131) * 2. - 1. + 1e-3), f - vec3(c)); }
  return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z);
}
float cells(vec3 p, int n, int s) {
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float m = 9.;
  for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec3 c = ivec3(x, y, z); vec3 q = vec3(c) + rnd(wrap(i + c, n) + s * 77) - f; m = min(m, dot(q, q)); }
  return 1. - clamp(sqrt(m), 0., 1.);
}
float soft(vec3 u, int n, int s) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * grad(u * float(n), n, s + i); a *= .5; n *= 2; } return v; }
void main() {
  vec3 u = vec3(vUv, uZ);
  vec3 w = vec3(soft(u, 3, 11), soft(u, 3, 23), soft(u, 3, 37));
  float t = 0., a = .55, p = 1.; int n = 3;
  for (int i = 0; i < 4; i++) { float q = 1. - abs(grad((u + w * .16) * float(n), n, 51 + i)) * 2.6; q = clamp(q, 0., 1.); q *= q; t += a * q * p; p = q; a *= .56; n *= 2; }
  float b = cells(u * 4., 4, 5) * .60 + cells(u * 8., 8, 6) * .27 + cells(u * 16., 16, 7) * .13;
  o = vec4(clamp(soft(u, 4, 71) * 1.05 + .5, 0., 1.), clamp(t * 1.05, 0., 1.), clamp(b * 1.25 - .10, 0., 1.), clamp(soft(u, 6, 91) * 1.1 + .5, 0., 1.));
}`;

export function clouds3d(gl: WebGLRenderer, n = 96): Data3DTexture {
  const rt = new WebGL3DRenderTarget(n, n, n, { type: UnsignedByteType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false });
  const t = rt.texture; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  const m = pass(FS, { uZ: { value: 0 } }), s = new Screen();
  for (let i = 0; i < n; i++) { m.uniforms.uZ.value = (i + .5) / n; s.draw(gl, m, rt, i); }
  gl.setRenderTarget(null); m.dispose();
  return t as unknown as Data3DTexture;
}
