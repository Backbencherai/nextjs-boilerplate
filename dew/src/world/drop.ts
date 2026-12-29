import { BufferAttribute, BufferGeometry, DataTexture, FloatType, GLSL3, Matrix3, Mesh, NearestFilter, RawShaderMaterial, RGBAFormat, Texture, Vector3, Vector4 } from "three";
import { sizeOf } from "../engine/tex";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import { mix, smooth } from "../story/track";
import type { Garden } from "./garden";
import { WATER } from "./water";

/** where water is: below zero inside. r: away from the axis, y: along it */
export type Shape = (r: number, y: number) => number;
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const ball = (at: number, size = 1, tall = 1): Shape => (r, y) => { const v = (y - at) / tall; return (Math.sqrt(r * r + v * v) - size) * Math.min(1, tall); };
/** a thread of water from a (thick) to b (thin) */
export const thread = (a: number, b: number, ra: number, rb: number): Shape => (r, y) => { const t = Math.min(1, Math.max(0, (y - a) / (b - a))), dy = y - (a + (b - a) * t); return Math.sqrt(r * r + dy * dy) - (ra + (rb - ra) * t); };
/** a drop that hangs. neck: 1 it is held, 0 it lets go; long: how far up the thread reaches */
export const hanging = (neck: number, long = 1.62, tall = 1): Shape => { const b = ball(0, 1, tall), t = thread(.55, long, .42 * neck + .012, .035 * neck + .006); return (r, y) => smin(b(r, y), t(r, y), .55); };

/** a round piece of a photo: the middle (parts of its width and height), and how large (part of its width) */
export type Piece = [number, number, number];

const N = 72, M = 72;
/* A drop of water, large enough to look into. It is turned on a lathe: its outline is worked out from its shape for every picture,
   and what is seen in it is bent the way water bends light. In its middle there can be a photo. */
