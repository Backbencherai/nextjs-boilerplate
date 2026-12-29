import { BufferAttribute, BufferGeometry, GLSL3, Matrix4, Mesh, Quaternion, RawShaderMaterial, Vector3, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { sizeOf } from "../engine/tex";
import { random } from "../lib/random";
import { PRINT } from "./mosaic";
import { SEEN } from "./pieces";

/* A round glass that breaks. The cracks run out from the place where it was hit, and around the middle: the largest piece
   stays whole. Every piece is a real one, with a thickness and with edges. The radius of the glass is .80, like in hand.ts. */
const R = .80, THICK = .013; export const HIT = [.60, -.44] as const;
type P = { x: number; y: number; /** the edge that starts here is a crack, not the rim */ crack: boolean };
export type Shard = { /** its middle in the whole glass */ x: number; y: number; r: number; line: P[]; area: number; luck: [number, number, number, number] };
/** cells around some points; the first point is so strong that its cell becomes a large one */
function cells(): Shard[] {
  const rnd = random(29), s: [number, number, number][] = [[0, 0, .262]], T = Math.PI * 2;
  // around the place where it was hit: rings that get wider
  for (let j = 0, d = .055; j < 8; j++, d *= 1.52) { const n = 7 + Math.round(j * 1.5); for (let k = 0; k < n; k++) { const f = ((k + (rnd() - .5) * .55 + (j % 2) * .5) / n) * T, q = d * (.86 + rnd() * .28), x = HIT[0] + Math.cos(f) * q, y = HIT[1] + Math.sin(f) * q, m = Math.hypot(x, y); if (m < .645 || m > R * 1.06 || s.some((o, i) => i && Math.hypot(o[0] - x, o[1] - y) < .055)) continue; s.push([x, y, 0]); } }
  for (let i = 0; i < 26; i++) { const f = (i / 26) * T + (rnd() - .5) * .10, q = i % 2 ? .665 + rnd() * .02 : .775 + rnd() * .03, x = Math.cos(f) * q, y = Math.sin(f) * q; if (s.some((o, k) => k && Math.hypot(o[0] - x, o[1] - y) < .115)) continue; s.push([x, y, 0]); }
  return s.map(([x, y, w], i) => {
    let l: P[] = Array.from({ length: 84 }, (_, k) => ({ x: Math.cos((k / 84) * T) * R, y: Math.sin((k / 84) * T) * R, crack: false }));
    s.forEach(([u, v, o], j) => { if (i === j || !l.length) return; const a = 2 * (u - x), b = 2 * (v - y), c = u * u + v * v - x * x - y * y - o + w, d = (p: P) => a * p.x + b * p.y - c, out: P[] = []; for (let k = 0; k < l.length; k++) { const p = l[k], q = l[(k + 1) % l.length], e = d(p), f = d(q), cut = (): [number, number] => { const t = e / (e - f); return [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t]; }; if (e <= 0) { out.push(p); if (f > 0) { const [X, Y] = cut(); out.push({ x: X, y: Y, crack: true }); } } else if (f <= 0) { const [X, Y] = cut(); out.push({ x: X, y: Y, crack: p.crack }); } } l = out; });
    // no splinters of splinters: corners that nearly touch become one
    l = l.filter((p, k) => { const q = l[(k + 1) % l.length]; return Math.hypot(p.x - q.x, p.y - q.y) > .004; }); let A = 0, cx = 0, cy = 0; l.forEach((p, k) => { const q = l[(k + 1) % l.length], c = p.x * q.y - q.x * p.y; A += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c; }); cx /= 3 * A || 1; cy /= 3 * A || 1; const r = l.reduce((m, p) => Math.max(m, Math.hypot(p.x - cx, p.y - cy)), 0); return { x: cx, y: cy, r, line: l, area: A / 2, luck: [rnd(), rnd(), rnd(), rnd()] as Shard["luck"] };
  }).filter((c) => c.line.length > 2 && c.area > .0006);
}
export class Shards {
  readonly mesh: Mesh; readonly list = cells(); readonly n = this.list.length; /** the small pieces, the largest and roundest ones first */ readonly order: readonly number[] = this.list.map((_, i) => i).slice(1).sort((a, b) => this.list[b].area / this.list[b].r - this.list[a].area / this.list[a].r);
  readonly u = { /** where every piece is, how large; how it is turned, and how much of its own picture it shows */ uM: { value: this.list.map(() => new Vector4(0, 0, 0, 1)) }, uQ: { value: this.list.map(() => new Vector4(0, 0, 0, 0)) }, /** cracks have come this far, gold this far (from the place where it was hit), how bright a picture is, how large the flame */ uGo: { value: new Vector4(-1, -1, .92, .05) }, uOwn: { value: null as Texture | null }, uWhole: { value: null as Texture | null }, uPart: { value: new Vector4(.5, .5, .5, 1) } };
  constructor(light: Record<string, IUniform>, grain: Texture, readonly across: number, readonly down: number, many: number) {
    const p: number[] = [], n: number[] = [], e: number[] = [], w: number[] = [], c: number[] = [];
    this.list.forEach((s, i) => { const l = s.line, m = l.length, pic = i ? this.order.indexOf(i) % many : 0, push = (x: number, y: number, z: number, N: number[], E: number[], kind: number) => { p.push(x - s.x, y - s.y, z); n.push(...N); e.push(...E); w.push(i, pic, s.r, kind); c.push(s.x, s.y); };
      for (let k = 0; k < m; k++) { const a = l[k], b = l[(k + 1) % m], dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy), nx = dy / q, ny = -dx / q, far = (a.x - s.x) * nx + (a.y - s.y) * ny, crack = a.crack ? 1 : 0;
        for (const [z, kind, N] of [[THICK, 0, [0, 0, 1]], [-THICK, 1, [0, 0, -1]]] as const) { const E = (d: number, t: number) => [d, t, crack * nx, crack * ny]; push(s.x, s.y, z, [...N], E(far, .5), kind); push(a.x, a.y, z, [...N], E(0, 0), kind); push(b.x, b.y, z, [...N], E(0, 1), kind); }
        const N = [nx, ny, 0], E = [0, .5, nx, ny]; for (const [t, z] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) push(t ? b.x : a.x, t ? b.y : a.y, z * THICK, N, E, 2); } });
    // what is left when the glass is gone: dark velvet
    const T = Math.PI * 2; for (let k = 0; k < 48; k++) { for (const f of [-1, k, k + 1]) { const a = (f / 48) * T; p.push(f < 0 ? 0 : Math.cos(a) * R, f < 0 ? 0 : Math.sin(a) * R, 0); n.push(0, 0, 1); e.push(1, .5, 0, 0); w.push(0, 0, 1, 3); c.push(0, 0); } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3)); g.setAttribute("aE", new BufferAttribute(new Float32Array(e), 4)); g.setAttribute("aW", new BufferAttribute(new Float32Array(w), 4)); g.setAttribute("aC", new BufferAttribute(new Float32Array(c), 2));
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...light, ...this.u, uGrain: { value: grain }, uBed: { value: this.bed } } as never,
      vertexShader: `${HEAD}in vec3 position,normal;in vec4 aE,aW;in vec2 aC;uniform mat4 projectionMatrix,viewMatrix,uBed;uniform vec4 uM[${this.n}],uQ[${this.n}];out vec3 vP,vN,vX,vY;out vec2 vL,vH;out vec3 vE;flat out vec2 vEn;flat out vec4 vW;flat out float vO;out float vZ;vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int i=int(aW.x+.5);vec4 m=uM[i],q=vec4(uQ[i].xyz,sqrt(max(0.,1.-dot(uQ[i].xyz,uQ[i].xyz))));vL=position.xy/aW.z;vH=position.xy+aC;vE=vec3(aE.xy,aW.w);vEn=aE.zw;vW=aW;vO=uQ[i].w;if(aW.w>2.5){vec4 w=uBed*vec4(position.xy,-.045,1.);vP=w.xyz;vN=normalize(mat3(uBed)*normal);vX=vN;vY=vN;}else{vP=m.xyz+turn(q,position)*m.w;vN=turn(q,normal);vX=turn(q,vec3(1.,0.,0.));vY=turn(q,vec3(0.,1.,0.));}vec4 v=viewMatrix*vec4(vP,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `${HEAD}${CANDLE}${FOCUS}${SEEN}${PRINT}in vec3 vP,vN,vX,vY;in vec2 vL,vH;in vec3 vE;flat in vec2 vEn;flat in vec4 vW;flat in float vO;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uOwn,uWhole,uGrain;uniform vec4 uGo,uPart;
