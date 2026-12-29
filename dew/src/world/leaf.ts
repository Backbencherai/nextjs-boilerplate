import { BufferAttribute, BufferGeometry, GLSL3, Matrix4, Mesh, RawShaderMaterial, Vector3, Vector4, type Texture } from "three";
import { file } from "../engine/assets";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import { tex } from "../engine/tex";
import type { Garden } from "./garden";

/* The leaf of a peepal tree: a heart that ends in a long thin tip, made for letting water run off. It is 1 long. A place on it
   is x (across) and y (from the stalk at 0 to the tip at 1); how it is bent is the same sum here and on the chip. */
export type Rim = { box: [number, number, number, number]; right: [number, number][]; left: [number, number][] };
export const BEND = /* glsl */ `uniform mat4 uLeaf;uniform vec4 uBend; // fold, waves, how far the heart leans back, how the tip swings
float leafZ(vec2 p){float a=abs(p.x);return uBend.x*(sqrt(p.x*p.x+.0025)-.05)*smoothstep(-.12,.10,p.y)*(1.-.35*smoothstep(.45,.9,p.y))+uBend.y*(sin(p.y*13.+p.x*5.+.6)*.6+sin(p.y*24.-a*8.+1.7)*.4)*smoothstep(.10,.46,a)-uBend.z*(p.y-.35)*(p.y-.35)+uBend.w*smoothstep(.55,1.,p.y)*(p.y-.55);}
vec3 leafP(vec2 p){return vec3(p.x,-p.y,leafZ(p));}
/** the way across, the way down, and straight out of the leaf */
mat3 leafF(vec2 p){const float e=.004;float z=leafZ(p);vec3 t=normalize(vec3(e,0.,leafZ(p+vec2(e,0.))-z)),b=normalize(vec3(0.,-e,leafZ(p+vec2(0.,e))-z)),n=normalize(cross(b,t));return mat3(uLeaf)*mat3(t,b,n);}
`;
/** what one sees of the skin of the leaf at one place. Also water that lies on it looks through to this */
export const SKIN = /* glsl */ `uniform sampler2D uSkin,uTone;uniform vec4 uBox;
vec2 skinUv(vec2 p){return vec2((p.x-uBox.x)/(uBox.y-uBox.x),1.-(p.y-uBox.z)/(uBox.w-uBox.z));}
struct Skin{vec3 front,through;vec2 tilt;float vein;};
Skin skin(vec2 p,float lod){vec2 q=skinUv(p);vec4 s=textureLod(uSkin,q,lod);vec3 t=texture(uTone,q).rgb;Skin k;vec2 n=clamp((s.rg*255.-127.5)/127.5,-.97,.97);k.tilt=.5*log((1.+n)/(1.-n));k.vein=s.b;
  vec3 a=mix(vec3(.019,.066,.011),vec3(.062,.118,.016),t.r)*(1.25-.5*t.g),b=mix(vec3(.040,.150,.006),vec3(.165,.262,.014),t.r)*(1.30-.55*t.b);float v=s.b;
  k.front=mix(a,vec3(.170,.255,.080),v*.72);k.through=b*mix(1.,1.42,smoothstep(0.,.5,v))*(1.-.42*smoothstep(.62,1.,v));return k;}
/** what the leaf gives back at a place. N: its fine skin, G: its large shape, sun: how much of the sun gets here, key: how much of the light from the front */
vec3 leafGlow(Skin k,vec3 N,vec3 G,float sun,float key){float gs=dot(G,uSun);return k.front*(uSunC*sun*max(dot(N,uSun),0.)*.32+uKeyC*key*.32+fill(N)*.95)+k.through*(uSunC*sun*max(-gs*.75-dot(N,uSun)*.25,0.)*.30+fill(-G)*.62);}
`;
/** sunlight under and beside a drop (studio/caustic.py). p: the place in radii of the drop, L: to the light, as the leaf sees it (across, down, out) */
export const CAUSTIC = /* glsl */ `uniform sampler2D uCaustic;
float caustic(vec2 p,vec3 L){float n=length(L.xy);vec2 a=n>1e-3?-L.xy/n:vec2(1.,0.);vec2 q=vec2(dot(p,a),dot(p,vec2(-a.y,a.x)));float e=degrees(asin(clamp(L.z,0.,1.))),r=e<22.?(e-12.)/10.:e<34.?1.+(e-22.)/12.:e<48.?2.+(e-34.)/14.:e<64.?3.+(e-48.)/16.:4.+(e-64.)/24.;r=clamp(r,0.,5.);float r0=min(floor(r),4.),f=r-r0,x=(q.x+1.6)/4.8,y=clamp((q.y+1.2)/2.4,.006,.994);float c0=textureLod(uCaustic,vec2(x,1.-(r0+y)/6.),0.).r,c1=textureLod(uCaustic,vec2(x,1.-(r0+1.+y)/6.),0.).r;return mix(c0*c0,c1*c1,f)*9.;}
`;
export class Leaf {
  readonly u = { uLeaf: { value: new Matrix4() }, uBend: { value: new Vector4(.34, .020, .16, .10) }, uSkin: { value: null as Texture | null }, uTone: { value: null as Texture | null }, uBox: { value: new Vector4() } };
  readonly own = { /** fine dew that only looks like a breath on it, and how it sparkles */ uMist: { value: 0 }, uDapple: { value: .5 } };
  mesh!: Mesh; rim!: Rim;
  constructor(readonly garden: Garden) {}
  async load() {
    const [j, skin, tone] = await Promise.all([file("/art/leaf.json").then(async (b) => JSON.parse(await b.text()) as Rim), tex("/art/leaf.webp", { mips: true, sharp: 4 }), tex("/art/leaf-c.webp")]); this.rim = j; this.u.uBox.value.set(...j.box); this.u.uSkin.value = skin; this.u.uTone.value = tone; const rim = [...j.right, ...j.left.slice(1, -1).reverse()], n = rim.length, R = 26, P = new Float32Array(((R * n) + 1) * 3), I: number[] = [];
    // rings around the middle of the heart, closer together at the rim
    P.set([0, .3, 0], 0); for (let r = 1; r <= R; r++) { const k = 1 - Math.pow(1 - r / R, 1.35); for (let i = 0; i < n; i++) { const q = (1 + (r - 1) * n + i) * 3; P[q] = rim[i][0] * k; P[q + 1] = .3 + (rim[i][1] - .3) * k; } }
    for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + ((i + 1) % n); I.push(0, a, b); for (let r = 1; r < R; r++) { const o = (r - 1) * n; I.push(a + o, a + o + n, b + o, b + o, a + o + n, b + o + n); } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setIndex(I); this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...this.garden.u, ...this.u, ...this.own }, vertexShader: `precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec2 vP;out vec3 vW,vT,vB,vN;out float vZ;${BEND}
void main(){vP=position.xy;mat3 f=leafF(vP);vT=f[0];vB=f[1];vN=f[2];vec4 w=uLeaf*vec4(leafP(vP),1.);vW=w.xyz;vec4 e=viewMatrix*w;vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${SKIN}in vec2 vP;in vec3 vW,vT,vB,vN;in float vZ;out vec4 o;uniform vec3 uEye;uniform float uTime,uMist,uDapple;
float soft1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec2 q=skinUv(vP);vec2 dx=dFdx(q)*vec2(textureSize(uSkin,0)),dy=dFdy(q)*vec2(textureSize(uSkin,0));float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))-.5);Skin k=skin(vP,lod);vec3 V=normalize(uEye-vW),G=normalize(vN),N=normalize(vT*k.tilt.x+vB*k.tilt.y+vN);float side=dot(V,G)<0.?-1.:1.;N*=side;G*=side;
  // the shadows of the leaves above it wander over it
  float dap=mix(1.,smoothstep(.28,.62,soft1(vP*vec2(5.,3.6)+vec2(uTime*.05,sin(uTime*.31)*.16))*.62+soft1(vP*9.+vec2(sin(uTime*.23)*.3,uTime*.04))*.38),uDapple);
  vec3 sun=uSunC*dap;float gs=dot(G,uSun),kl=max(dot(N,uKey),0.);vec3 c=leafGlow(k,N,G,dap,kl);
  // a skin of wax: it mirrors the sky a little
  vec3 h=normalize(uKey+V);float nv=max(dot(N,V),.02),r=.46,a2=r*r*r*r,d=sq(max(dot(N,h),0.))*(a2-1.)+1.,F=.03+.97*pow(1.-max(dot(h,V),0.),5.);c+=uKeyC*kl*F*a2/(PI*d*d)*.17/max(.16,nv);float fe=.028+.55*pow(1.-nv,5.);c+=sharp(reflect(-V,N),4.6)*fe*.85;
  // dew too fine to see one by one: a pale breath, and sparks where one of them happens to face the sun
  if(uMist>0.){float m=uMist*(1.-.55*k.vein);vec3 pale=fill(G)*.34+sun*(max(gs,0.)*.10+max(-gs,0.)*.035)+uKeyC*max(dot(G,uKey),0.)*.08;c=mix(c,pale+c*.35,m*.52);vec2 g=vP*620.;vec2 id=floor(g);vec3 z=hash3(id.x+id.y*917.);vec3 t=normalize(G+vT*(z.x-.5)*1.7+vB*(z.y-.5)*1.7);float s=pow(max(dot(reflect(-V,t),uKey),0.),260.)*step(.45,z.z)*smoothstep(.5,.1,length(fract(g)-.5));c+=uKeyC*s*6.*m*exp2(-lod*.9);}
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  /** the same bending, for things that are placed from here */
  z(x: number, y: number) { const b = this.u.uBend.value, a = Math.abs(x), s = (e0: number, e1: number, v: number) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }; return b.x * (Math.sqrt(x * x + .0025) - .05) * s(-.12, .10, y) * (1 - .35 * s(.45, .9, y)) + b.y * (Math.sin(y * 13 + x * 5 + .6) * .6 + Math.sin(y * 24 - a * 8 + 1.7) * .4) * s(.10, .46, a) - b.z * (y - .35) * (y - .35) + b.w * s(.55, 1, y) * (y - .55); }
  /** a place on the leaf, in the garden */
  on(x: number, y: number, out = new Vector3()) { return out.set(x, -y, this.z(x, y)).applyMatrix4(this.u.uLeaf.value); }
}
