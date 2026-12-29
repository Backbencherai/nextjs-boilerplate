import { BufferAttribute, DynamicDrawUsage, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
import { HEAD } from "../engine/glsl";
import { random } from "../lib/random";

/* What lies in the chamber of a kaleidoscope: pieces of glass bangles, beads, sequins, little round mirrors. They really fall:
   the chamber turns, takes them along at its wall, and lets go of them at the top. The chamber has the radius 1. */
type Bit = { x: number; y: number; u: number; v: number; a: number; w: number; /** how much room it needs */ r: number };
/** ruby, emerald, cobalt, amber, pink, peacock, violet, clear: what each glass lets through */
const INK = [[.86, .012, .030], [.012, .50, .125], [.030, .085, .78], [.96, .40, .030], [.90, .060, .26], [.012, .44, .52], [.34, .045, .66], [.90, .88, .80]];
/* Glass is drawn twice: first what it takes away from the light behind it, then what shines on it. Mirrors, sequins and
   everything made of metal lie on top. */
const FRAG = /* glsl */ `${HEAD}in vec2 v;flat in vec4 vF;flat in vec4 vL;flat in vec3 vInk;in vec2 vP;out vec4 o;uniform vec4 uLamp;uniform float uPass; // where the light is, how strong, the time
void main(){
  int k=int(vF.x+.5);bool glassy=k==0||k==1||k==4||k==5;if(glassy!=(uPass<1.5))discard;
  vec2 q=v;float px=max(fwidth(q.x),1e-4)*1.1;vec2 L=uLamp.xy-vP;float far=length(L),B=(.10+1.25*exp(-far*far*2.6))*uLamp.z;vec3 l=normalize(vec3(L,.42)),h=normalize(l+vec3(0.,0.,1.));float c0=cos(vF.w),s0=sin(vF.w);l.xy=vec2(l.x*c0+l.y*s0,-l.x*s0+l.y*c0);h.xy=vec2(h.x*c0+h.y*s0,-h.x*s0+h.y*c0);
  vec3 c=vec3(0.),pass=vec3(1.);float a=0.;const vec3 W=vec3(1.,.84,.60);
  if(k==0){ // a piece of a bangle: a bent stick of glass, cut into facets, some of them with a gold line; both ends are broken
    float R=vF.y,t=vF.z,w=.35+vL.x*.62;vec2 p=q+vec2(0.,R*.80);float ang=atan(p.x,p.y),rr=length(p),u=(rr-R)/t,tip=(abs(ang)-w)*R-t*.5*sin(u*2.6+vL.w*9.)*sign(ang)*.6;a=smoothstep(1.+px/t,1.-px/t,abs(u))*smoothstep(px,-px,tip);
    vec2 g=p/max(rr,1e-4),tg=vec2(g.y,-g.x);float N=floor(R/t*(vL.z>.5?1.5:2.4)),f=ang*N,id=floor(f),in_=fract(f)-.5,z=sqrt(max(0.,1.-u*u));bool cut=vL.z>.34;
    vec3 n=normalize(vec3(g*u*.95+tg*(cut?in_*1.25+(hash(vec2(id,vL.w*77.))-.5)*.25:0.),z+.10));if(cut&&abs(u)>.42){n=normalize(vec3(g*sign(u)*.95+tg*in_*(-.9),.62));}
    float deep=.55+1.1*z;pass=pow(vInk+.012,vec3(deep));float focus=pow(sat(.5-.5*dot(g*u,normalize(l.xy+1e-4))*1.15),2.6);c=pow(vInk,vec3(.72))*B*(.10+1.55*focus)*(cut?.72+.56*hash(vec2(id,vL.w*31.)):1.);
    float gold=vL.y>.62?smoothstep(.20,.10,abs(u+.02*sin(ang*40.))):vL.y>.40?smoothstep(.62,.80,sin(ang*R*70.))*smoothstep(.75,.55,abs(u)):0.;vec3 au=vec3(1.,.56,.17)*(.16*B+2.2*B*pow(sat(dot(n,h)),18.));pass=mix(pass,vec3(.02),gold*.9);c=mix(c,au,gold*.92);
    float edge=smoothstep(-t*.55,0.,tip);c+=pow(vInk,vec3(.5))*edge*B*.8;c+=W*(7.*pow(sat(dot(n,h)),190.)+.55*pow(sat(dot(n,h)),26.))*uLamp.z*(.22+B);c+=vec3(.5,.38,.25)*.05*pow(1.-z,3.)*uLamp.z;}
  else if(k==1){ // a bead with a hole
    float r=length(q)/vF.z;a=smoothstep(1.+px/vF.z,1.-px/vF.z,r);float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q/vF.z,z);pass=pow(vInk+.012,vec3(.5+1.5*z));float far_=length(q/vF.z+normalize(l.xy+1e-4)*.52);c=pow(vInk,vec3(.68))*B*(.09+1.9*exp(-far_*far_*5.));float hole=smoothstep(.30,.22,length(q-vec2(0.,.06)*vF.z)/vF.z),ring=smoothstep(.10,.0,abs(length(q-vec2(0.,.06)*vF.z)/vF.z-.27));pass=mix(pass,vec3(.75),hole*.7);c=c*(1.-.7*hole)+pow(vInk,vec3(.5))*ring*B*.35;c+=W*(9.*pow(sat(dot(n,h)),260.)+.35*pow(sat(dot(n,h)),20.))*uLamp.z*(.22+B);}
  else if(k==2){ // a round mirror, set in gold: there is her flame in it
    float r=length(q)/vF.z;a=smoothstep(1.+px/vF.z,1.-px/vF.z,r);float rim=smoothstep(.80,.84,r),m=(r-.91)/.09,f=atan(q.y,q.x);vec3 n=normalize(vec3(q/max(length(q),1e-4)*m+.35*vec2(cos(f*26.),sin(f*26.))*.6,.62));vec2 e=q/vF.z-l.xy*.62;e*=mat2(c0,-s0,s0,c0);e.y*=.42;c=mix(vec3(.16,.15,.14)*B*(1.05+.8*dot(q/vF.z,l.xy))+vec3(.045,.030,.020)*uLamp.z+vec3(1.,.70,.34)*(8.*exp(-dot(e,e)*150.)+1.1*exp(-dot(e,e)*7.))*uLamp.z*(.3+B),vec3(1.,.55,.16)*(.09*B+2.4*pow(sat(dot(n,h)),14.)*uLamp.z*(.15+B)),rim);}
  else if(k==3){ // a sequin, pressed like a flower of eight petals
    float r=length(q)/vF.z,f=atan(q.y,q.x),e=.84+.16*cos(f*8.);a=smoothstep(e+px/vF.z,e-px/vF.z,r)*smoothstep(.10,.14,r);vec2 g=vec2(cos(f),sin(f));vec3 n=normalize(vec3(g*(.34*sin(r*9.)+.24*sin(f*8.)*r)+vec2(-g.y,g.x)*.40*sin(f*8.),1.));vec3 ink=mix(vec3(1.,.58,.20),vInk,.25);c=ink*(.055*B+3.2*pow(sat(dot(n,h)),30.)*uLamp.z*(.16+B));}
  else{ // a cut stone: a leaf with a table in the middle and facets around it
    vec2 s=vec2(vF.z*.52,vF.z);float R2=(s.x*s.x+s.y*s.y)/(2.*s.x),d=length(vec2(abs(q.x)+R2-s.x,q.y))-R2;d=max(d,abs(q.y)-s.y);a=smoothstep(px,-px,d);float side=sign(q.x),in_=smoothstep(-.44*s.x,-.41*s.x,d),row=floor((q.y/s.y+1.)*3.),tilt=(hash(vec2(row,side+vL.w*9.))-.5);vec3 n=normalize(vec3(mix(vec2(.06*side,tilt*.2),vec2(side*.72,q.y/s.y*.5+tilt*.7),in_),1.)),n2=normalize(vec3(n.xy*vec2(-1.3,1.1)+tilt*.5,1.));
    pass=pow(vInk+.012,vec3(1.3-.5*in_));c=pow(vInk,vec3(.62))*B*(.10+1.7*pow(sat(dot(n2,h)),5.))+W*6.*pow(sat(dot(n,h)),120.)*uLamp.z*(.22+B);}
  if(k==5){ // a flat pane, broken: whatever lies behind it takes on its colour
    float d=-9.;vec2 nn=vec2(0.);for(int i=0;i<6;i++){float f=float(i)*1.0472+(hash(vec2(float(i),vL.w*53.))-.5)*.75;vec2 g=vec2(cos(f),sin(f));float e=dot(q,g)-vF.z*(.55+.45*hash(vec2(float(i)+7.,vL.w*41.)));if(e>d){d=e;nn=g;}}
    a=smoothstep(px,-px,d);float edge=smoothstep(-.030,-.006,d),wave=.5+.5*sin(q.x*21.+vL.x*9.+sin(q.y*17.)*1.4);pass=pow(vInk+.02,vec3(.42+.10*wave+.5*edge));c=pow(vInk,vec3(.6))*B*(.035+edge*(.10+1.15*pow(sat(.5-.5*dot(nn,normalize(l.xy+1e-4))),3.)))+W*edge*1.6*pow(sat(dot(normalize(vec3(nn,.8)),h)),40.)*uLamp.z*(.2+B);}
  if(uPass<.5)o=vec4(mix(vec3(1.),pass,a),1.);else o=vec4(c,1.)*a;
}`;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));
export class Bits {
  readonly rt: WebGLRenderTarget; readonly u = { uLamp: { value: new Vector4(.2, -.4, 1, 0) } }; /** how far the chamber has been turned */ turn = 0; /** nothing falls: the pattern stays as it is */ still = false;
  private list: Bit[] = []; private scene = new Scene(); private back: Mesh; private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private at: InstancedBufferAttribute; private rest = 0; private was = 0; /** how loud they fall right now */ stir = 0;
  constructor(size: number, readonly n = 72, seed = 3) {
    this.rt = new WebGLRenderTarget(size, size, { samples: 0, type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); const rnd = random(seed), form = new Float32Array(n * 4), luck = new Float32Array(n * 4), ink = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const kind = i < 13 ? 5 : i < n * .60 ? 0 : i < n * .77 ? 1 : i < n * .83 ? 2 : i < n * .91 ? 3 : 4, big = rnd(), size = kind === 0 ? .026 + .020 * big : kind === 1 ? .034 + .036 * big : kind === 2 ? .085 + .045 * big : kind === 3 ? .055 + .045 * big : kind === 4 ? .10 + .07 * big : .26 + .16 * big, R = .34 + .36 * rnd(), w = .35 + rnd() * .62, room = kind === 0 ? Math.sin(w) * R * .72 : kind === 4 ? size * .72 : kind === 5 ? size * .42 : size * .96; form.set([kind, R, size, 0], i * 4); luck.set([(w - .35) / .62, rnd(), rnd(), rnd()], i * 4); ink.set(INK[kind === 5 ? [0, 2, 1, 3, 4, 0, 5, 2, 0, 3, 6, 1, 4][i] : Math.floor(rnd() * (kind === 3 ? 4 : INK.length))], i * 3); const f = rnd() * 6.283, d = Math.sqrt(rnd()) * .8; this.list.push({ x: Math.cos(f) * d, y: Math.sin(f) * d, u: 0, v: 0, a: rnd() * 6.283, w: 0, r: room }); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; this.at = new InstancedBufferAttribute(new Float32Array(n * 3), 3); this.at.setUsage(DynamicDrawUsage); g.setAttribute("iAt", this.at); g.setAttribute("iForm", new InstancedBufferAttribute(form, 4)); g.setAttribute("iLuck", new InstancedBufferAttribute(luck, 4)); g.setAttribute("iInk", new InstancedBufferAttribute(ink, 3));
    [[200, 202], [201, 201], [201, 205]].forEach(([src, dst], pass) => { const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...this.u, uPass: { value: pass } } as never, depthTest: false, depthWrite: false, transparent: true, blending: 5, blendSrc: src as never, blendDst: dst as never, blendEquation: 100, vertexShader: `${HEAD}in vec3 position,iAt,iInk;in vec4 iForm,iLuck;out vec2 v,vP;flat out vec4 vF,vL;flat out vec3 vInk;void main(){float r=iForm.x<.5?sin(.35+iLuck.x*.62)*iForm.y+iForm.z*1.6:iForm.z*1.1;v=position.xy*r;vF=vec4(iForm.xyz,iAt.z);vL=iLuck;vInk=iInk;float c=cos(iAt.z),s=sin(iAt.z);vP=iAt.xy+vec2(c*v.x-s*v.y,s*v.x+c*v.y);gl_Position=vec4(vP,0.,1.);}`, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = pass; this.scene.add(m); });
    this.back = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u as never, depthTest: false, depthWrite: false, vertexShader: "in vec3 position;out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `${HEAD}in vec2 vP;out vec4 o;uniform vec4 uLamp;void main(){vec2 e=vP-uLamp.xy;float d=dot(e,e);o=vec4((vec3(.060,.012,.014)+vec3(1.,.50,.17)*(.60*exp(-d*2.1)+1.15*exp(-d*9.)+.05))*uLamp.z,1.);}` })); this.back.frustumCulled = false; this.back.renderOrder = -1; this.scene.add(this.back);
    for (let i = 0; i < 240; i++) this.step(1 / 60, .6);
  }
  /** where every piece lies, three bytes for each of them */
  lies() { const b = new Uint8Array(this.list.length * 3); this.list.forEach((p, i) => { b[i * 3] = Math.round((clamp(p.x) * .5 + .5) * 255); b[i * 3 + 1] = Math.round((clamp(p.y) * .5 + .5) * 255); b[i * 3 + 2] = Math.round((((p.a % 6.2832) + 6.2832) % 6.2832) / 6.2832 * 255); }); return b; }
  /** and exactly like that again */
  lay(b: Uint8Array) { this.list.forEach((p, i) => { if (i * 3 + 2 >= b.length) return; p.x = (b[i * 3] / 255) * 2 - 1; p.y = (b[i * 3 + 1] / 255) * 2 - 1; p.a = (b[i * 3 + 2] / 255) * 6.2832; p.u = p.v = p.w = 0; }); this.rest = 0; this.calm = 9; this.tilt = 0; }
  /** a tap: everything jumps */
  shake(k = 1) { this.wake(); for (const b of this.list) { b.u += (Math.random() - .5) * 3.4 * k; b.v += (Math.random() * .9 + .2) * 2.4 * k; b.w += (Math.random() - .5) * 14 * k; } }
  /** how long nothing has moved them, and how far they have been tilted since they lie still */
  private calm = 0; private tilt = 0; private wake() { this.calm = this.tilt = 0; this.still = false; }
  /** quiet: 1 = they hold on to each other and do not move any more */
  private step(h: number, spin: number, quiet = 0) {
    const L = this.list, n = L.length; let stir = 0; for (const b of L) { b.v -= 2.9 * h * (1 - quiet); const slow = Math.exp(-h * (1.1 + 60 * quiet * quiet)); b.u *= slow; b.v *= slow; b.w *= Math.exp(-h * (1.6 + 60 * quiet * quiet)); b.x += b.u * h; b.y += b.v * h; b.a += b.w * h; }
    for (let i = 0; i < n; i++) { const a = L[i]; for (let j = i + 1; j < n; j++) { const b = L[j], dx = b.x - a.x, dy = b.y - a.y, r = (a.r + b.r) * .80, d2 = dx * dx + dy * dy; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, deep = (r - d) * .34 * (1 - quiet); a.x -= nx * deep; a.y -= ny * deep; b.x += nx * deep; b.y += ny * deep; const v = (b.u - a.u) * nx + (b.v - a.v) * ny; if (v < 0) { const q = -v * .58; a.u -= nx * q; a.v -= ny * q; b.u += nx * q; b.v += ny * q; const t = -(b.u - a.u) * ny + (b.v - a.v) * nx; a.w += t * .9; b.w += t * .9; stir += q; } }
      const d = Math.hypot(a.x, a.y), most = 1 - a.r * .74; if (d > most) { const nx = a.x / d, ny = a.y / d; a.x = nx * most; a.y = ny * most; const v = a.u * nx + a.v * ny; if (v > 0) { a.u -= nx * v * 1.22; a.v -= ny * v * 1.22; stir += v * .6; } /* the wall takes it along */ const go = spin * most - (-a.u * ny + a.v * nx), k = 1 - Math.exp(-h * 11); a.u += -ny * go * k; a.v += nx * go * k; a.w += (spin * 1.6 - a.w) * k * .5; } }
    this.stir = Math.max(this.stir * Math.exp(-h * 5), Math.min(1, stir * .16) * (1 - quiet) ** 2);
  }
  /** time goes by. turn: how far the chamber is turned now */
  tick(dt: number, turn: number) { const spin = dt > 0 ? Math.max(-7, Math.min(7, (turn - this.was) / Math.max(dt, .008))) : 0; this.was = turn; this.turn = turn; if (this.still) { this.stir = 0; return; }
    // slowly turned, the whole heap goes along, until it is too steep: then it slides
    if (Math.abs(spin) > .5) this.calm = Math.min(this.calm, .3); this.calm += dt; const quiet = Math.max(0, Math.min(1, (this.calm - .7) / 1.1));
    if (quiet >= 1) { const by = spin * dt; this.stir *= Math.exp(-dt * 5); if (!by) return; this.tilt += by; const c = Math.cos(by), s = Math.sin(by); for (const b of this.list) { const x = b.x; b.x = x * c - b.y * s; b.y = x * s + b.y * c; b.a += by; } if (Math.abs(this.tilt) > .34) this.wake(); return; }
    this.rest = Math.min(.05, this.rest + dt); while (this.rest >= 1 / 120) { this.step(1 / 120, spin, quiet); this.rest -= 1 / 120; } }
  jump(turn: number) { this.was = this.turn = turn; }
  draw(gl: WebGLRenderer) { const a = this.at; this.list.forEach((b, i) => a.setXYZ(i, b.x, b.y, b.a)); a.needsUpdate = true; const was = gl.getRenderTarget(); gl.setRenderTarget(this.rt); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(this.scene, this.cam); gl.setClearColor(0x000000, 1); gl.setRenderTarget(was); }
}
