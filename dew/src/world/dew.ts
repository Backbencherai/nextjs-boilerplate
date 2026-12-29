import { Vector3, BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, CustomBlending, DstColorFactor, OneFactor, ZeroFactor } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import { random } from "../lib/random";
import type { Garden } from "./garden";
import { BEND, CAUSTIC, SKIN, type Leaf, type Rim } from "./leaf";
import { WATER } from "./water";

/* Dew, the way it really comes: tiny drops start everywhere, grow, touch and become one, and new ones start in the gaps. The whole
   night is worked out once; every drop knows when it begins, where it goes and when it melts into another one. */
export type Dot = { x: number; y: number; r: number; /** when in the night it is there, 0 to 1 */ t: number };
export type Life = { x0: number; y0: number; r0: number; t0: number; x1: number; y1: number; r1: number; t1: number; /** part of the writing */ word: boolean };

/** is this place on the leaf, and how far from its rim (roughly)? */
export function ground(rim: Rim) {
  const N = 96, lo = new Float32Array(N + 1).fill(9), hi = new Float32Array(N + 1).fill(-9), at = (y: number) => ((y + .08) / 1.1) * N, side = (l: [number, number][], s: number) => { for (let i = 1; i < l.length; i++) { const [x0, y0] = l[i - 1], [x1, y1] = l[i], a = at(Math.min(y0, y1)), b = at(Math.max(y0, y1)); for (let j = Math.ceil(a); j <= b; j++) { const k = b - a < 1e-6 ? 0 : (j - at(y0)) / (at(y1) - at(y0)), x = Math.abs(x0 + (x1 - x0) * k); if (s > 0) { hi[j] = Math.max(hi[j], x); } else { lo[j] = Math.min(lo[j], -x); } } } }; side(rim.right, 1); side(rim.left, -1);
  // between the two round shoulders there is no leaf
  const notch = (l: [number, number][], y: number) => { for (let i = 1; i < l.length && l[i][1] <= l[i - 1][1] + 1e-6; i++) if (l[i][1] <= y) { const k = (l[i - 1][1] - y) / Math.max(1e-6, l[i - 1][1] - l[i][1]); return Math.abs(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k); } return 9; };
  const read = (a: Float32Array, y: number) => { const q = at(y), i = Math.max(0, Math.min(N - 1, Math.floor(q))), k = q - i; return a[i] * (1 - k) + a[i + 1] * k; };
  return (x: number, y: number) => { if (y < -.075 || y > .985) return -1; const d = x > 0 ? read(hi, y) - x : x - read(lo, y); return y < .012 ? Math.min(d, Math.abs(x) - (y < 0 ? notch(x > 0 ? rim.right : rim.left, y) : 0) - .012) : d; };
}
/** one night. words: the drops that write something; round them it stays clear */
export function night(rim: Rim, words: Dot[], many = 4200, seed = 11): Life[] {
  const rnd = random(seed), free = ground(rim), out: Life[] = [], STEPS = 110, CELL = .02, grid = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor((x + 1) / CELL) * 4096 + Math.floor((y + 1) / CELL); type D = { x: number; y: number; v: number; g: number; top: number; born: number; from: Life; live: boolean };
  const all: D[] = [], word = new Map<number, Dot[]>(); for (const w of words) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(w.x + i * CELL, w.y + j * CELL); (word.get(k) ?? word.set(k, []).get(k)!).push(w); } const taken = (x: number, y: number, r: number) => word.get(key(x, y))?.some((w) => (w.x - x) ** 2 + (w.y - y) ** 2 < (w.r * 1.35 + r + .0030) ** 2) ?? false;
  // near the writing the others stay as fine as mist, so that it can be read
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const w of words) { x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x); y0 = Math.min(y0, w.y); y1 = Math.max(y1, w.y); } const most = (x: number, y: number) => { if (!words.length) return .016; const d = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1)); return .0021 + .0125 * Math.min(1, Math.max(0, d - .015) / .16); };
  const R = (d: D) => Math.cbrt(d.v), begin = (x: number, y: number, v: number, t: number, g: number): D => ({ x, y, v, g, top: most(x, y) * (.6 + rnd() * .5), born: t, live: true, from: { x0: x, y0: y, r0: Math.cbrt(v), t0: t, x1: x, y1: y, r1: 0, t1: 9, word: false } });
  for (let s = 0; s < STEPS; s++) {
    const t = s / STEPS, fresh = Math.round((many / STEPS) * (t < .3 ? 2.1 : .53)); for (let i = 0; i < fresh; i++) { const x = (rnd() - .5) * .94, y = rnd() * 1.05 - .06; if (free(x, y) > .006 && !taken(x, y, .001)) all.push(begin(x, y, 1e-10, t + rnd() / STEPS, .55 + rnd() * .9)); }
    grid.clear(); all.forEach((d, i) => { if (!d.live) return; if (Math.cbrt(d.v) < d.top) d.v += d.g * 1.5e-9 * (1 + Math.cbrt(d.v) * 150); const k = key(d.x, d.y); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); });
    // whoever touches melts together: the larger one stays and moves a little towards the other
    for (const a of all) { if (!a.live) continue; const ra = R(a); if (taken(a.x, a.y, ra * .7)) a.g = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(key(a.x + i * CELL, a.y + j * CELL)); if (l) for (const n of l) { const b = all[n]; if (!b.live || b === a || b.v > a.v) continue; const rb = R(b); if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > ((ra + rb) * .90) ** 2) continue; const v = a.v + b.v, x = (a.x * a.v + b.x * b.v) / v, y = (a.y * a.v + b.y * b.v) / v, T = t + 1 / STEPS; b.live = false; Object.assign(b.from, { x1: x, y1: y, r1: rb, t1: T }); out.push(b.from); if (b.v > a.v * .06) { Object.assign(a.from, { x1: a.x, y1: a.y, r1: ra, t1: T }); out.push(a.from); a.from = { x0: x, y0: y, r0: Math.cbrt(v), t0: T, x1: x, y1: y, r1: 0, t1: 9, word: false }; } a.v = v; a.x = x; a.y = y; } } }
  }
  for (const d of all) if (d.live) { Object.assign(d.from, { x1: d.x, y1: d.y, r1: R(d), t1: 2 }); out.push(d.from); } for (const w of words) out.push({ x0: w.x, y0: w.y, r0: w.r * .1, t0: .30 + w.t * .52, x1: w.x, y1: w.y, r1: w.r, t1: 2, word: true }); return out;
}

