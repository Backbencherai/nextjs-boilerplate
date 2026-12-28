import { ClampToEdgeWrapping, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, UnsignedByteType, WebGLRenderTarget, HalfFloatType, type Texture, type WebGLRenderer, type IUniform } from "three";

/* The salt is not a photograph: the chip grows it itself, once, when the page opens. Three pieces that repeat without a seam:
   crystals (12 cm), crust (1.6 m) and the big polygons with their ridges (12 m). For each piece first its height, then
   everything that can be known about it: which way it leans, how deep it lies, and how high the sun has to stand to reach it. */
const VERT = "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
const TOOLS = /* glsl */ `precision highp float;precision highp int;
uint mixer(uvec3 q){q=q*uvec3(1597334673u,3812015801u,2798796415u);uint n=q.x^q.y^q.z;n^=n>>15;n*=2654435761u;n^=n>>13;n*=3266489917u;return n^(n>>16);}
vec3 rnd(ivec2 c,int per,int seed){c=((c%per)+per)%per;uint n=mixer(uvec3(uint(c.x),uint(c.y),uint(seed)));return vec3(float(n&1023u),float((n>>10)&1023u),float((n>>20)&1023u))/1023.;}
/** soft spots that repeat after per cells */
float soft(vec2 p,int per,int seed){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float a=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 r=rnd(i+ivec2(x,y),per,seed);float g=r.x*6.2831853;a+=dot(vec2(cos(g),sin(g)),f-vec2(x,y))*(x==0?1.-u.x:u.x)*(y==0?1.-u.y:u.y);}return a*1.45;}
float many(vec2 q,int per,int seed,int n,float keep){float a=0.,k=1.,s=0.;for(int i=0;i<n;i++){a+=k*soft(q*float(per),per,seed+i);s+=k;k*=keep;per*=2;}return a/s;}
/** x: how far to the nearest wall between two cells (in cells), y: which wall it is (0..1), z: which cell */
vec3 walls(vec2 p,int per,int seed,float wild){ivec2 i=ivec2(floor(p)),m=i;vec2 f=p-vec2(i),b=vec2(0.);float best=9.;vec3 mine=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=ivec2(x,y);vec3 r=rnd(i+c,per,seed);vec2 q=vec2(c)+.5+(r.xy-.5)*wild-f;float d=dot(q,q);if(d<best){best=d;b=q;m=c;mine=r;}}
  float w=9.,w2=9.;vec3 who=vec3(0.);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 c=m+ivec2(x,y);if(x==0&&y==0)continue;vec3 r=rnd(i+c,per,seed);vec2 q=vec2(c)+.5+(r.xy-.5)*wild-f,e=q-b;float l=dot(e,e);if(l<1e-6)continue;float d=dot(.5*(b+q),e/sqrt(l));if(d<w){w=d;who=r;}}
  return vec3(w,fract((who.z+mine.z)*7.31+(who.x*mine.x)*3.7),mine.z);}
/** round heaps that push into each other */
float heaps(vec2 p,int per,int seed,float big){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 r=rnd(i+ivec2(x,y),per,seed);vec2 q=vec2(x,y)+r.xy-f;float s=mix(.45,1.,r.z)*big,h=1.-dot(q,q)/(s*s);a=max(a,sqrt(max(h,0.))*s);}return a;}
/** little cubes, lying around as they fell: how high the topmost one is above this spot, in cells */
float cubes(vec2 p,int per,int seed,float big){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float o=-9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 r=rnd(i+ivec2(x,y),per,seed),t=rnd(i+ivec2(x,y),per,seed+77),u=rnd(i+ivec2(x,y),per,seed+177);
  // a random turn in space, as three axes; the look goes straight down
  float a=u.x*6.2831853,z=mix(.35,1.,sqrt(u.y)),q=sqrt(1.-z*z),g=u.z*6.2831853;vec3 w=vec3(cos(a)*q,sin(a)*q,z),e=normalize(cross(w,vec3(cos(g),sin(g),.37))),v=cross(w,e);
  float s=big*mix(.24,.60,t.x*t.x);vec3 c=vec3(f-vec2(x,y)-.5-(r.xy-.5)*.9,0.),l=vec3(dot(c,e),dot(c,v),dot(c,w)),d=vec3(e.z,v.z,w.z);d=mix(d,vec3(.02),lessThan(abs(d),vec3(.02)));vec3 A=(-s*sign(d)-l)/d,B=(s*sign(d)-l)/d;float n=max(A.x,max(A.y,A.z)),m=min(B.x,min(B.y,B.z));if(n<m)o=max(o,m+s*mix(-.35,.75,t.z));}return o;}
`;
const HEIGHT = {
  /** 12 m. Ridges where two plates have pushed against each other, crumbled on top; fine cracks inside the plates */
  plates: `vec2 q=v+vec2(many(v,9,3,3,.5),many(v,9,13,3,.5))*.010;float far_=many(v,5,21,3,.55);vec3 w=walls(q*11.,11,5,.82);float d=w.x*12./11.;
  float strong=smoothstep(.10,.95,w.y+.35*far_),wide=mix(.030,.085,strong)*(1.+.45*many(v,24,31,3,.6)),crumb=many(v,90,41,4,.68),lump=heaps(v*150.,150,51,1.1);
  float r=exp(-pow(d/wide,1.7)),h=r*mix(.010,.052,strong)*(.72+.55*crumb+.42*lump*r);h-=mix(.003,.013,strong)*exp(-pow(d/(.010+.05*wide),2.))*(.6+.5*crumb);
  h+=.007*smoothstep(.45,.02,d)*(.6+.8*soft(v*30.,30,61));vec3 s=walls(q*38.+vec2(soft(v*76.,76,71),soft(v*76.,76,72))*.10,38,9,.95);float thin=s.x*12./38.;h+=.0055*exp(-pow(thin/.011,1.5))*smoothstep(.35,.75,s.y+.3*far_)*(1.-r);
  h+=.0040*many(v,16,81,4,.55)+.0011*many(v,170,91,3,.7);o=h/.080+.10;`,
  /** 1.6 m. The skin of a plate: grains that have grown together */
  crust: `float m=many(v,6,3,3,.55),a=heaps(v*46.,46,5,1.05),b=heaps(v*104.,104,6,1.1),c=heaps(v*230.,230,7,1.1);float where_=smoothstep(-.25,.45,m);vec3 k=walls(v*9.+vec2(soft(v*27.,27,8),soft(v*27.,27,9))*.12,9,12,.95);
  float h=.0046*a*where_+.0026*b*mix(.55,1.,where_)+.0014*c+.0030*m-.0028*exp(-pow(k.x*1.6/9./.0045,2.))*smoothstep(.3,.6,k.y);o=h/.0135+.28;`,
  /** 12 cm. Real crystals: cubes, big and small */
  crystals: `float a=cubes(v*29.,29,3,.80),b=cubes(v*57.,57,4,.95),c=cubes(v*111.,111,5,1.05),u=.12/29.,w=.12/57.,z=.12/111.;float m=many(v,5,9,3,.55),k=many(v,14,19,2,.5);float base=.0006+.0004*k,h=max(base,c*z+.0007+.0003*k);h=max(h,b*w+.0002+.0008*k);if(m+.5*k>.02)h=max(h,a*u);h+=.0012*m;o=h/.0062+.10;`,
};
type Piece = keyof typeof HEIGHT;
/** metres from edge to edge, and what white means in metres */
export const PIECE: Record<Piece, { size: number; tall: number; dots: number }> = { plates: { size: 12, tall: .080, dots: 2048 }, crust: { size: 1.6, tall: .0135, dots: 1024 }, crystals: { size: .12, tall: .0062, dots: 1024 } };
/** how steep the steepest slope is that can be written down */
export const STEEP: Record<Piece, number> = { plates: 1.1, crust: 1.6, crystals: 3.2 };

