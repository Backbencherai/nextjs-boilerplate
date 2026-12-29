import { BufferAttribute, BufferGeometry, DynamicDrawUsage, GLSL3, Mesh, RawShaderMaterial, Vector3 } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import { random } from "../lib/random";
import { Balls } from "./balls";
import type { Garden } from "./garden";
import { WATER } from "./water";

/* When a drop lands, the water stands up in a thin round wall. Its rim cannot stay smooth: it gathers into fingers, and every
   finger throws a pearl. For a few hundredths of a second that is a crown. */
const F = 17, EACH = 26, A = F * EACH, S = 40, TAU = Math.PI * 2;
export class Crown {
  readonly mesh: Mesh; readonly pearls: Balls; readonly group: Mesh[]; private P = new Float32Array(A * S * 3); private T = new Float32Array(A * S); private N = new Float32Array(A * S * 3); private g = new BufferGeometry(); readonly u = { uMid: { value: new Vector3() }, /** the sun gets into it: then it is of gold */ uGold: { value: 0 } };
  private f: { a: number; tall: number; lean: number; free: number; size: number; more: number }[] = []; private last = -1; private ang = new Float32Array(A);
  constructor(garden: Garden) {
    const rnd = random(31), I: number[] = []; for (let i = 0; i < F; i++) this.f.push({ a: ((i + (rnd() - .5) * .34) / F) * TAU, tall: .72 + rnd() * .50, lean: (rnd() - .5) * .10, free: rnd(), size: .8 + rnd() * .5, more: rnd() }); // the wall is made finer where the fingers are
    for (let k = 0; k < F; k++) { const c = this.f[k].a, l = (this.f[(k + F - 1) % F].a - (k ? 0 : TAU) + c) / 2, r = (this.f[(k + 1) % F].a + (k < F - 1 ? 0 : TAU) + c) / 2; for (let i = 0; i < EACH; i++) { const u = (i / EACH) * 2 - 1; this.ang[k * EACH + i] = u < 0 ? c + (l - c) * Math.pow(-u, 1.9) : c + (r - c) * Math.pow(u, 1.9); } }
    for (let j = 0; j < A; j++) for (let i = 0; i < S - 1; i++) { const n = (j + 1) % A, a = j * S + i, b = n * S + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
    this.g.setAttribute("position", new BufferAttribute(this.P, 3).setUsage(DynamicDrawUsage)); this.g.setAttribute("normal", new BufferAttribute(this.N, 3).setUsage(DynamicDrawUsage)); this.g.setAttribute("aThick", new BufferAttribute(this.T, 1).setUsage(DynamicDrawUsage)); this.g.setIndex(I); this.pearls = new Balls(garden, 90, 18);
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;in vec3 position,normal;in float aThick;uniform vec3 uMid;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN;out float vZ,vT,vY;void main(){vW=uMid+position;vY=position.y;vN=normal;vT=aThick;vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      // a thin wall bends the light a little, a thick rim bends it like a ball
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${WATER}in vec3 vW,vN;in float vZ,vT,vY;out vec4 o;uniform vec3 uEye;uniform float uGold;void main(){vec3 rd=normalize(vW-uEye),n=normalize(vN);if(dot(n,rd)>0.)n=-n;float nv=max(-dot(n,rd),.03),fl;vec3 k=skinOf(rd,n,.02,2.,fl,uKey);
  vec3 bent=normalize(rd-n*(.16+.55*pow(1.-nv,2.))),thin=around(bent,1.6);bent=normalize(rd-n*(.10+.40*pow(1.-nv,2.)));thin.r=mix(thin.r,around(bent,1.6).r,.6);thin*=mix(1.,.62,pow(1.-nv,2.5));vec3 c=mix(thin,inside(rd,n,n,1.4,1.),smoothstep(.25,.85,vT));
  // light that has been caught in the wall runs up to the rim
  c+=(uSunC*.05+uKeyC*.05)*smoothstep(.2,1.,vT)*pow(1.-nv,1.5);if(uGold>0.){vec3 r=reflect(rd,n);r.y=r.y<0.?r.y*.6:r.y;vec3 m=around(normalize(r),2.6)*vec3(1.30,.86,.34)+vec3(.5,.29,.07)*(fill(n)*.42+uKeyC*(max(dot(n,uKey),0.)*.10+pow(max(dot(r,uKey),0.),26.)*.9));c=mix(c,m,uGold);}c=c*(1.-fl)+k*mix(vec3(1.15),vec3(1.5,1.05,.5),uGold);
  // its foot is the surface of the water itself
  float low=smoothstep(.085,.004,vY);if(low>0.){vec3 V=-rd,N=normalize(mix(n,vec3(0.,1.,0.),smoothstep(.045,0.,vY)));float nu=max(dot(N,V),.004),f=.02+.98*pow(1.-nu,5.);vec3 r=reflect(rd,N);r.y=abs(r.y);vec3 w=vec3(.010,.026,.022)*(fill(vec3(0.,1.,0.))*1.2+uKeyC*.1);w=mix(w,min(sharp(r,clamp(1.2+log2(1.+length(vW.xz-uEye.xz))*.7,0.,4.)),vec3(12.)),f);float d=max(dot(r,uSun),0.);w+=uSunC*f*(pow(d,900.)*60.+pow(d,60.)*.5);d=max(dot(r,uKey),0.);w+=uKeyC*f*pow(d,500.)*6.;c=mix(c,w,low);}
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.group = [this.mesh, this.pearls.mesh]; this.at(.5);
  }
  /** the crown at a moment: 0 the drop touches the water, .5 it stands, 1 it has fallen back */
  at(t: number) {
    if (Math.abs(t - this.last) < 1e-4) return; this.last = t; const { P, N, T, f } = this, up = Math.sin(Math.min(1, t * 1.02) * Math.PI), H = .62 * Math.pow(Math.max(0, up), .8), R0 = .16 + .46 * Math.sqrt(Math.min(1, t * 1.15)), wall = H * .60, jets = Math.min(1, Math.max(0, (t - .16) / .3)), flare = .20 * Math.sin(Math.min(1, t * 1.3) * Math.PI * .5);
    for (let j = 0; j < A; j++) {
      const a = this.ang[j]; let jet = 0, tall = 0, lean = 0; for (const q of f) { let d = a - q.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const w = .070 + .05 * (1 - jets), k = Math.exp(-Math.pow(Math.abs(d / w), 1.55)); if (k > jet) { jet = k; tall = q.tall; lean = q.lean * k - d * k * .62 * jets; } }
      const rim = wall * (1 + .06 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 7)), top = rim + jets * H * .62 * tall * jet, ca = (x: number) => Math.cos(x), sa = (x: number) => Math.sin(x);
      // from the water up the outside, over a round lip, and down the inside
      for (let i = 0; i < S; i++) {
        const v = i / (S - 1), out = v < .5 ? v * 2 : (1 - v) * 2, side = v < .5 ? 1 : -1, y = top * (1 - Math.pow(1 - Math.pow(out, 1.7), 1.2)), k = y / Math.max(.05, H), r = R0 + flare * Math.pow(Math.min(1.6, k), 1.7) + .10 * Math.exp(-y / .040) + .17 * Math.exp(-y / .0075), lip = Math.max(0, (out - .72) / .28), thick = .0045 + .020 * Math.exp(-y / .05) + .05 * Math.exp(-y / .0075) + (.0085 + .011 * jet * jets) * Math.sin(Math.min(1, lip * 1.02) * Math.PI * .5) * Math.sqrt(Math.max(0, 1 - Math.max(0, (out - .88) / .12) ** 2)), p = (j * S + i) * 3, turn = a + lean * lip, rr = r + thick * side; P[p] = ca(turn) * rr; P[p + 1] = y - .0015; P[p + 2] = sa(turn) * rr; T[j * S + i] = Math.min(1, lip * 1.4 * (.55 + jet) + Math.exp(-y / .03) * .5);
      }
    }
    for (let j = 0; j < A; j++) for (let i = 0; i < S; i++) { const b = ((j + 1) % A) * S + i, c = ((j + A - 1) % A) * S + i, d = j * S + Math.min(S - 1, i + 1), e = j * S + Math.max(0, i - 1), ux = P[b * 3] - P[c * 3], uy = P[b * 3 + 1] - P[c * 3 + 1], uz = P[b * 3 + 2] - P[c * 3 + 2], vx = P[d * 3] - P[e * 3], vy = P[d * 3 + 1] - P[e * 3 + 1], vz = P[d * 3 + 2] - P[e * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1, p = (j * S + i) * 3; N[p] = -x / l; N[p + 1] = -y / l; N[p + 2] = -z / l; }
    for (const n of ["position", "normal", "aThick"]) (this.g.getAttribute(n) as BufferAttribute).needsUpdate = true;
    // the pearls: one on every finger, and a few that are free already
    let n = 0; const put = (a: number, r: number, y: number, s: number) => { if (s > .001 && y > s * .3) this.pearls.set(n++, Math.cos(a) * r, y, Math.sin(a) * r, s); }; for (const q of f) { const top = wall + jets * H * .62 * q.tall, k = top / Math.max(.05, H), r = R0 + flare * Math.pow(Math.min(1.6, k), 1.7), a = q.a + q.lean; put(a, r, top + .004, .0265 * q.size * jets); const fly = Math.max(0, (t - .27) / .73); if (q.free > .30) put(a + q.lean * .6, r + .05 + fly * .34 * q.free, top + H * (.12 + .30 * q.free) * Math.min(1, fly * 3.2) - .75 * fly * fly, .0165 * q.size * Math.min(1, fly * 6)); if (q.more > .55) put(a - q.lean, r + .09 + fly * .55 * q.more, top + H * (.30 + .42 * q.more) * Math.min(1, fly * 2.6) - .85 * fly * fly, .0095 * q.size * Math.min(1, fly * 5)); }
    this.pearls.lay(n);
  }
  place(x: number, y: number, z: number) { this.u.uMid.value.set(x, y, z); this.pearls.u.uMid.value.set(x, y, z); }
}
