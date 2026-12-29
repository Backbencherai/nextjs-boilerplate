import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, Matrix4, NoColorSpace, Object3D, RawShaderMaterial, Vector3, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { sizeOf } from "../engine/tex";
import { PRINT } from "./mosaic";
import { SEEN } from "./pieces";

/* An old hand mirror of silver: chased on the back, with a name in the middle, and glass in front. The radius of its frame is 1. */
const GLASS = .80;
const VERT = /* glsl */ `${HEAD}in vec3 position,normal,tangent;in vec3 uv;uniform mat4 projectionMatrix,viewMatrix,uAll;out vec3 vP,vN,vX,vL;out vec3 vUv;out float vZ;void main(){vec4 w=uAll*vec4(position,1.);vP=w.xyz;vL=position;mat3 m=mat3(uAll);vN=m*normal;vX=m*tangent;vUv=uv;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const HEADS = /* glsl */ `${HEAD}${CANDLE}${FOCUS}${SEEN}in vec3 vP,vN,vX,vL;in vec3 vUv;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform vec4 uAge;uniform vec3 uGlow; // light that comes from no flame: a bright wall, the moon
// silver: polished where hands have been, black in the hollows. high: how far it stands out
vec3 silver(vec3 v,vec3 n,float high,float rough){vec3 f0=mix(vec3(.90,.905,.90),vec3(.66,.62,.56),uAge.x*.35);float worn=smoothstep(.14,.58,high),shade=mix(.10,1.,worn);
  vec3 r=reflect(v,n);float up=.5+.5*r.y;vec3 room=uEnvAt.w>.001?textureLod(uEnv,mix(r,vP+r*2.-uEnvAt.xyz,.35),3.2+rough*4.).rgb*burning()/uEnvAt.w:vec3(0.);room=mix(room,vec3(dot(room,vec3(.3,.55,.15))),.45);
  // silver throws back more of the blue than gold does; next to so much gold it looks cool
  return (metal(vP,v,n,f0,rough+.10*(1.-worn),.55)*vec3(.74,.86,1.10)+room*f0*2.4)*shade+f0*(vec3(.012,.013,.016)*uAge.y*(.3+up)+uGlow*(.10+1.25*pow(sat(r.y*.55+.5),2.6)+.9*pow(sat(r.y*.9-r.x*.3+.05),9.)))*shade;}