const KNOW = (p: Piece) => { const { size, tall } = PIECE[p], reach = p === "plates" ? 1.5 : p === "crust" ? .10 : .012; return `
uniform sampler2D uH;uniform float uPx;float H(vec2 p){return texture(uH,p).r*${tall.toFixed(5)};}
void main(){float e=uPx,h=H(v),s=1./${size.toFixed(3)};vec2 g=vec2(H(v+vec2(e,0.))-H(v-vec2(e,0.)),H(v+vec2(0.,e))-H(v-vec2(0.,e)))/(2.*e*${size.toFixed(3)});
  // how much sky is left between everything around
  float open=0.;for(int i=0;i<10;i++){float a=float(i)*.6283+.3,m=0.;for(int k=1;k<=4;k++){float r=${(reach * .02).toFixed(6)}*pow(2.4,float(k));m=max(m,(H(v+vec2(cos(a),sin(a))*r*s)-h)/r);}open+=1./(1.+m*m*2.2);}
  // towards the sun (it always stands at -z): how high it has to be so that this spot sees it
  float rise=0.;for(int k=1;k<=44;k++){float r=${reach.toFixed(4)}*pow(float(k)/44.,2.);rise=max(rise,(H(v-vec2(0.,r*s))-h)/r);}
  g/=${STEEP[p].toFixed(2)};o=vec4(sqrt(abs(g))*sign(g)*.5+.5,open/10.,sqrt(clamp(rise*${p === "plates" ? "2.2" : "1.1"},0.,1.)));}`; };

