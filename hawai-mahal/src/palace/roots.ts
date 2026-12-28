import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { random } from "../bunch/pack";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { light } from "../engine/light";
import { U } from "../sky/mood";
import type { Shapes } from "./load";

/* Roots that hang out of the earth under the palace: as thick as a thumb where they come out, thin as a thread where they
   end, with small ones growing out of the big ones. They start where studio/palace.py has planted one. */
type V3 = [number, number, number];
export class Roots {
  readonly mesh: Mesh; readonly u;
  /** free: nothing may hang here */
  constructor(s: Shapes, grain: Texture, free: (x: number, z: number) => boolean) {
    const a = s.soft.getAttribute("aP").array as Uint16Array, { lo, span } = s.soft.userData as { lo: number[]; span: number[] }, ends = new Map<number, { top: V3; foot: V3 }>();
    for (let i = 0; i < a.length; i += 4) { const id = a[i + 3]; if (s.pieces[id]?.mat !== "root") continue; const p = [0, 1, 2].map((k) => lo[k] + (a[i + k] / 65535) * span[k]) as V3, e = ends.get(id); if (!e) ends.set(id, { top: p, foot: p }); else { if (p[1] > e.top[1]) e.top = p; if (p[1] < e.foot[1]) e.foot = p; } }
    const C: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [], rnd = random(11), add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    /** one root. far: how much of the way from the earth to the thinnest end lies behind and before it */
    const tube = (way: (u: number) => V3, thick: (u: number) => number, n: number, around: number, far: [number, number]) => {
      const P = Array.from({ length: n + 1 }, (_, i) => way(i / n)), first = C.length / 4; let up = new Vector3(1, 0, 0); let run = rnd() * 9;
      for (let i = 0; i <= n; i++) {
        const q = P[Math.max(0, i - 1)], r = P[Math.min(n, i + 1)], t = new Vector3(r[0] - q[0], r[1] - q[1], r[2] - q[2]).normalize(), side = new Vector3().crossVectors(t, up).normalize(); up = new Vector3().crossVectors(side, t).normalize(); if (i) run += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); const u = i / n, f = far[0] + (far[1] - far[0]) * u;
        for (let k = 0; k <= around; k++) { const b = (k / around) * Math.PI * 2, c = Math.cos(b), d = Math.sin(b); C.push(...P[i], thick(u)); N.push(side.x * c + up.x * d, side.y * c + up.y * d, side.z * c + up.z * d, f); T.push(k / around, run); }
        if (i < n) for (let k = 0; k < around; k++) { const o = first + i * (around + 1) + k; I.push(o, o + 1, o + around + 1, o + 1, o + around + 2, o + around + 1); }
      }
    };
    for (const { top, foot } of ends.values()) {
      const long = top[1] - foot[1]; if (long < .15 || free((top[0] + foot[0]) / 2, (top[2] + foot[2]) / 2) || free(top[0], top[2])) continue;
      const l = Math.hypot(top[0], top[2] - .35) || 1, d: V3 = [top[0] / l, 0, (top[2] - .35) / l], f = [rnd() * 7, rnd() * 7, rnd() * 7, rnd() * 7], bend = .05 + .06 * long, r0 = .008 + .013 * rnd() * Math.min(1.3, .35 + long * .6), L = long * (.8 + .5 * rnd());
      const way = (u: number): V3 => { const e = Math.min(1, u * 5), w = bend * Math.pow(u, .7), wx = Math.sin(u * 5.2 + f[0]) + .42 * Math.sin(u * 12.5 + f[1]) + .16 * Math.sin(u * 29 + f[2]), wz = Math.cos(u * 4.6 + f[3]) + .42 * Math.sin(u * 11.3 + f[0]) + .16 * Math.sin(u * 27 + f[1]); return [top[0] + d[0] * (-.12 + .26 * Math.sin(e * 1.57)) + (foot[0] - top[0]) * u * .7 + w * wx, top[1] + .10 * (1 - e) - L * Math.pow(u, 1.12), top[2] + d[2] * (-.12 + .26 * Math.sin(e * 1.57)) + (foot[2] - top[2]) * u * .7 + w * wz]; };
      const thick = (u: number) => r0 * Math.pow(1 - u, .72) * (1 + .13 * Math.sin(u * 37 + f[1])) + .0011; tube(way, thick, light ? 13 : 17, 5, [0, 1]);
      for (let i = 0, m = light ? 2 : 3 + Math.floor(rnd() * 4); i < m; i++) {
        const u0 = .10 + .76 * rnd(), p = way(u0), b = rnd() * 6.28, out: V3 = [Math.cos(b) * .8 + d[0] * .4, 0, Math.sin(b) * .8 + d[2] * .4], h = Math.min(.95, L * (.20 + .42 * rnd()) * (1.1 - .55 * u0)), g = [rnd() * 7, rnd() * 7], s0 = thick(u0) * (.42 + .22 * rnd());
        const side = (v: number): V3 => { const q = add(p, out, h * .42 * Math.sin(v * 1.45)), w = h * .055 * v; return [q[0] + w * (Math.sin(v * 9 + g[0]) + .5 * Math.sin(v * 21 + g[1])), q[1] - h * (.16 * v + .84 * Math.pow(v, 1.75)), q[2] + w * (Math.cos(v * 8 + g[1]) + .5 * Math.sin(v * 19 + g[0]))]; }, far = Math.min(1, u0 + .35);
        tube(side, (v) => s0 * Math.pow(1 - v, .7) + .0008, light ? 7 : 9, 3, [u0, far]);
        if (!light) for (let j = 0; j < 2; j++) { const v0 = .2 + .6 * rnd(), q0 = side(v0), c = rnd() * 6.28, z = h * (.18 + .25 * rnd()); tube((v) => [q0[0] + Math.cos(c) * z * .5 * Math.sin(v * 1.4) + z * .05 * Math.sin(v * 11 + c), q0[1] - z * Math.pow(v, 1.6), q0[2] + Math.sin(c) * z * .5 * Math.sin(v * 1.4)], (v) => s0 * .42 * (1 - v) + .0007, 4, 3, [far, 1]); }
      }
    }
    const g = new BufferGeometry(); g.setAttribute("aC", new BufferAttribute(new Float32Array(C), 4)); g.setAttribute("aN", new BufferAttribute(new Float32Array(N), 4)); g.setAttribute("aT", new BufferAttribute(new Float32Array(T), 2)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 20);
    this.u = { uGrain: { value: grain }, uFoggy: { value: 0 }, /** how many dots the picture is high */ uView: { value: 900 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, alphaToCoverage: true, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec4 aC,aN;in vec2 aT;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uWind;uniform float uView,uTime;out vec3 vN,vV,vW;out vec2 vT;out float vF,vA;
void main(){vec3 p=aC.xyz;float f=aN.w,s=uTime*1.1+p.x*1.7+p.z*2.3;p+=vec3(sin(s),0.,cos(s*.83+1.))*(.006+.016*length(uWind.xz))*f*f;vec4 c=viewMatrix*vec4(p,1.);
  // never thinner than a dot: then it gets fainter instead
  float dot_=max(.001,-c.z)/(projectionMatrix[1][1]*uView*.5),r=max(aC.w,dot_*.62);vA=aC.w/r;p+=aN.xyz*r;vN=aN.xyz;vW=p;vV=cameraPosition-p;vT=aT;vF=f;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV,vW;in vec2 vT;in float vF,vA;out vec4 o;uniform sampler2D uGrain;uniform vec3 uLow;uniform float uFoggy;
void main(){vec3 N=normalize(vN);vec4 a=texture(uGrain,vec2(vT.x*.5,vT.y*.9)),b=texture(uGrain,vec2(vT.x*1.5,vT.y*4.3));vec3 base=mix(vec3(.070,.040,.024),vec3(.215,.140,.086),a.r*.55+b.g*.45)*(.72+.5*b.r);base=mix(base,vec3(.30,.215,.140),vF*vF*.55);
  // the earth above it takes some of the sky away, and the rock some of the sun
  float open=mix(.28,1.,smoothstep(0.,.42,vF)),sun=smoothstep(-.45,.45,dot(normalize(vW.xz-vec2(0.,.35)),normalize(uSunDir.xz+1e-4)))*mix(.35,1.,vF);sun=mix(sun,1.,smoothstep(.35,.9,uSunDir.y)*.4);
  vec3 lit=around(N)*open+uSunC*sun*(sat(dot(N,uSunDir))*.85+.10+.30*pow(sat(dot(-normalize(vV),uSunDir)),6.))+uFlash*open+uLampC*.05;vec3 c=film(base*lit);o=vec4(mix(c,uLow,uFoggy*sat(length(vV)/60.)),vA);}` })); this.mesh.frustumCulled = false;
  }
}
