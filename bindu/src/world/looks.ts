import { GLSL3, LinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
import { HEAD } from "../engine/glsl";

/* Five ways to look at the same two people. The camera or a photo goes in, a picture for the cubes or for paper comes out. */
export const LOOKS = [{ name: "As it is", css: "none" }, { name: "Old film", css: "sepia(.28) saturate(.86) contrast(.94) brightness(1.06)" }, { name: "Only red", css: "grayscale(1) contrast(1.12)" }, { name: "Printed dots", css: "none" }, { name: "Cut from wood", css: "none" }] as const;
const FRAG = /* glsl */ `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uSrc,uGrain;
uniform vec4 uPart; // the part of the picture that is used: left, low, width, height
uniform vec4 uHow;  // which look, the time, width by height, whether left and right are changed
uniform vec4 uFine; // how many dots next to each other, how many pixels, the darkest and the brightest that is in it
uniform vec2 uSoft; // how far it looks around before it cuts something out of wood, and how much darker the bright half gets
const vec3 L=vec3(.2126,.7152,.0722);
vec3 src(vec2 p){p=clamp(p,0.,1.);if(uHow.w>.5)p.x=1.-p.x;return texture(uSrc,uPart.xy+p*uPart.zw).rgb;}
vec3 lev(vec3 c){return clamp((c-uFine.z)/(uFine.w-uFine.z),0.,1.);}
vec3 soft(vec2 p,float w){vec3 c=src(p)*.20;for(int i=0;i<8;i++){float a=float(i)*.7854+.3,r=(i&1)==0?1.:.55;c+=src(p+vec2(cos(a),sin(a)*uHow.z)*w*r)*.10;}return c;}
// nothing but real red: neither skin nor lips nor orange nor pink
float red(vec3 c){float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),d=m-n;if(c.r<m||d<.04)return 0.;return smoothstep(.34,.15,abs((c.g-c.b)/d+.03))*smoothstep(.60,.76,d/max(m,.01))*smoothstep(.09,.22,m);}
vec3 warm(vec3 c){c=mix(c,c*c*(3.-2.*c),.16);return c*vec3(1.035,1.005,.965);}
vec3 old(vec2 p){
  vec3 c=src(p);float l=dot(c,L);c=mix(vec3(l),c,.84);c=mix(c,c*c*(3.-2.*c),.42);c=mix(vec3(.088,.074,.098),vec3(1.,.968,.885),c)*vec3(1.03,1.,.945);
  vec2 q=vec2(p.x,p.y/uHow.z);c+=(texture(uGrain,q*5.1+floor(uHow.y*12.)*.37).r-.5)*.085;
  float k=smoothstep(.62,1.22,p.x+(p.y-.5)*.34+.07*sin(p.y*5.+1.))*.62;c=1.-(1.-c)*(1.-vec3(1.,.42,.12)*k);vec2 e=p-.5;return c*(1.-.55*dot(e,e));}
vec3 only(vec2 p){vec3 c=src(p),b=lev(c);float l=dot(b,L);l=mix(l,l*l*(3.-2.*l),.45);vec3 g=mix(vec3(.05,.045,.05),vec3(1.,.985,.955),l);float r=red(soft(p,.0035)*.5+c*.5);return mix(g,mix(vec3(dot(c,L)),c,1.12)*1.06,r);}
// printed: four inks, every one of them in dots, every screen turned a little further
float ink(vec2 q,float a,float k,float w){float c=cos(a),s=sin(a);q=mat2(c,-s,s,c)*q;return smoothstep(-w,w,k-.5+.25*(cos(q.x*6.2832)+cos(q.y*6.2832)));}
vec3 dots(vec2 p){
  float N=uFine.x,w=2.1*N/uFine.y+.05;vec2 q=vec2(p.x,p.y/uHow.z)*N;vec3 c=lev(soft(p,.42/N));c=pow(c,vec3(.82));float l=dot(c,L);c=clamp(mix(vec3(l),c,1.32),0.,1.);float k=(1.-max(c.r,max(c.g,c.b)))*.94;vec3 i=clamp((1.-c-k)/(1.001-k),0.,1.);
  vec3 o=vec3(.985,.957,.895)*(.975+.05*texture(uGrain,q/N*1.7).r);i=max(i-.07,0.)*1.05;k=max(k-.05,0.)*1.05;o*=mix(vec3(1.),vec3(1.,.80,.13),ink(q,.0,i.b*.96,w));o*=mix(vec3(1.),vec3(.06,.50,.66),ink(q,.2618,i.r*.92,w));o*=mix(vec3(1.),vec3(.90,.17,.27),ink(q,1.309,i.g*.94,w));return o*mix(vec3(1.),vec3(.20,.12,.12),ink(q,.7854,k,w));}
float round_(vec2 p,vec2 R){float x=0.,W=0.;for(int i=0;i<24;i++){float r=sqrt(float(i)+.5)*.2041,a=float(i)*2.39996;float g=exp(-r*r*1.6);x+=dot(src(p+vec2(cos(a),sin(a))*r*R),L)*g;W+=g;}return (x/W-uFine.z)/(uFine.w-uFine.z);}
// how bright it is there. A face in front of a flash and a face in the shade both keep their eyes, their nose and their smile
float tone(vec2 p){vec2 R=vec2(1.,uHow.z)*uSoft.x*1.8;float x=round_(p,R);if(uSoft.x>.003){float b=round_(p,R*12.);x=mix(x,.52+(x-b)*1.25+(b-.5)*.42,.62);}return pow(clamp(x,0.,1.),uSoft.y);}
// cut out of six kinds of wood, and put together again. What was red is red lacquer
vec3 wood(vec2 p){
  float A=uHow.z,x=tone(p);x=mix(x,x*x*(3.-2.*x),.5)*5.999;
  float k=floor(x),f=x-k,e=min(f,1.-f)/max(fwidth(x),1e-4);if(k<.5&&f<.5||k>4.5&&f>.5)e=9.;e=max(e,0.);
  vec3 c=k<.5?vec3(.118,.058,.038):k<1.5?vec3(.27,.125,.062):k<2.5?vec3(.46,.235,.108):k<3.5?vec3(.68,.415,.205):k<4.5?vec3(.86,.645,.385):vec3(.955,.845,.645);
  float a=.35+k*.83,s=sin(a),t=cos(a);vec2 q=mat2(t,-s,s,t)*vec2(p.x,p.y/A);float n=texture(uGrain,q*vec2(.55,7.)+k*.37).b,m=texture(uGrain,q*vec2(.22,1.6)+k*.21).g;c*=.80+.26*n+.16*m;
  float r=red(soft(p,.005));r=smoothstep(.40,.60,r);c=mix(c,vec3(.74,.045,.045)*(.72+.30*x/6.+.14*n),r);
  c*=mix(1.,.42,smoothstep(1.5,.3,e)*(1.-r));return c*1.05;}
// the first half of it: soft and clear, and what is red stays red. Words and frames can be put around it before it is cut
vec3 half_(vec2 p){return mix(vec3(pow(tone(p),1./.86)),vec3(.8,.03,.03),smoothstep(.40,.60,red(soft(p,.005))));}
void main(){vec3 c=uHow.x>4.5?half_(v):uHow.x<.5?warm(src(v)):uHow.x<1.5?old(v):uHow.x<2.5?only(v):uHow.x<3.5?dots(v):wood(v);o=vec4(clamp(c,0.,1.),1.);}`;
export type Part = readonly [number, number, number, number];
/** the darkest and the brightest of a picture (three of a hundred dots may be beyond them), and how much its bright half has to be darkened
    so that two faces in front of a flash are made of more than one kind of wood */
export type Levels = [lo: number, hi: number, bend: number];
const tiny = document.createElement("canvas"); tiny.width = tiny.height = 40;
export function levels(im: CanvasImageSource): Levels { try { const g = tiny.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data, l: number[] = []; for (let i = 0; i < d.length; i += 4) l.push((d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722) / 255); const s = [...l].sort((a, b) => a - b), a = s[Math.floor(s.length * .03)], b = s[Math.floor(s.length * .97)], lo = Math.min(.34, a), hi = Math.max(a + .30, Math.min(1, b)); let m = 0, n = 0; l.forEach((q, i) => { const x = i % 40, y = Math.floor(i / 40), v = (q - lo) / (hi - lo); if (x > 5 && x < 35 && y > 3 && y < 32 && v > .34) { m += Math.min(1, v); n++; } }); const mean = n ? m / n : .6; return [lo, hi, Math.min(1.25, Math.max(.8, Math.log(.6) / Math.log(Math.min(.97, mean))))]; } catch { return [0, 1, .86]; } }
export class Looks {
  private readonly u = { uSrc: { value: null as Texture | null }, uGrain: { value: null as Texture | null }, uPart: { value: new Vector4(0, 0, 1, 1) }, uHow: { value: new Vector4(0, 0, .75, 0) }, uFine: { value: new Vector4(60, 800, 0, 1) }, uSoft: { value: new Vector2(.0062, .86) } }; private readonly scene = new Scene(); private readonly cam = new OrthographicCamera(); private rt: WebGLRenderTarget | null = null; /** for the camera: it changes slowly */ readonly lev = new Vector3(0, 1, .86);
  constructor(readonly gl: WebGLRenderer, grain: Texture) { this.u.uGrain.value = grain; const m = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: 0, uniforms: this.u as never, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FRAG })); m.frustumCulled = false; this.scene.add(m); }
  private target(w: number, h: number) { const t = new WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }); t.texture.colorSpace = NoColorSpace; return t; }
  private draw(to: WebGLRenderTarget, src: Texture, part: Part, flip: boolean, look: number, t: number, many: number, lo: number, hi: number, bend: number, soft = .0062) { const { gl, u } = this, was = gl.getRenderTarget(), auto = gl.autoClear; u.uSrc.value = src; u.uPart.value.set(...part); u.uHow.value.set(look, t, to.width / to.height, flip ? 1 : 0); u.uFine.value.set(many, to.width, lo, hi); u.uSoft.value.set(soft, bend); gl.autoClear = false; gl.setRenderTarget(to); gl.render(this.scene, this.cam); gl.setRenderTarget(was); gl.autoClear = auto; u.uSrc.value = null; }
  /** once per picture of the camera. ratio: width by height. It is always the same texture that comes back */
  live(src: Texture, part: Part, flip: boolean, look: number, t: number, ratio: number): Texture { const w = ratio < 1 ? 840 : 1120, h = Math.round(w / ratio); if (!this.rt) this.rt = this.target(w, h); else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.draw(this.rt, src, part, flip, look, t, ratio < 1 ? 84 : 112, this.lev.x, this.lev.y, this.lev.z); return this.rt.texture; }
  /** the same as a picture that stays. many: how many printed dots fit next to each other */
  still(src: Texture, w: number, h: number, look: number, many: number, lev: Readonly<Levels>, soft?: number): HTMLCanvasElement {
    const rt = this.target(w, h), px = new Uint8Array(w * h * 4); this.draw(rt, src, [0, 0, 1, 1], false, look, 2, many, ...lev, soft); this.gl.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!, im = g.createImageData(w, h), row = w * 4; for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * row, (h - y) * row), y * row); g.putImageData(im, 0, 0); return c;
  }
}
