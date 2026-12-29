import { GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, Scene, Vector3, Vector4, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import type { PerspectiveCamera } from "three";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { clamp, smooth } from "../story/track";

/* The night outside. The moon is a mirror, too: a light that is sent up from one window comes down at the other one. */
const FRAG = /* glsl */ `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uGrain,uMoon;
uniform vec3 uEye,uX,uY,uZ;uniform vec4 uSee;     // half its height, width by height, moved by
uniform vec4 uMoonAt;                             // where it stands (radians), how large, how bright
uniform vec4 uHow;                                // the time, how much light there is, how far the message has come (0 to 2), how strong it is
uniform vec4 uHomes,uLit;                         // two houses on the other side; how bright their windows are, the moon when the message arrives
uniform vec4 uRip[3];
uniform sampler2D uWords;uniform vec4 uSay,uTell; // where the words stand (radians) and half how wide and how high they are; how bright, how far they are written, how much they flicker
float line(float a,float s){return texture(uGrain,vec2(a*.31+s,s*.37+.11)).r;}
float beam(vec2 q,vec2 a,vec2 b,float s){vec2 d=b-a;float l=dot(d,d),u=clamp(dot(q-a,d)/l,0.,1.),w=length(q-a-d*u);float head=exp(-sq((u-s)*sqrt(l)/.010)),trail=step(u,s)*exp(-(s-u)*3.2)*.42;return(head*exp(-w*w/2.4e-5)*2.6+trail*exp(-w*w/2.0e-6)+(head*.7+trail*.25)*exp(-w/.010)*.30);}
vec3 sky(vec3 r,float near){
  float az=atan(r.x,-r.z),el=asin(clamp(r.y,-1.,1.));vec2 q=vec2(az,el),fl=r.xy/max(.05,-r.z),m=fl-vec2(tan(uMoonAt.x),tan(uMoonAt.y)/cos(uMoonAt.x));float g=length(m),d=g/uMoonAt.z;
  vec3 c=mix(vec3(.026,.043,.082),vec3(.0040,.0076,.0200),pow(sat(el*1.35),.55));
  if(near>.5&&el>.02){vec2 s=q*95.,id=floor(s);float h=hash(id+3.);if(h>.90){vec2 at=vec2(hash(id+11.),hash(id+27.))*.7+.15;float w=length(fract(s)-at),k=(h-.90)*10.;c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.68),hash(id+5.))*exp(-w*w*170.)*k*k*(.75+.25*sin(uHow.x*(1.+3.*k)+h*80.))*.55*(1.-exp(-g*9.));}}
  c+=vec3(.36,.45,.60)*(.050*exp(-g*3.6)+.20*exp(-g*13.))+vec3(.75,.74,.68)*.30*exp(-max(0.,d-1.)*uMoonAt.z*42.);
  if(d<1.02){vec3 t=pow(texture(uMoon,m/uMoonAt.z*.4854+.5).rgb,vec3(2.0));c=mix(c,t*vec3(1.02,.99,.92)*uMoonAt.w*(1.+uLit.z*1.6),smoothstep(1.,.985,d));}
  // thin clouds; those next to the moon carry its light
  vec2 w=r.xz/max(.05,r.y+.16);vec4 n=texture(uGrain,w*vec2(.040,.075)+vec2(uHow.x*.0011,0.)),n2=texture(uGrain,w*vec2(.12,.21)+n.gb*.10+vec2(uHow.x*.0020,.3));float cl=smoothstep(.47,.98,n.r*.66+n2.g*.42)*smoothstep(.01,.10,el);
  c=mix(c,c*.42+vec3(.40,.49,.64)*(.030+.34*exp(-g*4.8)+.95*exp(-g*17.)),cl*.80);
  // what somebody has sent over the moon
  if(uTell.x>.001){vec2 k=(fl-uSay.xy)/uSay.zw;if(max(abs(k.x),abs(k.y))<1.){vec2 uv=k*.5+.5;vec4 w=near>.5?texture(uWords,uv):textureLod(uWords,uv,1.6),far_=textureLod(uWords,uv,5.);float go=uTell.y*1.08-w.g,on=smoothstep(0.,.03,go),late=smoothstep(-.03,.20,uTell.y*1.12-textureLod(uWords,uv,4.2).g),fresh=exp(-max(0.,go)*13.);float edge=smoothstep(1.,.86,max(abs(k.x),abs(k.y)));c+=(vec3(1.,.83,.56)*w.r*on*(1.25+3.*fresh)*(.92+.08*sin(uHow.x*2.3+k.x*9.))+vec3(1.,.55,.20)*(w.b*w.b*.62+w.b*.10+far_.b*.09)*late*(1.+1.4*fresh))*uTell.x*edge;}}
  // hills, one behind the other, with mist between them
  float px=.0012+(1.-near)*.004,h3=.085+.050*line(az*.9,.71),h2=.044+.056*line(az*1.5,.23),h1=.011+.034*line(az*2.3,.47)+.006*texture(uGrain,vec2(az*9.,.2)).a+.0035*texture(uGrain,vec2(az*47.,.6)).a;
  vec3 mist=vec3(.070,.095,.140)*(.55+1.4*exp(-abs(az-uMoonAt.x)*2.2));c=mix(c,mix(vec3(.021,.033,.057),mist,exp(-max(0.,el)*34.)*.75),smoothstep(h3+px,h3-px,el));c=mix(c,mix(vec3(.0105,.0175,.0310),mist,exp(-max(0.,el)*62.)*.62),smoothstep(h2+px,h2-px,el));c=mix(c,vec3(.0030,.0046,.0085)+mist*.10*exp(-max(0.,el)*190.),smoothstep(h1+px,h1-px,el));
  // two houses
  for(int i=0;i<2;i++){vec2 a=i==0?uHomes.xy:uHomes.zw,p=(q-a)/.0165;float k=i==0?uLit.x:uLit.y,sd=max(abs(p.x)-1.,abs(p.y-.62)-.62),roof=max(abs(p.x)*.62+(p.y-1.22)-.80,1.18-p.y);float in_=smoothstep(.07,-.07,min(sd,roof));c=mix(c,vec3(.0018,.0026,.0045),in_*step(-.2,p.y));vec2 s=abs(p-vec2(-.18,.66))-vec2(.25,.30);float win=smoothstep(.06,-.06,max(s.x,s.y)),bar=smoothstep(.03,.07,min(abs(p.x+.18),abs(p.y-.70)));c+=vec3(1.,.50,.15)*k*(win*(.35+.65*bar)*4.2+.42*exp(-length(p-vec2(-.18,.66))*1.15)+.05*exp(-length(p)*.32));}
  if(uHow.w>.001){vec2 a=uHomes.xy+vec2(-.003,.011),b=uHomes.zw+vec2(-.003,.011),t=uMoonAt.xy;float s=uHow.z;vec3 k=vec3(1.,.72,.38)*uHow.w;c+=k*beam(q,a,t,min(s,1.))*(1.-smoothstep(1.05,1.8,s))*step(uMoonAt.z*.96,g);if(s>1.)c+=k*beam(q,t,b,min(s-1.,1.))*step(uMoonAt.z*.96,g);}
  return c;
}
void main(){
  vec2 p=vec2((v.x-uSee.z)*uSee.x*uSee.y,(v.y-uSee.w)*uSee.x);vec3 r=normalize(uX*p.x+uY*p.y-uZ),c;float t=uHow.x;
  if(r.y>-.0004)c=sky(r,1.);
  else{
    float far=uEye.y/-r.y;vec2 w=uEye.xz+r.xz*far;float calm=1./(1.+far*.035);
    vec4 a=texture(uGrain,w*vec2(.21,.33)+t*vec2(.012,.020)),b=texture(uGrain,w*vec2(.62,.93)+t*vec2(-.031,.036)+a.rg*.10),e=texture(uGrain,w*vec2(1.9,2.7)+t*vec2(.05,-.08));vec2 s=((a.rg-.5)*.052+(b.gb-.5)*.050+(e.rg-.5)*.036*calm)*mix(1.,.30,1.-calm);
    for(int i=0;i<3;i++){float k=t-uRip[i].z;if(uRip[i].w<.5||k<0.||k>5.)continue;vec2 d=w-uRip[i].xy;float l=length(d),x=l-k*.62;s+=d/max(l,.02)*sin(x*26.)*exp(-x*x*22.)*.20*exp(-k*.75)/(1.+l*.8);}
    vec3 n=normalize(vec3(s.x,1.,s.y)),f=reflect(r,n);f.y=abs(f.y)+.0008;f=normalize(f);float F=.02+.98*pow(1.-sat(dot(-r,n)),5.);c=sky(f,0.)*(F*.96)+vec3(.0012,.0030,.0062);
    // the moon on the water: every small wave that is tilted just right shows it
    vec3 md=vec3(sin(uMoonAt.x)*cos(uMoonAt.y),sin(uMoonAt.y),-cos(uMoonAt.x)*cos(uMoonAt.y)),h=normalize(md-r);vec2 q=h.xz/h.y-s*1.6;float sg=.030+.055*(1.-calm),lobe=exp(-(q.x*q.x*1.9+q.y*q.y*.8)/(2.*sg*sg));vec2 cell=w*vec2(9.,5.5)/(1.+far*.05),id=floor(cell);float tw=pow(hash(id+floor(t*3.+hash(id)*7.)*13.),5.);c+=vec3(.92,.93,.90)*uMoonAt.w*lobe*(.030+.60*tw*(e.b*1.3))*(.35+.65*F)*(1.+uLit.z*1.5);
    c=mix(c,vec3(.070,.095,.140)*.55,smoothstep(60.,700.,far)*.5);}
  o=vec4(c*uHow.y,0.);
}`;
/** what is left of a flame: a red point on the wick, and smoke that curls */
const SMOKE = /* glsl */ `${HEAD}in vec2 v;out vec4 o;uniform sampler2D uGrain;uniform vec4 uPuff; // the time, how much smoke, how much the wick still glows, how far it has risen
void main(){float y=(v.y*.5+.5)*1.08-.08,x=v.x*.42,t=uPuff.x;float c=0.;for(int i=0;i<3;i++){float k=float(i),a=y*(5.+k*1.6)-t*(1.15+k*.2)+k*2.1,s=.030*y+.165*y*y;float x0=s*(sin(a)+.55*sin(a*1.9+k))+.05*y*sin(t*.31+k),w=.0065+.052*y*y+.012*y;vec4 n=texture(uGrain,vec2(x*1.1+k*.3,y*.9-t*.12+k*.2));float d=(x-x0+(n.r-.5)*.09*y)/w;c+=exp(-d*d)*(.42+.9*n.g)/(1.+y*3.6)*(1.-.22*k);}
  c*=smoothstep(uPuff.w,uPuff.w-.25,y)*smoothstep(0.,.03,y)*smoothstep(1.,.55,y);float e=length(vec2(x,(y-.004)*1.35));vec3 k=vec3(.42,.52,.70)*c*uPuff.y*.34+vec3(1.,.20,.02)*uPuff.z*(3.*exp(-e*e*9000.)+.10*exp(-e*e*500.));o=vec4(k,0.);}`;
export class Moon implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [3, 3, 3, 0]; /** where the moon stands and how large it is */ readonly at = new Vector4(0, .30, .066, 1.25); private sent = -9; private rip = 0; private readonly smoke: Mesh;
  readonly u = { uGrain: { value: null as Texture | null }, uMoon: { value: null as Texture | null }, uEye: { value: new Vector3(0, 1.7, 0) }, uX: { value: new Vector3(1, 0, 0) }, uY: { value: new Vector3(0, 1, 0) }, uZ: { value: new Vector3(0, 0, 1) }, uSee: { value: new Vector4() }, uMoonAt: { value: this.at }, uHow: { value: new Vector4(0, 1, 0, 0) }, uHomes: { value: new Vector4(-.12, .012, .13, .013) }, uLit: { value: new Vector4(0, 0, 0, 0) }, uRip: { value: [0, 1, 2].map(() => new Vector4(0, 0, 0, 0)) }, uWords: { value: null as Texture | null }, uSay: { value: new Vector4(0, .2, .1, .05) }, uTell: { value: new Vector4(0, 0, 0, 0) } };
  readonly puff = { uGrain: this.u.uGrain, uPuff: { value: new Vector4() } }; /** the scroll sends one message by itself */ auto = 0; /** seen from the middle of the screen */ glow = 1; /** what is still there of the way it has come */ trail = 1;
  constructor(readonly eye: Eye, grain: Texture, moon: Texture) {
    this.u.uGrain.value = grain; this.u.uMoon.value = moon; const flat = "in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}"; const q = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u as never, depthWrite: false, vertexShader: flat, fragmentShader: FRAG })); q.frustumCulled = false; q.renderOrder = -5; this.scene.add(q);
    this.smoke = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.puff as never, transparent: true, depthWrite: false, depthTest: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 201, vertexShader: "in vec3 position;uniform mat4 projectionMatrix,modelViewMatrix;out vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: SMOKE })); this.smoke.frustumCulled = false; this.smoke.renderOrder = 9; this.scene.add(this.smoke);
  }
  /** she touches the moon: a light goes up from her window and comes down at mine */
  send() { if (this.eye.time - this.sent < 3.2) return false; this.sent = this.eye.time; return true; }
  /** she touches the water */
  ripple(x: number, z: number) { this.u.uRip.value[this.rip++ % 3].set(x, z, this.eye.time, 1); }
  reset() { this.sent = -9; this.trail = 1; this.u.uTell.value.set(0, 0, 0, 0); this.u.uRip.value.forEach((r) => (r.w = 0)); }
  before(_s: Stage, cam: PerspectiveCamera) { const { uEye, uX, uY, uZ, uSee } = this.u, e = cam.matrixWorld.elements; uX.value.set(e[0], e[1], e[2]); uY.value.set(e[4], e[5], e[6]); uZ.value.set(e[8], e[9], e[10]); uEye.value.copy(cam.position); uSee.value.set(Math.tan((cam.fov * Math.PI) / 360), cam.aspect, -cam.projectionMatrix.elements[8], -cam.projectionMatrix.elements[9]); }
  tick(t: number, _dt: number, l: Look) {
    const s = t - this.sent, own = s < 6 ? s : 99, up = clamp(own / 1.25), dn = clamp((own - 1.45) / 1.25), a = own < 90 ? up + dn : this.auto, k = own < 90 ? 1 - smooth(3.2, 4.6, own) : smooth(0, .05, this.auto) * (1 - smooth(1.9, 2.0, this.auto) * .0); this.u.uHow.value.set(t, this.glow, a, this.trail * k * (a > 0 && a < 1.999 ? 1 : Math.max(0, own < 90 ? k : 0)));
    const b = .30 * smooth(.6, 1, this.glow), first = smooth(0, .06, a) * k, last = smooth(1.94, 2, a) * (own < 90 ? 1 - smooth(4.2, 6, own) : 1); this.u.uLit.value.set(b + 1.1 * first, b + 1.3 * last, Math.exp(-(((a - 1) / .10) ** 2)) * k, 0);
    const c = this.eye.cam, size = this.eye.carry.size * 4.6 * ((2 * Math.tan((c.fov * Math.PI) / 360) * l.deep) / this.eye.stage.cssH); this.smoke.visible = this.puff.uPuff.value.y > .002 || this.puff.uPuff.value.z > .002; this.puff.uPuff.value.x = t; this.smoke.position.copy(this.eye.fire); this.smoke.quaternion.copy(c.quaternion); this.smoke.scale.set(size * .42, size / 2, 1); this.smoke.position.addScaledVector(this.u.uY.value, size * .46);
  }
}