void main(){vec3 v=normalize(vP-cameraPosition),N=normalize(vN);bool behind=dot(N,v)>0.;int kind=int(vW.w+.5);vec3 c;
  if(kind==3&&uGo.x>=0.){vec4 g=texture(uGrain,vH*4.);c=lit(vP,N,.3)*vec3(.060,.012,.018)*(.6+.8*g.r);}
  else if(kind==2){if(behind)N=-N;float f=pow(1.-abs(dot(N,v)),3.);vec4 g=texture(uGrain,vH*9.+vP.zz*30.);vec3 r=reflect(v,normalize(N+(g.rgb-.5)*.7));float s=0.;for(int i=0;i<4;i++){vec3 l=uFire[i].xyz-vP;float d=dot(l,l);s+=uFire[i].w*(pow(max(0.,dot(normalize(l),r)),9.)*2.6+.28)/(d+.10);}c=mix(vec3(.10,.34,.27),vec3(.62,.95,.84),f)*WARM*s*vec3(.72,1.15,1.6)*1.1;}
  else{ if(kind==1&&behind||kind==0&&behind){N=-N;}
    vec2 q=vH-vec2(${HIT[0]},${HIT[1]});float hit=length(q),e=kind==3?1.:vE.x;bool crack=dot(vEn,vEn)>.2;
    if(kind==1){vec4 g=texture(uGrain,vH*2.1);c=lit(vP,N,.2)*mix(vec3(.13,.060,.035),vec3(.20,.17,.14),smoothstep(.55,.8,g.r))*(.7+.6*g.b);c+=metal(vP,v,N,vec3(.16),.42,.5)*.4;}
    else{
      // the picture: at first all of them share one, later each of them has its own
      float rr=length(vH),in_=smoothstep(.625,.50,rr);vec3 w=print(texture(uWhole,uPart.xy+vH*vec2(1.,uPart.w)*uPart.z/.60).rgb)*in_;
      vec3 r=reflect(v,N);float s=0.;vec3 f=vec3(0.);for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-vP;float t=max(0.,dot(l,r));vec3 d=r*t-l;float h=uGo.w;s+=uFire[i].w*exp(-dot(d,d)/(h*h)*.9)*1.3;vec2 k=vec2(dot(d,normalize(cross(r,vec3(0.,1.,0.)))),d.y)/h;if(i==0)f+=little(k)*22.;}
      w+=around(vP,normalize(r+vec3(vH*.05,0.)))*vec3(.86,.88,.82)*.62*(1.-in_);float k=smoothstep(0.,1.,vO);
      if(k>0.){vec2 a=vec2(mod(vW.y,${across.toFixed(1)}),floor(vW.y/${across.toFixed(1)}));vec2 u=clamp(vL*vec2(1.,-1.)*.47+.5,.01,.99);vec3 m=print(texture(uOwn,(a+u)/vec2(${across.toFixed(1)},${down.toFixed(1)})).rgb);w=mix(w,m,k);}
      c=w*uGo.z+(f*(1.-.85*max(k,in_))+WARM*s*(.35+.65*(1.-in_)));c*=.72+.28*smoothstep(0.,.10,e);}
    // where it is cracked, light gets caught in the glass
    float px=fwidth(e),open=smoothstep(uGo.x,uGo.x-.12,hit);if(crack||vO>.01){float t=smoothstep(.0030+px*1.1,.0006,e)*open;vec3 l=normalize(uFire[0].xyz-vP);float g=pow(abs(dot(normalize(vX*vEn.x+vY*vEn.y+N*.5),l)),6.);c=mix(c,(vec3(.05,.08,.07)+WARM*(.12+6.*g))*burning()*vec3(.8,1.05,1.2)*2.6,t*.85);}
    // and where it was put together again, there is gold
    if(crack&&uGo.y>0.){vec4 g=texture(uGrain,vH*3.);float w=(.0125+.011*(g.r-.4))*(1.+1.1*pow(abs(2.*vE.y-1.),7.)),a=e/w,come=uGo.y-hit-.06*g.g,k=smoothstep(1.,1.-px/w*1.6,a)*smoothstep(0.,.03,come);if(k>0.){vec3 n=normalize(N*(sqrt(max(0.,1.-a*a))+.22)-(vX*vEn.x+vY*vEn.y)*a*.95+(vX*(g.b-.5)+vY*(g.a-.5))*.30);vec3 au=metal(vP,v,n,vec3(1.,.66,.25),.24,1.)*2.3+vec3(1.,.50,.10)*.05;au+=vec3(1.,.34,.05)*5.*exp(-max(0.,come)*14.);c=mix(c,au,k);}else c*=1.-.45*smoothstep(2.2,1.,a)*smoothstep(0.,.03,come);}
  }
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  readonly bed = new Matrix4();
  whole(t: Texture, [x, y, r]: [number, number, number]) { const { width, height } = sizeOf(t); this.u.uWhole.value = t; this.u.uPart.value.set(x, 1 - y, r, width / height); }
  put(i: number, p: Vector3, size: number, q: Quaternion, own: number) { this.u.uM.value[i].set(p.x, p.y, p.z, size); const s = q.w < 0 ? -1 : 1; this.u.uQ.value[i].set(q.x * s, q.y * s, q.z * s, own); }
}
