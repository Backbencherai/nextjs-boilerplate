import { lacquer } from "./lacquer";
import { GLSL3, LinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
import { HEAD } from "../engine/glsl";

/* Five ways in which a mirror can look at somebody. The camera, or a photo, goes in; what the mirror makes of it comes out as a
   picture that can hang in the frame, or be kept. */
export const LOOKS = [{ name: "As it is", css: "none" }, { name: "Old silver", css: "grayscale(.82) sepia(.22) contrast(1.06)" }, { name: "A thousand mirrors", css: "none" }, { name: "Kaleidoscope", css: "none" }, { name: "Endless", css: "none" }] as const;
const FRAG = /* glsl */ `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uSrc,uGrain;
uniform vec4 uPart;  // the part of the picture that is used: left, low, width, height
uniform vec4 uHow;   // which look, the time, width by height, whether left and right are changed
uniform float uMany; // how many small mirrors fit next to each other
uniform vec3 uLac;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 src(vec2 p){p=abs(p);p=1.-abs(1.-p);if(uHow.w>.5)p.x=1.-p.x;return texture(uSrc,uPart.xy+p*uPart.zw).rgb;}
vec3 soft(vec2 p,float w){vec3 c=src(p)*.28;for(int i=0;i<6;i++){float a=float(i)*1.0472;c+=src(p+vec2(cos(a),sin(a)*uHow.z)*w)*.12;}return c;}
vec3 gold(float k){return mix(vec3(.30,.13,.03),mix(vec3(.86,.60,.24),vec3(1.,.93,.70),smoothstep(.62,1.,k)),smoothstep(.0,.62,k));}
// a little light and a little warmth: everybody looks better next to a candle
vec3 warm(vec3 c){c=mix(c,c*c*(3.-2.*c),.18);return c*vec3(1.045,1.005,.955);}
vec3 silver(vec2 p){
  float A=uHow.z;vec2 q=vec2(p.x,p.y/A);vec4 n=texture(uGrain,q*.55),f=texture(uGrain,q*2.6+.3),s=texture(uGrain,q*7.);vec3 c=src(p+(n.rg-.5)*.010);float l=dot(c,L);c=mix(vec3(l),c,.20)*vec3(1.045,1.,.93);c=mix(c,c*c*(3.-2.*c),.35)*.94+.035;
  // the silver has gone where the damp came in: at the edges first
  vec2 e=min(p,1.-p)*vec2(1.,1./A);float d=min(e.x,e.y),away=smoothstep(.052,.0,d+(n.b-.5)*.050+(f.r-.5)*.034),spot=smoothstep(.74,.82,f.g*.62+s.r*.38)*smoothstep(.075,.03,d)*.8,ring=smoothstep(.0,.35,away)*smoothstep(.9,.35,away);
  c=mix(c,vec3(.085,.058,.040)*(.7+.8*s.g),max(away*.90,spot));c+=vec3(.42,.27,.11)*ring*.40;c*=1.-.34*smoothstep(.22,.0,d);c+=vec3(.95,.92,.84)*smoothstep(.80,.95,texture(uGrain,vec2(q.x*.9+q.y*.25,q.y*.05)).a)*.045;return c;}
// the picture falls apart into round mirrors, every one of them a little crooked, as on the walls of the hall
vec3 many(vec2 p){
  float A=uHow.z,N=uMany;vec2 q=vec2(p.x,p.y/A)*N;float row=floor(q.y/.866),odd=mod(row,2.);vec2 best=vec2(0.),at=vec2(9.);float bd=9.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){float r=row+float(j),k=mod(r,2.);vec2 c=vec2(floor(q.x-k*.5)+float(i)+.5+k*.5,(r+.5)*.866),d=q-c;float l=dot(d,d);if(l<bd){bd=l;at=d;best=c;}}
  float r=sqrt(bd),h=hash(best+7.),h2=hash(best*1.7+3.);vec2 tilt=(vec2(h,h2)-.5)*.0085;vec2 c0=vec2(best.x,best.y*A)/N,s=c0+at*vec2(1.,A)/N*1.02+tilt*vec2(1.,A);vec3 c=src(s);c=warm(c)*(.97+.16*h)+.012;
  float blink=pow(max(0.,sin(uHow.y*(.5+h)+h2*40.)),160.);c+=vec3(1.,.86,.6)*(blink*.42+.07*smoothstep(.30,.0,length(at-vec2(-.14,.16))));
  float R=.468;c*=1.-.30*smoothstep(R-.10,R,r);float rim=smoothstep(R-.012,R+.01,r);vec3 g=gold(.5+.5*dot(at/max(r,.001),normalize(vec2(-.6,.8))));c=mix(c,g,rim);float out_=smoothstep(R+.045,R+.065,r);vec3 lac=(uLac+vec3(0.,.018,.026))*(.75+.5*texture(uGrain,q*.4).r);
  // where three of them meet there is a gold dot
  float dot_=1e3;for(int i=0;i<6;i++){float a=float(i)*1.0472+.5236;dot_=min(dot_,length(at-vec2(cos(a),sin(a))*.577));}c=mix(c,mix(gold(.8),lac,smoothstep(.055,.075,dot_)),out_);return c;}
// pieces of cut glass, each in a colour of the picture, or in one of four jewels
vec3 glass(vec2 d,float t){
  float a=t*.035;vec2 g=mat2(cos(a),-sin(a),sin(a),cos(a))*d*12.5+vec2(t*.050,-t*.034),ip=floor(g),id=vec2(0.),at=vec2(0.);float b1=9.,b2=9.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=ip+vec2(float(i),float(j)),o=.5+.44*sin(t*.10+6.2832*vec2(hash(k),hash(k+17.3))),r=k+o-g;float q=dot(r,r);if(q<b1){b2=b1;b1=q;id=k;at=r;}else if(q<b2)b2=q;}
  float edge=sqrt(b2)-sqrt(b1),h=hash(id+21.);vec3 c=src(vec2(.06+.88*hash(id+3.1),.06+.88*hash(id+8.7)));float l=dot(c,L);c=max(vec3(0.),mix(vec3(l),c,2.1));c=c/(.30+.80*max(c.r,max(c.g,c.b)))*(.30+.85*sqrt(l));
  vec3 j=h<.27?vec3(.78,.05,.10):h<.46?vec3(.03,.46,.29):h<.62?vec3(.07,.19,.62):h<.84?vec3(.98,.66,.14):vec3(.98,.93,.82);c=mix(c,j,.46);
  c*=.60+.62*dot(normalize(vec3(at*1.5,1.)),vec3(-.37,.56,.74));c+=vec3(1.,.95,.85)*(.55*smoothstep(.13,.02,length(at-vec2(.13,-.15)))+.16*smoothstep(.20,.10,edge)*smoothstep(.05,.10,edge));return mix(vec3(.045,.016,.014),c,smoothstep(.015,.075,edge));}
// the two of them stay whole in the middle. Around them the mirrors of the tube make a star
vec3 scope(vec2 p){
  float A=uHow.z,W=min(1.,1./A),R0=.408*W;vec2 q=vec2(p.x-.5,(p.y-.5)/A);float r=length(q),px=.0016;vec3 c=warm(src(.5+q*vec2(1.,A)*(.98*W/(2.*R0))));c*=1.-.40*smoothstep(R0*.90,R0,r);
  float w=.392699,a=atan(q.y,q.x)+1.5708+uHow.y*.03,k=floor(a/w),f=abs(mod(a+w,2.*w)-w);vec3 x=glass(vec2(cos(f),sin(f))*r/W,uHow.y)*(mod(k,2.)<.5?1.04:.90);x*=1.-.42*smoothstep(R0*1.16,R0,r)-.35*smoothstep(.62,.86,r/W);
  float seam=min(f,w-f)*r;x+=vec3(1.,.86,.6)*smoothstep(.0055,.001,seam)*.10;
  c=mix(c,x,smoothstep(R0-px,R0+px,r));float b=(r-R0)/(.021*W);if(abs(b)<1.){vec2 n=q/r*b;float bead=.72+.28*sin(atan(q.y,q.x)*120.);c=gold((.5+.5*dot(n,normalize(vec2(-.5,.86))))*mix(1.,bead,smoothstep(.5,.2,abs(b))));}return c;}
// one mirror looks into another one: frames in frames, and at the end of them the two
vec3 endless(vec2 p){
  float A=uHow.z,t=uHow.y;vec2 q=p-.5;vec3 c=vec3(0.);float z=.66;
  for(int k=0;k<4;k++){float f=float(k);vec2 sway=vec2(sin(t*.31+f*.5),cos(t*.23+f*.4)*A)*.0045*f,h=(q-sway)/z;float d=max(abs(h.x),abs(h.y))-.5,w=.030/pow(1.16,f);bool side=abs(h.x)>abs(h.y);
    if(d<0.||k==3){vec3 s=k==0?warm(src(h+.5)):soft(.5+(q-sway)/z,.012+.007*f)*pow(.70,f)*mix(vec3(1.),vec3(.86,1.04,.94),f*.34);c=s*(k==0?1.-.35*smoothstep(-.03,0.,d):1.);break;}
    if(d<w){float m=(d/w-.5)*2.,b=side?sign(h.x):sign(h.y);vec2 n=side?vec2(b*m,0.):vec2(0.,b*m);float s=.5+.5*dot(n,normalize(vec2(-.5,.86))),bead=.75+.25*sin((side?h.y/A:h.x)*210.);c=gold(s*mix(1.,bead,smoothstep(.5,.2,abs(m))))*pow(.80,f);break;}
    z*=1.215;}
  return c;}
void main(){vec3 c=uHow.x<.5?warm(src(v)):uHow.x<1.5?silver(v):uHow.x<2.5?many(v):uHow.x<3.5?scope(v):endless(v);o=vec4(clamp(c,0.,1.),1.);}`;
export type Part = readonly [number, number, number, number];
export class Looks {
  readonly u = { uSrc: { value: null as Texture | null }, uGrain: { value: null as Texture | null }, uPart: { value: new Vector4(0, 0, 1, 1) }, uHow: { value: new Vector4(0, 0, .75, 0) }, uMany: { value: 31 }, uLac: lacquer.uLac }; private readonly scene = new Scene(); private readonly cam = new OrthographicCamera(); private rt: WebGLRenderTarget | null = null; private readonly mesh: Mesh;
  constructor(readonly gl: WebGLRenderer, grain: Texture) { this.u.uGrain.value = grain; this.mesh = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: 0, uniforms: this.u as never, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FRAG })); this.mesh.frustumCulled = false; this.scene.add(this.mesh); }
  private target(w: number, h: number) { const t = new WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }); t.texture.colorSpace = NoColorSpace; return t; }
  /** what hangs in the frame */
  get picture(): Texture | null { return this.rt?.texture ?? null; }
  private draw(to: WebGLRenderTarget, src: Texture, part: Part, flip: boolean, look: number, t: number, many = 31) { const { gl } = this, was = gl.getRenderTarget(), auto = gl.autoClear; this.u.uSrc.value = src; this.u.uPart.value.set(...part); this.u.uHow.value.set(look, t, to.width / to.height, flip ? 1 : 0); this.u.uMany.value = many; gl.autoClear = false; gl.setRenderTarget(to); gl.render(this.scene, this.cam); gl.setRenderTarget(was); gl.autoClear = auto; this.u.uSrc.value = null; }
  /** once per picture of the camera. ratio: width by height of the mirror */
  live(src: Texture, part: Part, flip: boolean, look: number, t: number, ratio: number) { const w = ratio < 1 ? 780 : 1040, h = Math.round(w / ratio); if (this.rt?.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = this.target(w, h); } this.draw(this.rt, src, part, flip, look, t); }
  /** the same as a picture that stays */
  still(src: Texture, w: number, h: number, look: number, t = 0, many = 31): HTMLCanvasElement {
    const rt = this.target(w, h), px = new Uint8Array(w * h * 4); this.draw(rt, src, [0, 0, 1, 1], false, look, t, many); this.gl.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!, d = g.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); return c;
  }
  end() { this.rt?.dispose(); this.rt = null; }
}