const flat = new PlaneGeometry(2, 2), eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
/** one picture, drawn once. In stripes, so that no slow phone thinks the page hangs */
export function cook(gl: WebGLRenderer, w: number, h: number, code: string, u: Record<string, IUniform> = {}, o: { mips?: boolean; half?: boolean; repeat?: boolean; sharp?: number; stripes?: number } = {}): Texture {
  const rt = new WebGLRenderTarget(w, h, { type: o.half ? HalfFloatType : UnsignedByteType, format: RGBAFormat, depthBuffer: false, generateMipmaps: !!o.mips, minFilter: o.mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace, anisotropy: o.sharp ?? 1 }); rt.texture.wrapS = rt.texture.wrapT = o.repeat ? RepeatWrapping : ClampToEdgeWrapping;
  const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: code, uniforms: u, depthTest: false, depthWrite: false }), q = new Mesh(flat, m), s = new Scene(), was = gl.getRenderTarget(), n = o.stripes ?? 1; q.frustumCulled = false; s.add(q); gl.setRenderTarget(rt); rt.scissorTest = n > 1; rt.viewport.set(0, 0, w, h);
  const mips = rt.texture.generateMipmaps; for (let i = 0; i < n; i++) { if (n > 1) rt.scissor.set(0, Math.floor((h * i) / n), w, Math.ceil(h / n) + 1); rt.texture.generateMipmaps = mips && i === n - 1; gl.setRenderTarget(rt); gl.render(s, eye); if (n > 1) gl.getContext().flush(); }
  gl.setRenderTarget(was); m.dispose(); return rt.texture;
}
export type Salt = Record<Piece, Texture> & { heights: Texture };
/** the big polygons also keep their height: water fills them from below */
export function salt(gl: WebGLRenderer, k = 1): Salt {
  const out = {} as Salt; for (const p of ["crystals", "crust", "plates"] as Piece[]) {
    const n = Math.round(PIECE[p].dots * k), h = cook(gl, n, n, `${TOOLS}in vec2 v;out vec4 OUT;void main(){float o;${HEIGHT[p]}OUT=vec4(o);}`, {}, { half: true, repeat: true, mips: p === "plates", sharp: 4, stripes: 4 });
    out[p] = cook(gl, n, n, `precision highp float;precision highp int;precision highp sampler2D;in vec2 v;out vec4 o;${KNOW(p)}`, { uH: { value: h }, uPx: { value: 1 / n } }, { mips: true, repeat: true, sharp: 8, stripes: 4 }); if (p === "plates") out.heights = h; else h.dispose();
  } return out;
}
