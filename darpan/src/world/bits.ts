import { BufferAttribute, DynamicDrawUsage, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, RawShaderMaterial, RGBAFormat, Scene, Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
import { HEAD } from "../engine/glsl";
import { random } from "../lib/random";

/* What lies in the chamber of a kaleidoscope: pieces of glass bangles, beads, sequins, little round mirrors. They really fall:
   the chamber turns, takes them along at its wall, and lets go of them at the top. The chamber has the radius 1. */
type Bit = { x: number; y: number; u: number; v: number; a: number; w: number; /** how much room it needs */ r: number };
/** ruby, emerald, cobalt, amber, pink, peacock, violet, clear */
const INK = [[.98, .020, .050], [.010, .62, .165], [.030, .115, .95], [1, .46, .030], [1, .10, .40], [.010, .52, .62], [.42, .05, .85], [.92, .90, .84]];
const FRAG = /* glsl */ `${HEAD}in vec2 v;flat in vec4 vF;flat in vec4 vL;flat in vec3 vInk;in vec2 vP;out vec4 o;uniform vec4 uLamp; // where the light is, how strong, the time
float arc(vec2 p,vec2 sc,float R){p.x=abs(p.x);return sc.y*p.x>sc.x*p.y?length(p-sc*R):abs(length(p)-R);}
void main(){
  int k=int(vF.x+.5);vec2 q=v;float px=max(fwidth(q.x),1e-4)*1.2;vec2 L=uLamp.xy-vP;float far=length(L),B=(.20+1.5*exp(-far*far*1.7))*uLamp.z;vec3 l=normalize(vec3(L,.55)),h=normalize(l+vec3(0.,0.,1.));float c0=cos(vF.w),s0=sin(vF.w);l.xy=vec2(l.x*c0+l.y*s0,-l.x*s0+l.y*c0);h.xy=vec2(h.x*c0+h.y*s0,-h.x*s0+h.y*c0);
  vec3 c=vec3(0.);float a=0.;const vec3 W=vec3(1.,.86,.66);
  if(k==0){ // a piece of a bangle: a bent stick of glass, some of them with gold inside
    float R=vF.y,t=vF.z,w=.35+vL.x*.62;vec2 p=q+vec2(0.,R*.80),sc=vec2(sin(w),cos(w));float d=arc(p,sc,R),u=d/t;a=smoothstep(t+px,t-px,d);vec2 g=length(p)>R?normalize(p):-normalize(p);float z=sqrt(max(0.,1.-u*u));vec3 n=normalize(vec3(g*u,z+.05));float along=atan(p.x,p.y);
    vec3 pass=pow(vInk,vec3(.35+1.15*z));float gold=vL.y>.52?smoothstep(.30,.10,abs(u))*(.55+.45*sin(along*R*190.)):vL.y>.30?smoothstep(.86,.98,sin(along*R*62.+u*2.2)):0.;c=pass*B*(1.05+.7*max(0.,-dot(g*u,l.xy)));c=mix(c,vec3(1.,.62,.20)*B*(.6+1.5*pow(max(0.,dot(n,h)),12.)),gold*.85);
    c+=W*(3.8*pow(max(0.,dot(n,h)),70.)+.10*pow(1.-z,2.))*uLamp.z*(.35+B);a*=.94;}
  else if(k==1){ // a bead with a hole
    float r=length(q)/vF.z;a=smoothstep(1.+px/vF.z,1.-px/vF.z,r);float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q/vF.z,z);vec3 pass=pow(vInk,vec3(.35+1.3*z));c=pass*B*(.7+1.5*max(0.,dot(-n.xy,l.xy)));float hole=smoothstep(.34,.24,length(q-vec2(0.,.06)*vF.z)/vF.z);c*=1.-.72*hole;c+=W*4.*pow(max(0.,dot(n,h)),90.)*uLamp.z*(.4+B);}
  else if(k==2){ // a round mirror, set in gold
    float r=length(q)/vF.z;a=smoothstep(1.+px/vF.z,1.-px/vF.z,r);float rim=smoothstep(.80,.84,r),m=(r-.91)/.09;vec3 n=normalize(vec3(q/max(length(q),1e-4)*m,.55));vec2 e=q/vF.z-h.xy*.9;c=mix(vec3(.10,.10,.095)*B+vec3(1.,.80,.50)*2.6*exp(-dot(e,e)*5.)*uLamp.z*(.3+B),vec3(1.,.64,.24)*(.22*B+2.2*pow(max(0.,dot(n,h)),10.)*uLamp.z),rim);}
  else if(k==3){ // a sequin, pressed like a flower of eight petals
    float r=length(q)/vF.z,f=atan(q.y,q.x),e=.84+.16*cos(f*8.);a=smoothstep(e+px/vF.z,e-px/vF.z,r)*smoothstep(.10,.14,r);vec2 g=vec2(cos(f),sin(f));vec3 n=normalize(vec3(g*(.30*sin(r*9.)+.24*sin(f*8.)*r)+vec2(-g.y,g.x)*.32*sin(f*8.),1.));c=(vInk*.65+.25)*(.12*B+2.4*pow(max(0.,dot(n,h)),16.)*uLamp.z*(.4+B));}
  else{ // a cut stone: a leaf with a ridge along the middle
    vec2 s=vec2(vF.z*.52,vF.z);float R2=(s.x*s.x+s.y*s.y)/(2.*s.x),d=length(vec2(abs(q.x)+R2-s.x,q.y))-R2;d=max(d,abs(q.y)-s.y);a=smoothstep(px,-px,d);float side=sign(q.x),in_=smoothstep(-.42*s.x,-.40*s.x,d);vec3 n=normalize(vec3(mix(vec2(side*.12,0.),vec2(side*.62,q.y/s.y*.42),in_),1.));c=pow(vInk,vec3(.75))*B*(.45+1.2*max(0.,dot(n.xy,-l.xy)+.25))+W*3.2*pow(max(0.,dot(n,h)),46.)*uLamp.z*(.4+B);}
  o=vec4(c,1.)*a;
}`;
export class Bits {
  readonly rt: WebGLRenderTarget; readonly u = { uLamp: { value: new Vector4(.2, -.4, 1, 0) } }; /** how far the chamber has been turned */ turn = 0;
  private list: Bit[] = []; private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private at: InstancedBufferAttribute; private rest = 0; private was = 0; /** how loud they fall right now */ stir = 0;
  constructor(size: number, readonly n = 40, seed = 3) {
    this.rt = new WebGLRenderTarget(size, size, { type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); const rnd = random(seed), form = new Float32Array(n * 4), luck = new Float32Array(n * 4), ink = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const kind = i < n * .46 ? 0 : i < n * .66 ? 1 : i < n * .76 ? 2 : i < n * .86 ? 3 : 4, big = rnd(), size = kind === 0 ? .052 + .030 * big : kind === 1 ? .070 + .05 * big : kind === 2 ? .10 + .05 * big : kind === 3 ? .08 + .06 * big : .13 + .08 * big, R = .34 + .36 * rnd(), w = .35 + rnd() * .62, room = kind === 0 ? Math.sin(w) * R * .72 : kind === 4 ? size * .72 : size * .96; form.set([kind, R, size, 0], i * 4); luck.set([(w - .35) / .62, rnd(), rnd(), rnd()], i * 4); ink.set(INK[Math.floor(rnd() * (kind === 3 ? 4 : INK.length))], i * 3); const f = rnd() * 6.283, d = Math.sqrt(rnd()) * .8; this.list.push({ x: Math.cos(f) * d, y: Math.sin(f) * d, u: 0, v: 0, a: rnd() * 6.283, w: 0, r: room }); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; this.at = new InstancedBufferAttribute(new Float32Array(n * 3), 3); this.at.setUsage(DynamicDrawUsage); g.setAttribute("iAt", this.at); g.setAttribute("iForm", new InstancedBufferAttribute(form, 4)); g.setAttribute("iLuck", new InstancedBufferAttribute(luck, 4)); g.setAttribute("iInk", new InstancedBufferAttribute(ink, 3));
    const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u as never, depthTest: false, depthWrite: false, transparent: true, blending: 5, blendSrc: 201, blendDst: 205, blendEquation: 100, vertexShader: `${HEAD}in vec3 position,iAt,iInk;in vec4 iForm,iLuck;out vec2 v,vP;flat out vec4 vF,vL;flat out vec3 vInk;void main(){float r=iForm.x<.5?sin(.35+iLuck.x*.62)*iForm.y+iForm.z*1.4:iForm.z*1.1;v=position.xy*r;vF=vec4(iForm.xyz,iAt.z);vL=iLuck;vInk=iInk;float c=cos(iAt.z),s=sin(iAt.z);vP=iAt.xy+vec2(c*v.x-s*v.y,s*v.x+c*v.y);gl_Position=vec4(vP,0.,1.);}`, fragmentShader: FRAG })); m.frustumCulled = false; this.scene.add(m); for (let i = 0; i < 240; i++) this.step(1 / 60, .6);
  }
  /** a tap: everything jumps */
  shake(k = 1) { for (const b of this.list) { b.u += (Math.random() - .5) * 3.4 * k; b.v += (Math.random() * .9 + .2) * 2.4 * k; b.w += (Math.random() - .5) * 14 * k; } }
  private step(h: number, spin: number) {
    const L = this.list, n = L.length; let stir = 0; for (const b of L) { b.v -= 2.9 * h; const slow = Math.exp(-h * 1.1); b.u *= slow; b.v *= slow; b.w *= Math.exp(-h * 1.6); b.x += b.u * h; b.y += b.v * h; b.a += b.w * h; }
    for (let i = 0; i < n; i++) { const a = L[i]; for (let j = i + 1; j < n; j++) { const b = L[j], dx = b.x - a.x, dy = b.y - a.y, r = (a.r + b.r) * .80, d2 = dx * dx + dy * dy; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, deep = (r - d) * .34; a.x -= nx * deep; a.y -= ny * deep; b.x += nx * deep; b.y += ny * deep; const v = (b.u - a.u) * nx + (b.v - a.v) * ny; if (v < 0) { const q = -v * .58; a.u -= nx * q; a.v -= ny * q; b.u += nx * q; b.v += ny * q; const t = -(b.u - a.u) * ny + (b.v - a.v) * nx; a.w += t * .9; b.w += t * .9; stir += q; } }
      const d = Math.hypot(a.x, a.y), most = 1 - a.r * .74; if (d > most) { const nx = a.x / d, ny = a.y / d; a.x = nx * most; a.y = ny * most; const v = a.u * nx + a.v * ny; if (v > 0) { a.u -= nx * v * 1.22; a.v -= ny * v * 1.22; stir += v * .6; } /* the wall takes it along */ const go = spin * most - (-a.u * ny + a.v * nx), k = 1 - Math.exp(-h * 11); a.u += -ny * go * k; a.v += nx * go * k; a.w += (spin * 1.6 - a.w) * k * .5; } }
    this.stir = Math.max(this.stir * Math.exp(-h * 5), Math.min(1, stir * .16));
  }
  /** time goes by. turn: how far the chamber is turned now */
  tick(dt: number, turn: number) { const spin = dt > 0 ? Math.max(-7, Math.min(7, (turn - this.was) / Math.max(dt, .008))) : 0; this.was = turn; this.turn = turn; this.rest = Math.min(.05, this.rest + dt); while (this.rest >= 1 / 120) { this.step(1 / 120, spin); this.rest -= 1 / 120; } }
  jump(turn: number) { this.was = this.turn = turn; }
  draw(gl: WebGLRenderer) { const a = this.at; this.list.forEach((b, i) => a.setXYZ(i, b.x, b.y, b.a)); a.needsUpdate = true; const was = gl.getRenderTarget(); gl.setRenderTarget(this.rt); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(this.scene, this.cam); gl.setClearColor(0x000000, 1); gl.setRenderTarget(was); }
}
