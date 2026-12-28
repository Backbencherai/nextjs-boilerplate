import { BufferAttribute, BufferGeometry, GLSL3, Matrix4, Mesh, RawShaderMaterial, Sphere, Vector3, type IUniform } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import type { Shapes } from "./load";

/* The cushions on the swing and behind the big balcony, soft this time: full in the middle, pulled in between their
   corners, with piping round the edge and small flowers printed by hand, the way they do it in Jaipur. */
export const isCushion = (p: { mat: string }) => p.mat.startsWith("cushion");
const N = 16, RAD = Math.PI / 180;
export class Cushions {
  readonly mesh: Mesh;
  constructor(s: Shapes, shared: Record<string, IUniform>, T: number) {
    const P = s.hard.getAttribute("aP").array as Uint16Array, Q = s.hard.getAttribute("aN").array as Int8Array, W = s.hard.getAttribute("aL").array as Uint16Array, { lo, span } = s.hard.userData as { lo: number[]; span: number[] }, old = new Map<number, number[]>();
    for (let i = 0; i < P.length / 4; i++) { const id = P[i * 4 + 3]; if (!isCushion(s.pieces[id])) continue; const l = old.get(id); if (l) l.push(i); else old.set(id, [i]); }
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], how: number[] = [], l0: number[] = [], l1: number[] = [], l2: number[] = [], I: number[] = [], M = new Matrix4(), R = new Matrix4(), v = new Vector3(), e = new Vector3();
    const room = [...old.keys()].filter((id) => s.parts[s.pieces[id].part] !== "swing").sort((a, b) => s.pieces[a].mid.x - s.pieces[b].mid.x);
    for (const [id, had] of old) {
      const p = s.pieces[id], on = s.parts[p.part] === "swing", tilt = on ? (p.mid.x < 0 ? 12 : -9) : [14, -10, -16][room.indexOf(id)] ?? 0, w = on ? .43 : .45, h = on ? .41 : .43, t = .088, paint = s.mats.indexOf(p.mat), when = on ? -9 : T * .8;
      M.makeTranslation(p.mid.x, p.mid.y + .012, p.mid.z).multiply(R.makeRotationX((on ? -24 : -20) * RAD)).multiply(new Matrix4().makeRotationZ(tilt * RAD));
      /** a point of the cloth: the edge runs in a little between two corners, and the filling pushes the middle out */
      const spot = (x: number, y: number, side: number, o: Vector3) => { const f = Math.pow(Math.max(0, (1 - x ** 4) * (1 - y ** 4)), .46), r = Math.exp(-6 * ((1 - Math.abs(x)) + (1 - Math.abs(y)))); return o.set((w / 2) * x * (1 - .075 * (1 - y * y) * x * x), (h / 2) * y * (1 - .075 * (1 - x * x) * y * y), side * (t * f * (1 - .05 * Math.sin(x * 5 + id) * Math.sin(y * 4.4 + id)) - .004 * r)); };
      const put = (q: Vector3, n: Vector3, x: number, y: number, kind: number) => {
        q.applyMatrix4(M); n.transformDirection(M); pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(x, y); how.push(kind, paint, p.part, when);
        // the light lies on the three corners of the old cushion that are nearest and look the same way
        const best = had.map((i) => { const d = Math.hypot(lo[0] + (P[i * 4] / 65535) * span[0] - q.x, lo[1] + (P[i * 4 + 1] / 65535) * span[1] - q.y, lo[2] + (P[i * 4 + 2] / 65535) * span[2] - q.z), k = (Q[i * 4] * n.x + Q[i * 4 + 1] * n.y + Q[i * 4 + 2] * n.z) / 127; return [d + .09 * (1 - k), i]; }).sort((a, b) => a[0] - b[0]);
        [l0, l1, l2].forEach((l, k) => { const i = (best[k] ?? best[0])[1]; l.push(W[i * 2], W[i * 2 + 1]); });
      };
      for (const side of [1, -1]) {
        const first = pos.length / 3, ease = (i: number) => Math.sin(((i / N) * 2 - 1) * Math.PI / 2);
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = ease(i), y = ease(j), q = spot(x, y, side, new Vector3()), a = spot(Math.min(1, x + .02), y, side, new Vector3()).sub(spot(Math.max(-1, x - .02), y, side, e)), b = spot(x, Math.min(1, y + .02), side, new Vector3()).sub(spot(x, Math.max(-1, y - .02), side, e)); put(q, v.crossVectors(a, b).multiplyScalar(side).normalize().clone(), x * w * .5, y * h * .5, 0); if (i < N && j < N) { const o = first + j * (N + 1) + i; if (side > 0) I.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); else I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } }
      }
      // the piping, a thin roll of cloth sewn into the edge
      const ring: [number, number][] = [], m = 14; for (let i = 0; i < m; i++) ring.push([-1 + (2 * i) / m, -1]); for (let i = 0; i < m; i++) ring.push([1, -1 + (2 * i) / m]); for (let i = 0; i < m; i++) ring.push([1 - (2 * i) / m, 1]); for (let i = 0; i < m; i++) ring.push([-1, 1 - (2 * i) / m]); const c = ring.length, first = pos.length / 3;
      ring.push(ring[0]); ring.forEach(([x, y], i) => { const q = spot(x, y, 1, new Vector3()).setZ(0), a = spot(...ring[(i + 1) % c], 1, new Vector3()).setZ(0).sub(spot(...ring[(i + c - 1) % c], 1, e).setZ(0)).normalize(), out = new Vector3(a.y, -a.x, 0); for (let k = 0; k <= 6; k++) { const b = (k / 6) * Math.PI * 2, n = out.clone().multiplyScalar(Math.cos(b)).add(new Vector3(0, 0, Math.sin(b))); put(q.clone().addScaledVector(n, .0066), n, i * .03, b, 1); if (i < c && k < 6) { const o = first + i * 7 + k; I.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); } } });
    }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute("aH", new BufferAttribute(new Float32Array(how), 4)); [l0, l1, l2].forEach((l, i) => g.setAttribute(`aL${i}`, new BufferAttribute(new Uint16Array(l), 2, true))); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 20);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...U, ...shared }, vertexShader: `${HEAD}
in vec3 position,normal;in vec2 uv,aL0,aL1,aL2;in vec4 aH;uniform mat4 projectionMatrix,viewMatrix,uPart[6];uniform vec3 uShift,cameraPosition;uniform vec4 uPaint[48];uniform float uBuild;uniform sampler2D uL1,uL2;out vec3 vN,vV;out vec2 vT;out vec4 vL;out float vK;flat out vec3 vC;flat out float vH;
void main(){mat4 m=uPart[int(aH.z+.5)];vec4 w=m*vec4(position,1.);w.xyz+=uShift;vN=mat3(m)*normal;vV=cameraPosition-w.xyz;vT=uv;vC=uPaint[int(aH.y+.5)].rgb;vH=aH.x;vL=(textureLod(uL1,aL0,0.)+textureLod(uL1,aL1,0.)+textureLod(uL1,aL2,0.))/3.;vK=(textureLod(uL2,aL0,0.).r+textureLod(uL2,aL1,0.).r+textureLod(uL2,aL2,0.).r)/3.;gl_Position=uBuild<aH.w?vec4(2.,2.,2.,1.):projectionMatrix*(viewMatrix*w);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV;in vec2 vT;in vec4 vL;in float vK;flat in vec3 vC;flat in float vH;out vec4 o;uniform sampler2D uGrain;uniform vec4 uTops;uniform float uTopLamp,uFoggy;uniform vec3 uLow;
/** a small flower with six petals and two leaves; e: how soft its edges are */
float buti(vec2 p,float e){float a=atan(p.y,p.x),r=length(p);float f=smoothstep(e,-e,r-.0150*(.60+.40*abs(cos(a*3.))))*smoothstep(-e,e,r-.0036);f=max(f,smoothstep(e,-e,r-.0020));vec2 q=p-vec2(0.,-.0215);f=max(f,smoothstep(e,-e,max(abs(q.x)-.0009,abs(q.y)-.0075)));q=vec2(abs(q.x)-.0062,q.y+.0010);return max(f,smoothstep(e,-e,length(vec2(q.x*.7+q.y*.7,(q.y*.7-q.x*.7)*2.2))-.0064));}
void main(){vec3 N=normalize(vN),V=normalize(vV);if(!gl_FrontFacing)N=-N;vec4 L=vL*vL*uTops;float K=vK*vK*uTopLamp;vec3 base=vC;float px=length(fwidth(vT));
  if(vH<.5){vec2 g=vec2(.074,.066);float row=floor(vT.y/g.y+.5),odd=mod(row,2.),mid=(floor(vT.x/g.x+.5+.5*odd)-.5*odd)*g.x;vec2 q=vec2(vT.x-mid,vT.y-row*g.y-.007);float f=buti(q,max(.0007,px*.55))*step(abs(mid),.16)*step(abs(row),2.5);f*=smoothstep(.013,.005,px);
    // a line of its own runs round it, a finger away from the edge
    vec2 b=abs(vT)-vec2(.186,.177);float d=max(b.x,b.y);f=max(f,smoothstep(max(.0007,px*.55),-max(.0007,px*.55),abs(d)-.0016));base=mix(base,vec3(.93,.84,.70),f*.88);
    // cloth: threads close up, and folds that run from the corners into the middle
    vec4 n=texture(uGrain,vT*2.3),w=texture(uGrain,vT*7.1+.3);vec3 T=normalize(cross(vec3(0.,1.,0.),N)+1e-4),B=cross(N,T);N=normalize(N+T*(n.r-.5)*.34+B*(n.g-.5)*.34+T*(w.r-.5)*.10);base*=.90+.20*n.b;base*=mix(1.,.93+.14*(.5+.5*sin(vT.x*2600.))*(.5+.5*sin(vT.y*2600.)),smoothstep(.0011,.0004,px));}
  else base=mix(vec3(.93,.84,.70),vec3(.80,.66,.46),.5+.5*sin(vT.x*420.+vT.y*2.));
  vec3 lit=L.x*(1.+.25*N.y)*(uSkyC+uFlash)+(L.y*uDayC+L.z*uSetC+L.w*uRiseC)*clamp(.55+.65*dot(N,uSunDir),.1,1.4)+K*uLampC;float fr=pow(1.-sat(dot(N,V)),3.);vec3 c=base*lit+env(reflect(-V,N))*fr*sat(L.x*1.3)*.10+base*uSunC*pow(sat(dot(-V,uSunDir)),3.)*sat(L.x)*.10;
  c=film(c);o=vec4(mix(c,uLow,uFoggy*smoothstep(0.,1.,sat(length(vV)/60.))),1.);}` })); this.mesh.frustumCulled = false;
  }
}