`;
/** kinds of surface: 0 the chased back, 1 the frame in front, 2 turned metal (rim, handle) */
const METAL = /* glsl */ `${HEADS}uniform sampler2D uBack,uRelief,uGrain,uWord;uniform vec4 uName; // how wide and high the word is, how deep, 1/size
float word(vec2 p){vec2 q=p/uName.xy+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;return textureLod(uWord,q,0.).r;}
void main(){vec3 v=normalize(vP-cameraPosition),N=normalize(vN);if(dot(N,v)>0.)N=-N;vec3 X=normalize(vX-N*dot(vX,N)),Y=cross(N,X);float high=.8,rough=.26;vec3 n=N;vec4 g=texture(uGrain,vUv.xy*1.7);float ink=0.;
  if(vUv.z<.5){vec4 t=texture(uBack,vUv.xy);vec2 b=(t.xy-.5)*2.;high=t.b;vec2 p=vec2(-vL.x,vL.y);float e=uName.w*1.6,w=word(p);if(uName.z>0.){vec2 dw=vec2(word(p+vec2(e,0.))-word(p-vec2(e,0.)),word(p+vec2(0.,e))-word(p-vec2(0.,e)));b+=dw*uName.z*smoothstep(.75,.45,w);high=mix(high+.12*smoothstep(.05,.30,w),.0,smoothstep(.34,.56,w));ink=smoothstep(.40,.60,w);}n=normalize(N*(1.02-dot(b,b)*.4)+X*b.x+Y*b.y+(X*(g.r-.5)+Y*(g.g-.5))*.10);}
  else if(vUv.z<1.5){vec4 t=texture(uBack,vUv.xy);vec2 b=(t.xy-.5)*2.;high=t.b;n=normalize(N*(1.02-dot(b,b)*.4)+X*b.x+Y*b.y);}
  else{ // turned on a lathe: grooves around the handle, a rope around the rim
    float k=vUv.z-2.;if(k<.5){float a=vUv.x*3.14159*2.*118.+vUv.y*7.;n=normalize(N+X*cos(a)*.42);high=.55+.45*sin(a);}else{float f=smoothstep(.0,.06,k-1.)*smoothstep(1.,.94,k-1.);vec4 t=texture(uRelief,vec2(vUv.x*2.,vUv.y*1.15));vec2 b=(t.xy-.5)*2.*f;high=mix(.86,t.b*1.05,f);n=normalize(N+X*b.x*.9+Y*b.y*.9+(X*(g.r-.5)+Y*(g.g-.5))*.14);rough=.24;}}
  vec3 c=silver(v,n,high,rough);c=mix(c,metal(vP,v,normalize(N+(n-N)*.4),vec3(1.,.66,.26),.34,.9)*1.7+vec3(1.,.55,.18)*uAge.y*.05,ink);o=vec4(c,blur(vZ));}`;
/** the glass. What is in it: the room, the flame, letters of light, and in the end a photo */
const MIRROR = /* glsl */ `${HEADS}${PRINT}uniform sampler2D uPhoto,uWrit,uGrain;uniform vec4 uPic; // the middle of the photo (parts of it), how much of its width, its light
uniform vec4 uMore; // height by width of the photo, how much the letters shine, how wide they are, their height by width
void main(){vec3 v=normalize(vP-cameraPosition),N=normalize(vN),X=normalize(vX),Y=cross(N,X);if(dot(N,v)>0.){N=-N;}vec4 g=texture(uGrain,vL.xy*.35);vec3 n=normalize(N+X*((g.r-.5)*.012-vL.x*.035)+Y*((g.g-.5)*.012-vL.y*.035)),r=reflect(v,n);
  vec3 c=around(vP,r)*vec3(.86,.87,.80)*.8;for(int i=0;i<4;i++){if(uFire[i].w<.002)continue;vec3 l=uFire[i].xyz-vP;float t=dot(l,r);if(t<0.)continue;vec3 q=vP+r*t-uFire[i].xyz;float h=max(.02,uAge.z);vec2 f=vec2(dot(q,normalize(cross(r,vec3(0.,1.,0.)))),q.y)/h;c+=little(f)*uAge.w*26.+WARM*uFire[i].w*1.4*exp(-dot(q,q)/(h*h)*.9);}
  // foxed by age: the silver goes blind from the edge
  float e=length(vL.xy)/${GLASS.toFixed(3)},spots=smoothstep(.62,.95,g.b*.75+smoothstep(.70,1.02,e)*.55),dim=1.-.75*spots*smoothstep(.45,1.,e+.3*g.a-.15);
  vec2 uv=uPic.xy+vL.xy*vec2(1.,1./uMore.x)*uPic.z/${(GLASS * 2).toFixed(3)};if(uPic.w>0.){float k=clamp(uPic.w,0.,1.),far=(1.-k)*5.;vec3 p=print(textureLod(uPhoto,uv+(g.rg-.5)*.03*(1.-k),far).rgb);c=mix(c*(1.-.9*k),p,k*(.94+.06*g.a));dim=mix(dim,1.-.5*smoothstep(.90,1.04,e+.08*g.b),k);}
  if(uMore.y>0.){vec2 w=vL.xy/vec2(uMore.z,uMore.z*uMore.w)+.5;if(all(greaterThan(w,vec2(0.)))&&all(lessThan(w,vec2(1.)))){float s=textureLod(uWrit,w,0.).r,glow=textureLod(uWrit,w,3.5).r;c+=uMore.y*(vec3(1.,.72,.36)*smoothstep(.35,.75,s)*4.2+vec3(1.,.42,.10)*glow*.7);}}
  c+=WARM*pow(max(0.,1.-abs(e-1.)*18.),2.)*.0;o=vec4(c*dim,blur(vZ));}`;
export type Written = { t: CanvasTexture; ratio: number };
/** a word as a soft drawing: white where the letters are, with an edge that falls off slowly, for engraving and for light */
export function lettering(text: string, font: string, H = 256, soft = 3): Written {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `${font.includes("{") ? font.replace("{}", String(H * .62)) : `400 ${H * .62}px ${font}`}`; g.font = f; const m = g.measureText(text), l = m.actualBoundingBoxLeft ?? 0, r = m.actualBoundingBoxRight ?? m.width, up = m.actualBoundingBoxAscent ?? H * .5, dn = m.actualBoundingBoxDescent ?? H * .15, pad = H * .16, k = (H - pad * 2) / Math.max(1, up + dn), W = Math.min(2048, Math.ceil((l + r) * k + pad * 2));
  c.width = W; c.height = H; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const kk = Math.min(k, (W - pad * 2) / Math.max(1, l + r)); g.setTransform(kk, 0, 0, kk, pad + l * kk, H / 2 + ((up - dn) / 2) * kk); g.font = f; g.fillStyle = "#fff"; g.fillText(text, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  // softer, so that the chisel has a slope to walk down
  if (soft) { const s = document.createElement("canvas"), q = s.getContext("2d")!; s.width = Math.max(1, Math.round(W / soft)); s.height = Math.max(1, Math.round(H / soft)); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, s.width, s.height); g.imageSmoothingQuality = "high"; g.globalAlpha = .62; g.drawImage(s, 0, 0, W, H); g.globalAlpha = 1; }
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return { t, ratio: H / W };
}
class Solid { p: number[] = []; n: number[] = []; x: number[] = []; u: number[] = []; i: number[] = [];
  /** a surface that is spun around the line x = z = 0 (axis y) or through the disc (axis z). f: radius, height, and where it leans */
  grid(ns: number, nt: number, f: (s: number, t: number) => { p: number[]; n: number[]; x: number[]; u: number[] }) { const o = this.p.length / 3; for (let t = 0; t <= nt; t++) for (let s = 0; s <= ns; s++) { const q = f(s / ns, t / nt), l = Math.hypot(...q.n) || 1; this.p.push(...q.p); this.n.push(...q.n.map((v) => v / l)); this.x.push(...q.x); this.u.push(...q.u); } for (let t = 0; t < nt; t++) for (let s = 0; s < ns; s++) { const a = o + t * (ns + 1) + s, b = a + ns + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); } }
  geo() { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute("tangent", new BufferAttribute(new Float32Array(this.x), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(this.u), 3)); g.setIndex(this.i); return g; }
}
const smooth = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** the handle, from the frame down: height and radius */
const LINE: [number, number][] = [[-.94, .150], [-1.00, .165], [-1.045, .150], [-1.07, .098], [-1.10, .092], [-1.125, .118], [-1.15, .124], [-1.175, .112], [-1.20, .076], [-1.25, .078], [-1.40, .108], [-1.58, .122], [-1.76, .110], [-1.92, .084], [-2.02, .066], [-2.05, .070], [-2.07, .092], [-2.09, .098], [-2.11, .090], [-2.13, .062], [-2.16, .066], [-2.21, .104], [-2.27, .118], [-2.33, .106], [-2.385, .068], [-2.41, .040], [-2.44, .036], [-2.47, .022], [-2.482, 0]];
function metalwork() {
  const S = new Solid(), T = Math.PI * 2, N = 120;
  // the back: a shallow dome that looks away from the glass
  S.grid(N, 14, (s, t) => { const a = s * T, r = .985 * t, c = Math.cos(a), q = Math.sin(a), z = -.075 - .055 * (1 - t * t); return { p: [r * c, r * q, z], n: [-.112 * r * c, -.112 * r * q, -1], x: [-1, 0, 0], u: [.5 - (r * c) / 2.04, .5 + (r * q) / 2.04, 0] }; });
  // the frame in front: a slope from the rim down to the glass
  S.grid(N, 5, (s, t) => { const a = s * T, r = GLASS + (.985 - GLASS) * t, c = Math.cos(a), q = Math.sin(a), z = .020 + .055 * Math.sin(t * Math.PI * .62), k = .73 + .255 * t; return { p: [r * c, r * q, z], n: [-c * .35 * Math.cos(t * Math.PI * .62), -q * .35 * Math.cos(t * Math.PI * .62), 1], x: [1, 0, 0], u: [.5 + (k * c) / 2.04, .5 + (k * q) / 2.04, 1] }; });
  S.grid(N, 3, (s, t) => { const a = s * T, f = t * Math.PI, c = Math.cos(a), q = Math.sin(a), r = GLASS + .004 + .012 * Math.cos(f); return { p: [r * c, r * q, .016 + .012 * Math.sin(f)], n: [Math.cos(f) * c, Math.cos(f) * q, Math.sin(f)], x: [-q, c, 0], u: [s, t, 2.8] }; });
  // the rim: a thick roll with a rope on it
  S.grid(N * 2, 10, (s, t) => { const a = s * T, f = (t - .5) * Math.PI * 1.36, c = Math.cos(a), q = Math.sin(a), r = .965 + .082 * Math.cos(f); return { p: [r * c, r * q, -.010 + .088 * Math.sin(f)], n: [Math.cos(f) * c, Math.cos(f) * q, Math.sin(f)], x: [-q, c, 0], u: [s, t, 2.2] }; });
  // the handle
  const M = 96, at = (y: number) => { let i = 0; while (i < LINE.length - 2 && LINE[i + 1][0] > y) i++; const [a, r] = LINE[i], [b, q] = LINE[i + 1], k = Math.min(1, Math.max(0, (a - y) / (a - b))); return r + (q - r) * k * k * (3 - 2 * k); };
  S.grid(28, M, (s, t) => { const y = -.94 - 1.542 * t, a = s * T, r = at(y), d = (at(y - .004) - at(y + .004)) / .008, c = Math.cos(a), q = Math.sin(a); return { p: [r * c, y, r * q * .82 - .01], n: [c, d, q / .82], x: [-q, 0, c], u: [s, t, 3 + smooth(-1.20, -1.30, y) * (1 - smooth(-1.94, -2.02, y)) * .5 + 0] }; });
  return S.geo();
}
export class Hand {
  readonly group = new Object3D(); readonly metal: Mesh; readonly glass: Mesh; readonly at = new Matrix4();
  readonly u = { uAll: { value: this.at }, /** how black, how much light there is without a flame, how large the flame is in it, how bright */ uAge: { value: new Vector4(.6, 0, .05, 1) }, uName: { value: new Vector4(.78, .3, 1.1, .005) }, uWord: { value: null as Texture | null }, uWrit: { value: null as Texture | null }, uPhoto: { value: null as Texture | null }, uPic: { value: new Vector4(.5, .5, .8, 0) }, uMore: { value: new Vector4(1, 0, 1, .3) }, uGlow: { value: new Vector3() } };
  constructor(light: Record<string, IUniform>, maps: { back: Texture; relief: Texture; grain: Texture }) {
    const uniforms = { ...light, ...this.u, uBack: { value: maps.back }, uRelief: { value: maps.relief }, uGrain: { value: maps.grain } } as Record<string, IUniform>, own = { glslVersion: GLSL3, vertexShader: VERT, uniforms, side: DoubleSide } as const;
    this.metal = new Mesh(metalwork(), new RawShaderMaterial({ ...own, fragmentShader: METAL })); const S = new Solid(); S.grid(72, 1, (s, t) => { const a = s * Math.PI * 2, r = GLASS * t; return { p: [r * Math.cos(a), r * Math.sin(a), .014], n: [0, 0, 1], x: [1, 0, 0], u: [0, 0, 9] }; });
    this.glass = new Mesh(S.geo(), new RawShaderMaterial({ ...own, fragmentShader: MIRROR })); this.group.add(this.metal, this.glass); this.group.traverse((m) => (m.frustumCulled = false));
  }
  /** the word on the back. wide: at most so much of the disc */
  name(w: Written, wide = .80, tall = .34) { const k = Math.min(wide, tall / w.ratio); this.u.uWord.value?.dispose(); this.u.uWord.value = w.t; this.u.uName.value.set(k, k * w.ratio, 1.25, k * w.ratio / 256); }
  /** the word of light in the glass */
  write(w: Written, wide = 1.10, tall = .42) { const k = Math.min(wide, tall / w.ratio); this.u.uWrit.value?.dispose(); this.u.uWrit.value = w.t; this.u.uMore.value.z = k; this.u.uMore.value.w = w.ratio; }
  photo(t: Texture, [x, y, r]: [number, number, number]) { const { width, height } = sizeOf(t); this.u.uPhoto.value = t; this.u.uMore.value.x = height / width; const p = this.u.uPic.value; p.x = x; p.y = 1 - y; p.z = r * 2; }
}