export class Dew {
  readonly u = { uNight: { value: 0 }, uRun: { value: -1 }, uSize: { value: 1 }, /** the writing: how bright it is, where a ray of light wanders over it, how strong that is */ uShine: { value: new Vector3(.9, -2, 0) }, uTouch: { value: [0, 0, 0, 0, 0, 0].map(() => ({ x: 0, y: 0, z: -9 })) } }; mesh!: Mesh; shade!: Mesh; private g = new InstancedBufferGeometry(); private f = new InstancedBufferGeometry(); many = 0;
  constructor(readonly garden: Garden, readonly leaf: Leaf) {
    // drops: a polygon exactly around their outline, so their rims are as smooth as those of everything else. shadows: a flat sheet
    const E = 14, ring = [0, 0, 0], fan: number[] = []; for (let i = 0; i < E; i++) { const a = (i / E) * Math.PI * 2; ring.push(Math.cos(a), Math.sin(a), 1 / Math.cos(Math.PI / E)); fan.push(0, i + 1, ((i + 1) % E) + 1); } this.g.setAttribute("position", new BufferAttribute(new Float32Array(ring), 3)); this.g.setIndex(fan);
    this.f.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.f.setIndex([0, 1, 2, 0, 2, 3]);
    // where a drop is at this moment, for the drop itself and for the light it throws
    const where = `precision highp float;in vec3 position;in vec4 aA,aB,aC;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uEye;uniform float uNight,uRun,uSize;flat out vec3 vC,vT,vB,vN;flat out vec4 vR;flat out vec2 vP;flat out float vWord;out float vZ;${BEND}
bool drop(){float t=uNight,k=clamp((t-aA.w)/(aC.w>.5?.15:max(aB.w-aA.w,1e-4)),0.,1.);if(t<aA.w||t>=aB.w)return false;float gone=aB.w<1.5?smoothstep(aB.w-.004,aB.w,t):0.;vec2 p=mix(aA.xy,aB.xy,gone);float young=t-aA.w,r=mix(aA.z,aB.z,pow(k,.62))*uSize,tall=.80;
  // a drop that has just swallowed another one trembles for a moment
  float wob=exp(-young*170.)*sin(young*900.+aC.x*6.)*.22*step(.0045,r);vec2 s=vec2(r*(1.+wob),r*(1.-wob));
  // letting go: slowly at first, then faster and faster, along the fold to the tip
  if(uRun>=0.&&aC.y>=0.){float q=max(0.,(uRun-aC.y)/aC.z);if(q>=1.)return false;float e=q*q*(.35+.65*q);p.y+=(.985-p.y)*e;p.x*=pow(1.-e,1.25);p.x+=sin(e*9.+aC.x*6.)*.012*e*(1.-e)*4.;float v=min(1.,q*2.2);s=vec2(r*(1.-.24*v),r*(1.+.75*v));tall=mix(.80,.66,v);}
  mat3 f=leafF(p);vC=(uLeaf*vec4(leafP(p),1.)).xyz;vT=f[0];vB=f[1];vN=f[2];vR=vec4(s,r*tall,aC.x);vP=p;vWord=aC.w;return true;}`, out4 = "void main(){if(!drop()){gl_Position=vec4(2.,2.,2.,1.);return;}", uniforms = { ...garden.u, ...leaf.u, ...this.u };
    // the shadow with its bright spot: it multiplies what the leaf shows
    this.shade = new Mesh(this.f, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, depthWrite: false, transparent: true, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms, vertexShader: `${where}uniform vec3 uKey;out vec2 vQ;${out4}vec3 L=vec3(dot(uKey,vT),dot(uKey,vB),dot(uKey,vN));vec2 a=-normalize(L.xy+1e-5),b=vec2(-a.y,a.x);vec2 q=a*mix(-1.6,3.2,position.x*.5+.5)+b*position.y*1.2;vQ=q;vec2 p=vP+q*vR.xy;vec3 w=(uLeaf*vec4(leafP(p),1.)).xyz;w+=normalize(uEye-w)*.0009;vec4 e=viewMatrix*vec4(w,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${CAUSTIC}in vec2 vQ;flat in vec3 vT,vB,vN;out vec4 o;void main(){vec3 L=vec3(dot(uKey,vT),dot(uKey,vB),dot(uKey,vN));if(L.z<.03)discard;float k=caustic(vQ,L);k=mix(1.,k,smoothstep(3.2,2.2,length(vQ))*smoothstep(.03,.2,L.z));const vec3 f=vec3(.040,.092,.0135),t=vec3(.10,.205,.010);vec3 key=f*uKeyC*L.z*.32,rest=f*fill(vN)*.95+t*(uSunC*max(-dot(vN,uSun),0.)*.22+fill(-vN)*.62);o=vec4((rest*(.86+.14*min(k,1.))+key*k)/(rest+key),1.);}` })); this.shade.frustumCulled = false; this.shade.renderOrder = 110;
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms, vertexShader: `${where}out vec3 vW;${out4}
  // in a space where the drop is a ball of size one: the circle that the eye sees as its rim
  vec3 a=(uEye-vC)*mat3(vT/vR.x,vB/vR.y,vN/vR.z);float l=dot(a,a);vec3 A=a/sqrt(l),X=normalize(cross(A,abs(A.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),Y=cross(A,X),s=a/l+(X*position.x+Y*position.y)*position.z*sqrt(max(0.,1.-1./l));vW=vC+vT*s.x*vR.x+vB*s.y*vR.y+vN*s.z*vR.z;vW+=normalize(uEye-vW)*max(vR.x,vR.y)*1.05;vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${SKIN}${CAUSTIC}${WATER}in vec3 vW;flat in vec3 vC,vT,vB,vN;flat in vec4 vR;flat in vec2 vP;flat in float vWord;in float vZ;out vec4 o;uniform vec3 uEye,uShine;
vec3 bright(vec3 d){return min(sharp(d,2.2),vec3(9.));}
void main(){vec3 rd=normalize(vW-uEye),ro=uEye-vC;mat3 M=mat3(vT/vR.x,vB/vR.y,vN/vR.z);vec3 a=ro*M,d=rd*M; // the drop as a ball of size one
  float A=dot(d,d),B=dot(a,d),C=dot(a,a)-1.,D=B*B-A*C,px=length(fwidth(vW))*.7/min(vR.x,vR.y);float t=(-B-sqrt(max(D,0.)))/A;vec3 q=a+d*t;if(q.z<0.)discard;
  vec3 n=normalize(vT*q.x/vR.x+vB*q.y/vR.y+vN*q.z/vR.z);float nv=max(dot(n,-rd),0.),F=.02+.98*pow(1.-nv,5.);
  // through the water down to the leaf: the veins, larger than they are, and the light that has gathered there
  vec3 w=refract(rd,n,.75),wl=w*M;vec2 foot=q.xy+wl.xy*(q.z/max(-wl.z,.10));float fr=length(foot);vec2 on=fr>1.?foot/fr:foot;vec3 L=vec3(dot(uKey,vT),dot(uKey,vB),dot(uKey,vN));Skin k=skin(vP+on*vR.xy,max(0.,log2(px*min(vR.x,vR.y)*2090.)-1.2));
  vec3 N=normalize(vN+vT*k.tilt.x*.5+vB*k.tilt.y*.5),c=leafGlow(k,N,vN,1.,caustic(on*.985,L)*max(L.z,0.));
  // where the foot is not reached any more, one looks out at the other side
  if(fr>1.)c=mix(c,bright(normalize(w+vN*.35))*.8,smoothstep(1.,1.3,fr));c*=1.-F;
  float f2;c+=skinOf(rd,n,px,2.2,f2,uKey);
  // some drops stand just right: then they show one single colour of the rainbow
  float fire=pow(sat(sin(vR.w*71.+dot(rd,vT)*26.+dot(rd,vB)*19.)),24.);vec2 g=on+L.xy/max(length(L.xy),.05)*.62;c+=(.55+.45*cos(6.283*(vec3(0.,.33,.67)+vR.w*3.+dot(rd,vT)*2.)))*uKeyC*fire*exp(-dot(g,g)*26.)*3.2;
  // the writing catches more of the light than the rest, and flares up one drop after the other when the light wanders over it
  float pass=exp(-sq((vP.x+vP.y*.35-uShine.y)*7.))*uShine.z;c*=1.+vWord*(uShine.x+pass*1.5);vec2 h=q.xy-L.xy*.55;c+=vWord*uKeyC*(uShine.x*.10+pass*1.1)*(exp(-dot(h,h)*30.)+.35*exp(-dot(g,g)*9.))*mix(vec3(1.),.6+.6*cos(6.283*(vec3(0.,.33,.67)+vR.w*2.)),pass*.7);
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  /** order: when a drop lets go (below zero: never) and how long it runs, in seconds */
  fill(l: Life[], go: (d: Life, i: number) => [number, number]) { const n = (this.many = l.length), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), rnd = random(5); l.forEach((d, i) => { A.set([d.x0, d.y0, d.r0, d.t0], i * 4); B.set([d.x1, d.y1, d.r1, d.t1], i * 4); C.set([rnd(), ...go(d, i), d.word ? 1 : 0], i * 4); }); const a = new InstancedBufferAttribute(A, 4), b = new InstancedBufferAttribute(B, 4), c = new InstancedBufferAttribute(C, 4); for (const g of [this.g, this.f]) { g.setAttribute("aA", a); g.setAttribute("aB", b); g.setAttribute("aC", c); g.instanceCount = n; } }
}