export class Drop {
  readonly mesh: Mesh; private out = new Float32Array(N * 4); private t: DataTexture;
  readonly u = { uAt: { value: new Vector3() }, uSize: { value: .1 }, uTurn: { value: new Matrix3() }, uLine: { value: null as Texture | null }, /** the round part: where on the axis, how large. a second one, and how much they are still two */ uBall: { value: new Vector4(0, 1, 0, 0) }, /** trembling: how much, and when */ uShake: { value: new Vector4() },
    uPhoto: { value: null as Texture | null }, uPhoto2: { value: null as Texture | null }, uCrop: { value: new Vector4(.5, .5, .4, .3) }, uCrop2: { value: new Vector4(.5, .5, .4, .3) }, /** how much of the photo there is, its light, from one to the other */ uPic: { value: new Vector4(0, 1, 0, 1) }, uTint: { value: new Vector4(1, 1, 1, 0) }, /** where its spark comes from: near the rim, so that it stays off the faces */ uSpark: { value: new Vector3(-.70, .60, -.30).normalize() }, /** how much the picture bulges */ uBulge: { value: .20 }, /** how low it may sag (it lies on something), and how milky it is */ uLies: { value: new Vector4(-9, 0, 0, 0) } };
  constructor(garden: Garden, o: { tiny?: boolean } = {}) {
    const P = new Float32Array(N * (M + 1) * 3), I: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) P.set([i, Math.cos((j / M) * Math.PI * 2), Math.sin((j / M) * Math.PI * 2)], (i * (M + 1) + j) * 3); for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; I.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setIndex(I); this.t = new DataTexture(this.out, N, 1, RGBAFormat, FloatType); this.t.minFilter = this.t.magFilter = NearestFilter; this.u.uLine.value = this.t; void o;
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;precision highp sampler2D;in vec3 position;uniform sampler2D uLine;uniform vec3 uAt;uniform float uSize;uniform mat3 uTurn;uniform vec4 uShake,uLies;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN;out float vZ;
void main(){vec4 l=texelFetch(uLine,ivec2(int(position.x),0),0);vec3 p=vec3(l.x*position.y,l.y,l.x*position.z),n=vec3(l.z*position.y,l.w,l.z*position.z);
  // it trembles all the way round, not only along its axis
  float a=uShake.x*sin(uShake.y);vec3 k=vec3(p.x*(1.+a),p.y*(1.-a*.35),p.z*(1.-a*.65));n=normalize(vec3(n.x/(1.+a),n.y/(1.-a*.35),n.z/(1.-a*.65)));p=k;
  vec3 w=uTurn*p*uSize,m=normalize(uTurn*n);
  // lying on something it gets a flat foot
  float low=uLies.x*uSize,d=low-w.y,s=uSize*.34,h=max(s-abs(d),0.)/s,f=max(d,0.)+h*h*s*.25,g=d>s?1.:d<-s?0.:.5+.5*d/s;w.y+=f;m=normalize(mix(m,vec3(0.,-1.,0.),g*.75));w.xz*=1.+.10*g*uLies.y;
  vW=uAt+w;vN=m;vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${WATER}in vec3 vW,vN;in float vZ;out vec4 o;uniform vec3 uEye,uAt;uniform mat3 uTurn;uniform float uSize;uniform vec4 uBall,uPic,uCrop,uCrop2,uTint,uLies;uniform sampler2D uPhoto,uPhoto2;uniform vec3 uSpark;uniform float uBulge;
vec3 photo(sampler2D t,vec4 k,vec2 s){vec3 c=texture(t,vec2(k.x+s.x*k.z,1.-(k.y-s.y*k.w))).rgb;return c*c*(.6+.4*c)*1.05;}
void main(){vec3 rd=normalize(vW-uEye),n=normalize(vN);float side=dot(n,rd);if(side>-.02)n=normalize(n-rd*(side+.02));
  // which of the round parts is it?
  vec3 up=uTurn*vec3(0.,1.,0.),c0=uAt+up*uBall.x*uSize,c1=uAt+up*uBall.z*uSize;float r0=uBall.y*uSize,r1=max(uBall.w,1e-3)*uSize,two=step(.01,uBall.w)*step(length(vW-c1)/r1,length(vW-c0)/r0);vec3 C=mix(c0,c1,two);float R=mix(r0,r1,two);vec3 q=(vW-C)/R;if(uBall.w>.01)q/=max(1.,length(q));float px=length(fwidth(vW))*.7/R,lod=clamp(log2(px*90.),0.,5.),F;
  vec3 skin_=skinOf(rd,n,px,max(lod,1.5),F,uSpark),c;
  vec3 V=normalize(uEye-(uBall.w>.01?mix(c0,c1,.5):C)),X=normalize(cross(vec3(0.,1.,0.),V)),Y=cross(V,X);vec2 s=vec2(dot(q,X),dot(q,Y));float l=length(s);c=inside(rd,n,q,lod+2.6*smoothstep(.70,.97,l),1.);
  // the bright sky in the corner, bent along the rim. It never reaches the faces
  float turn=abs(atan(s.y,s.x)-2.42);skin_+=(uKeyC*.17+fill(vec3(0.,1.,.2))*.25)*smoothstep(.80,.855,l)*smoothstep(.955,.905,l)*smoothstep(.46,.20,turn)*(uBall.w>.01?smoothstep(.05,.45,abs(length(vW-c0)/r0-length(vW-c1)/r1)):1.);
  if(uPic.x>0.){float k=1.06+uBulge*l*l;vec2 s2=s*k;vec3 p=photo(uPhoto,uCrop,s2);
    if(uBall.w>.01){// two drops, a face in each: while they melt together their pictures become one
      vec3 a=(vW-c0)/r0,b=(vW-c1)/r1;vec2 sa=vec2(dot(a,X),dot(a,Y)),sb=vec2(dot(b,X),dot(b,Y));float la=length(sa),lb=length(sb);vec3 pa=photo(uPhoto,uCrop,sa*(1.06+uBulge*min(la*la,1.4))),pb=photo(uPhoto2,uCrop2,sb*(1.06+uBulge*min(lb*lb,1.4)));p=mix(pa,pb,smoothstep(-.3,.3,la-lb));
      // where the rim is, whatever shape they have just now
      float f=dot(normalize(vN),rd);l=sqrt(max(0.,1.-f*f));
    }else if(uPic.z>0.)p=mix(p,photo(uPhoto2,uCrop2,s2),uPic.z);
    // the picture is in the middle; round it the garden runs along the rim
    float m=uPic.x*(uBall.w>.01?smoothstep(.985,.81,l):smoothstep(.95,.74,l));c=mix(c,p*uPic.y*uTint.rgb+c*uTint.a,m);}
  c=c*(1.-F)+skin_;o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.shape(ball(0));
  }
  /** the outline of this shape, seen from the middle of the axis */
  shape(f: Shape, reach = 2.6, from = 0) {
    const { out } = this, e = 1e-3; for (let i = 0; i < N; i++) {
      const a = Math.PI * Math.pow(i / (N - 1), 1.7), s = Math.sin(a), c = Math.cos(a); let lo = 0, hi = reach; for (let k = .06; k < reach; k += .06) if (f(s * k, from + c * k) > 0) { hi = k; lo = k - .06; break; } for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (f(s * m, from + c * m) > 0) hi = m; else lo = m; }
      const r = Math.max(0, s * lo), y = from + c * lo; let nr = f(r + e, y) - f(Math.max(0, r - e), y), ny = f(r, y + e) - f(r, y - e); if (i === 0) { nr = 0; ny = 1; } else if (i === N - 1) { nr = 0; ny = -1; } const l = Math.hypot(nr, ny) || 1; out[i * 4] = i === 0 || i === N - 1 ? 0 : r; out[i * 4 + 1] = y; out[i * 4 + 2] = nr / l; out[i * 4 + 3] = ny / l;
    } this.t.needsUpdate = true;
  }
  /** round crop of a photo: middle (parts of its width and height) and radius (parts of its width) */
  pic(t: Texture, c: Piece, second = false) { const i = sizeOf(t); (second ? this.u.uPhoto2 : this.u.uPhoto).value = t; (second ? this.u.uCrop2 : this.u.uCrop).value.set(c[0], c[1], c[2], (c[2] * i.width) / i.height); }
}

/** Two drops become one. k: 0 they touch, 1 it is done (water swings a little beyond it). Each of them begins with its own face, and what is
   left in the end is one picture. Gives back how far the middle of each is from the middle of both */
export function join(d: Drop, k: number, cut: { a: Piece; b: Piece; both: Piece }): number {
  const q = Math.min(1, k), half = (1 - q) * .98, s = 1 + .26 * q, one = ball(-half, s), two = ball(half, s), soft = (.25 + q * 1.1) * (1 - smooth(.72, 1, k)) + .02, w = smooth(0, .55, q), img = d.u.uPhoto.value!, c = cut.both;
  d.shape((r, y) => smin(one(r, y), two(r, y), soft), 3.2); d.u.uBall.value.set(half, s, -half, s); d.u.uBulge.value = .20 * (1 - w);
  // what one of them shows at its edge has to go on in the other
  [cut.b, cut.a].forEach((f, j) => { const r = mix(f[2], c[2], q); d.pic(img, [mix(f[0], c[0] + (j ? -1 : 1) * (half / s) * 1.06 * r, w), mix(f[1], c[1], w), r], j > 0); });
  return half;
}
