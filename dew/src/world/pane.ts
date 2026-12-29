import { CanvasTexture, ClampToEdgeWrapping, CustomBlending, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Texture, Vector2, Vector3, Vector4 } from "three";
import type { Stage } from "../engine/stage";

/* A misted window. Behind it there is a picture; on it there is a breath of water, still drops, drops that run, and whatever a
   finger has written. Everything is measured in pixels of the page, from its upper left corner. */
type Run = { x: number; y: number; r: number; v: number; want: number; rest: number; left: number; s: number; dx: number };
export type Box = { x: number; y: number; w: number; h: number };
const MOST = 12, FS = /* glsl */ `precision highp float;uniform sampler2D uBack,uMask,uPhoto,uPhoto2;uniform vec2 uRes,uTurn;uniform vec4 uView,uRun[${MOST}],uPrint,uHole,uClear,uFrame,uCalm;uniform vec4 uLook[3],uPart;uniform vec3 uTone;uniform float uTime,uDot,uDim,uThrough,uMist,uBeads,uSolid,uAll,uWarp;in vec2 v;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float box(vec2 p,vec2 c,vec2 b,float r){vec2 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float dim;
/** what is behind the glass: a picture out of focus, and in front of it maybe a print (its middle and half its size) */
vec3 back(vec2 p,float l){vec3 c=textureLod(uBack,clamp(p/uRes,vec2(.002),vec2(.998)),l+1.5).rgb*dim;if(uPrint.z>0.){float w=exp2(l)*.5/uDot,a=uFrame.w;vec2 q=p-uPrint.xy;q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));float d=box(q,vec2(0.),uPrint.zw,uFrame.y);float sh=smoothstep(34.,-6.,box(q-vec2(2.,9.),vec2(0.),uPrint.zw,14.));c*=1.-.40*sh*smoothstep(-2.,2.,d);
  vec2 h=uPrint.zw-uFrame.x,s=q/h*.5+.5;vec2 t=uPart.xy+uPart.zw*clamp(vec2(uTurn.x>0.?1.-s.x:s.x,1.-s.y),0.,1.);vec2 px=h*2.*uDot;vec3 f=textureLod(uPhoto,clamp(t,0.,1.),max(0.,l+log2(max(1.,float(textureSize(uPhoto,0).x)*uPart.z/px.x)))).rgb;if(uTurn.y>0.)f=mix(f,textureLod(uPhoto2,clamp(t,0.,1.),l).rgb,uTurn.y);vec4 f4=vec4(f,1.);f=clamp(vec3(dot(uLook[0],f4),dot(uLook[1],f4),dot(uLook[2],f4)),0.,1.);float e=max(max(abs(q.x)-h.x,abs(q.y)-h.y),-99.);c=mix(c,mix(vec3(.985,.982,.970),f,smoothstep(w,-w,e)),smoothstep(w,-w,d));}return c;}
vec3 soft(vec2 p){float r=uRes.y*.040;vec3 c=back(p,5.)*2.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;c+=back(p+vec2(cos(a),sin(a))*r*(i%2==0?1.:.55),4.6);}return c*.1;}
/** small drops: one in every field, never cut by its edge */
vec4 bead(vec2 p,float s,float seed,float grow){vec2 c=floor(p/s);vec3 k=h3(c+seed);float r=(.13+.31*k.z*k.z)*grow;vec2 q=(fract(p/s)-.5-(k.xy-.5)*(1.-2.*r))/max(r,.001);q.y*=.92;q+=.10*sin(q.yx*3.+k.xy*9.);float l=length(q);return vec4(q,smoothstep(1.,1.-min(.7,1.6/(r*s*uDot)),l)*step(.02,r),h1(c*1.7+seed+3.));}
/** a drop on the glass: what is behind it upside down, a dark rim above, light below, a spark */
vec3 lens(vec2 p,vec2 q,float r,vec3 m){float l=min(1.,length(q));vec3 c=back(p-q*(26.+r*7.),2.6)*1.12+m*.30;c*=1.-.56*l*l*l*smoothstep(.5,-.9,q.y);c+=m*.42*smoothstep(.35,1.,l)*smoothstep(-.1,.9,q.y);return c+vec3(.95,.98,1.)*smoothstep(.34,.10,length(q-vec2(-.30,-.40)))*.75;}
void main(){dim=uDim;vec2 p=uView.xy+vec2(v.x,1.-v.y)*uView.zw;float z=textureLod(uMask,p/uRes,0.).r,e=n2(p*.16)*.6+n2(p*.45)*.4,c=smoothstep(.30,.62,z+(e-.5)*.26);
  // where the glass has dried by itself: round the print, from its middle outwards, with an edge that no two breaths have in common
  float hole=0.;if(uHole.z>0.){float far=length(uHole.zw)+60.,d=box(p,uHole.xy,uHole.zw,26.)+(n2(p*.021+uClear.y)-.5)*uWarp*1.5+(n2(p*.07+uClear.y)-.5)*uWarp*.45,r=length(p-uHole.xy)-far*uClear.x*1.25+(n2(p*.018+uClear.y+9.)-.5)*90.;hole=smoothstep(9.,-15.,d)*(uClear.x>=1.?1.:smoothstep(30.,-40.,r));}
  dim=mix(uDim,.96,hole);float dry=max(c,hole),edge=smoothstep(.10,.36,z)*smoothstep(.86,.50,z)*(1.-hole);vec3 b=soft(p),m=b*uThrough+uTone;m*=.93+.11*n2(p*.006+3.)+.04*n2(p*.05);m*=1.-.10*smoothstep(.55,1.05,length((p/uRes-.5)*vec2(1.,1.25))*1.25);
  vec4 f=bead(p,5.2,1.,1.),f2=bead(p+2.6,7.4,9.,1.);m*=1.+.07*(f.z*(f.y*.5+.1)+f2.z*(f2.y*.6+.1));m*=1.-.12*edge;float a=(.965-.04*n2(p*.02+7.))*(1.-dry)*uMist;vec3 k=m*a;a+=(1.-a)*.66*c*(1.-hole)*(1.-uSolid);
  float s=uBeads*uMist*(1.-hole);if(uCalm.z>0.)s*=smoothstep(4.,44.,box(p,uCalm.xy,uCalm.zw,30.));if(s>.01)for(int i=0;i<2;i++){float t=i==0?15.:31.;vec4 q=bead(p+float(i)*11.,t,20.+float(i)*7.,(i==0?.85:.62)*min(1.,.4+s));float much=(mix(i==0?.24:.17,0.,c)+edge*.30)*s;if(q.w<much&&q.z>0.){vec3 y=lens(p,q.xy,t*.3,m);float w=q.z*.94;k=k*(1.-w)+y*w;a=a*(1.-w)+w;}}
  for(int i=0;i<${MOST};i++){vec4 r=uRun[i];if(r.z<=0.)continue;vec2 q=p-r.xy;q.y*=q.y<0.?1./(1.+r.w*1.3):1.;q.x*=1.+.35*r.w*smoothstep(0.,-1.5*r.z,p.y-r.y);q/=r.z;float l=length(q);if(l<1.5){float y=smoothstep(1.,1.-1.6/(r.z*uDot),l),sh=smoothstep(1.5,.7,length(q-vec2(.10,.30)))*.22*(1.-y);k*=1.-sh;a=a*(1.-sh)+sh;vec3 w=lens(p,q,r.z,m);k=k*(1.-y)+w*y;a=a*(1.-y)+y;}}
  if(uSolid>.5){k+=back(p,uPrint.z>0.&&hole>0.?0.:1.)*(1.-a);a=1.;}else{k*=uAll;a*=uAll;}o=vec4(k+(h1(p*uDot+fract(uTime))-.5)*.012*a,a);}`;

/** hand-made lines for her name (as on the first page); other words are written with a letter font */
const tip = (() => { let c: HTMLCanvasElement | null = null; return () => { if (c) return c; c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d")!, r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.5, "#fff"); r.addColorStop(.78, "#777"); r.addColorStop(1, "#000"); q.fillStyle = "#000"; q.fillRect(0, 0, 64, 64); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return c; }; })();
export class Pane {
  /** its size */ w = 1; h = 1; readonly mask = document.createElement("canvas"); readonly g = this.mask.getContext("2d")!; private K = 1; dirty = true; runs: Run[] = []; /** how strongly a drop that runs dries the glass on its way */ trail = .62;
  private scene = new Scene(); private eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private mat: RawShaderMaterial; private maskT: CanvasTexture; private backC = document.createElement("canvas"); private backT: CanvasTexture; private none = new Texture();
  readonly u = { uBack: { value: null as Texture | null }, uMask: { value: null as Texture | null }, uPhoto: { value: null as Texture | null }, uPhoto2: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) }, uView: { value: new Vector4(0, 0, 1, 1) }, uRun: { value: Array.from({ length: MOST }, () => new Vector4()) }, /** a print behind the glass: its middle and half its size */ uPrint: { value: new Vector4(0, 0, 0, 0) }, /** its white border, how round its corners are, -, how it leans */ uFrame: { value: new Vector4(8, 3, 0, 0) }, /** shown as in a mirror; how far to the second picture */ uTurn: { value: new Vector2(0, 0) }, /** which part of the picture: left, bottom, width, height */ uPart: { value: new Vector4(0, 0, 1, 1) }, /** its colours: three rows of a filter */ uLook: { value: [new Vector4(1, 0, 0, 0), new Vector4(0, 1, 0, 0), new Vector4(0, 0, 1, 0)] },
    /** the dry place: middle and half its size; how much of it is dry, and its own number */ uHole: { value: new Vector4(0, 0, 0, 0) }, uClear: { value: new Vector4(0, 1, 0, 0) }, uWarp: { value: 26 }, /** no drops here, because there are words: middle and half its size */ uCalm: { value: new Vector4(0, 0, 0, 0) }, /** the colour of the mist, how much one sees through it, how much of it there is */ uTone: { value: new Vector3(.62, .69, .64) }, uThrough: { value: .22 }, uMist: { value: 1 }, uBeads: { value: 1 }, /** the picture behind: how bright */ uDim: { value: 1 }, uTime: { value: 0 }, uDot: { value: 1 }, uSolid: { value: 1 }, uAll: { value: 1 } };
  constructor(readonly stage: Stage) {
    const t = (c: HTMLCanvasElement) => { const q = new CanvasTexture(c); q.colorSpace = NoColorSpace; q.flipY = false; q.premultiplyAlpha = false; q.generateMipmaps = true; q.minFilter = LinearMipmapLinearFilter; q.magFilter = LinearFilter; q.wrapS = q.wrapT = ClampToEdgeWrapping; return q; }; this.mask.width = this.mask.height = this.backC.width = this.backC.height = 2; this.maskT = t(this.mask); this.backT = t(this.backC); this.u.uMask.value = this.maskT; this.u.uBack.value = this.backT; this.u.uPhoto.value = this.u.uPhoto2.value = this.none;
    this.mat = new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: NoBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FS }); const m = new Mesh(new PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  /** a glass of this size, freshly misted. fine: dots of the writing for every pixel */
  size(w: number, h: number, fine = 1) { this.w = w; this.h = h; this.K = fine; this.mask.width = Math.max(2, Math.round(w * fine)); this.mask.height = Math.max(2, Math.round(h * fine)); this.maskT.dispose(); this.u.uRes.value.set(w, h); this.u.uView.value.set(0, 0, w, h); this.mistUp(); }
  /** everything that was written is gone */
  mistUp() { const { g } = this; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, this.mask.width, this.mask.height); g.globalCompositeOperation = "lighten"; this.runs = []; this.dirty = true; }
  /** the writing fades a little, as it does when it gets misty again */
  fade(by: number) { const { g } = this; g.globalCompositeOperation = "source-over"; g.globalAlpha = by; g.fillStyle = "#000"; g.fillRect(0, 0, this.mask.width, this.mask.height); g.globalCompositeOperation = "lighten"; this.dirty = true; }
  /** what is behind it: whatever the big canvas shows at this moment. Has to be called right after something was drawn there */
  behind(from: HTMLCanvasElement | HTMLImageElement | ImageBitmap, most = 620) { const W = "naturalWidth" in from ? from.naturalWidth : from.width, H = "naturalHeight" in from ? from.naturalHeight : from.height, c = this.backC, k = Math.min(1, most / Math.max(W, H)), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.backT.dispose(); } c.getContext("2d")!.drawImage(from, 0, 0, w, h); this.backT.needsUpdate = true; }
  /** or one colour from top to bottom */
  plain(...c: string[]) { const b = this.backC; if (b.width !== 8 || b.height !== 256) { b.width = 8; b.height = 256; this.backT.dispose(); } const g = b.getContext("2d")!, l = g.createLinearGradient(0, 0, 0, 256); c.forEach((x, i) => l.addColorStop(c.length < 2 ? 0 : i / (c.length - 1), x)); g.fillStyle = l; g.fillRect(0, 0, 8, 256); this.backT.needsUpdate = true; }

  /** this part is misty again, whatever was written there */
  mistIn(b: Box) { const { g, K } = this; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(b.x * K, b.y * K, b.w * K, b.h * K); g.globalCompositeOperation = "lighten"; this.dirty = true; }
  dab(x: number, y: number, r: number, a = 1) { const { g, K } = this; g.globalAlpha = a; g.drawImage(tip(), (x - r) * K, (y - r) * K, 2 * r * K, 2 * r * K); this.dirty = true; }
  rub(x0: number, y0: number, x1: number, y1: number, r: number, a = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * .24))); for (let i = 1; i <= n; i++) this.dab(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, a); }
  /** words wiped into the mist. k: how much of them is there already, from left to right. font: its size in px is px */
  words(text: string, font: string, px: number, x: number, y: number, k = 1, bold = .035) {
    const { g, K } = this, id = `${text}|${font}|${px}`; if (this.inkId !== id) { this.inkId = id; const c = this.ink, q = c.getContext("2d")!; q.font = `${px * K}px ${font}`; const m = q.measureText(text), pad = px * K * .5; c.width = Math.ceil(m.width + pad * 2); c.height = Math.ceil(px * K * 1.9); q.fillStyle = "#000"; q.fillRect(0, 0, c.width, c.height); q.font = `${px * K}px ${font}`; q.fillStyle = q.strokeStyle = "#fff"; q.lineWidth = px * K * bold; q.lineJoin = q.lineCap = "round"; q.filter = `blur(${(px * K * .010).toFixed(2)}px)`; q.fillText(text, pad, px * K * 1.2); if (bold) q.strokeText(text, pad, px * K * 1.2); q.filter = "none"; }
    const c = this.ink, w = Math.ceil(c.width * Math.min(1, k)); if (w < 1) return; g.globalAlpha = 1; g.drawImage(c, 0, 0, w, c.height, x * K - px * K * .5, y * K - px * K * 1.2, w, c.height); this.dirty = true;
  }
  private ink = document.createElement("canvas"); private inkId = "";
  /** the lowest wiped places between x0 and x1: that is where the water gathers */
  low(x0: number, x1: number, y0: number, y1: number, n: number): [number, number][] { const { K, mask } = this, X = Math.max(0, Math.round(x0 * K)), Y = Math.max(0, Math.round(y0 * K)), W = Math.min(mask.width - X, Math.round((x1 - x0) * K)), H = Math.min(mask.height - Y, Math.round((y1 - y0) * K)); if (W < 2 || H < 2) return []; const d = this.g.getImageData(X, Y, W, H).data, out: [number, number][] = []; for (let i = 0; i < n; i++) { let best = -1, at = 0; for (let x = Math.floor((i / n) * W); x < ((i + 1) / n) * W; x++) for (let y = H - 1; y > best; y--) if (d[(y * W + x) * 4] > 150) { best = y; at = x; break; } if (best > H * .3) out.push([(X + at) / K, (Y + best) / K]); } return out; }

  /** a drop starts to run */
  run(x: number, y: number, r: number, wait = 0, far = 40 + Math.random() * this.h * .26) { if (this.runs.length < MOST) this.runs.push({ x, y, r, v: 0, want: 0, rest: wait, left: far, s: 0, dx: 0 }); }
  flow(dt: number, haste = 1) {
    for (let i = this.runs.length - 1; i >= 0; i--) {
      const q = this.runs[i]; if (q.rest > 0) { q.rest -= dt; q.want = 0; if (q.rest <= 0) q.want = 26 + Math.random() * 90; } else if (Math.random() < dt * 1.5) { if (Math.random() < .45) q.rest = .3 + Math.random() * 1.6; else q.want = 22 + Math.random() * 130; }
      const to = q.rest > 0 || q.left < 0 ? 0 : q.want * haste; q.v += (to - q.v) * (1 - Math.exp(-dt * 7)); const y0 = q.y, x0 = q.x; q.y += q.v * dt; q.dx += (Math.random() - .5) * dt * 26; q.dx *= .97; q.x += q.dx * q.v * dt * .02; q.left -= q.v * dt; q.s += ((q.v > 8 ? Math.min(1.1, q.v / 90) : .12) - q.s) * (1 - Math.exp(-dt * 8)); if (q.v > 2) { this.rub(x0, y0 - q.r * .3, q.x, q.y - q.r * .3, q.r * 1.05, this.trail); q.r -= q.v * dt * .004; } if (q.left < 0 || q.r < 1.7 || q.y > this.h + 20) { q.r -= dt * 1.4; if (q.r < 1.6) this.runs.splice(i, 1); }
    }
  }
  /** a photo behind the glass: how large it is printed, and where its middle is */
  print(t: Texture | null, b: Box | null, border = 8, lean = 0) { const { u } = this; u.uPhoto.value = t ?? this.none; if (t && b) u.uPrint.value.set(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2); else u.uPrint.value.set(0, 0, 0, 0); u.uFrame.value.set(border, 3, 0, lean); }
  /** no drops where somebody wants to read */
  calm(b: Box | null) { if (b) this.u.uCalm.value.set(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2); else this.u.uCalm.value.set(0, 0, 0, 0); }
  /** the dry place */
  dry(b: Box | null, k: number) { const { u } = this; if (b) u.uHole.value.set(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2); else u.uHole.value.set(0, 0, 0, 0); u.uClear.value.x = k; }

  /** only this part of the picture (left, bottom, width, height from 0 to 1) */
  part(q: number[] | null) { const [a, b, c, d] = q ?? [0, 0, 1, 1]; this.u.uPart.value.set(a, b, c, d); }
  /** a filter as twelve numbers, or none */
  look(m: number[] | null) { const q = m ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.u.uLook.value.forEach((v, i) => v.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3])); }
  /** over: only the mist and the water, on top of what is there already */
  paint(t: number, over = false) {
    const { stage, u } = this, { gl } = stage; if (this.dirty) { this.maskT.needsUpdate = true; this.dirty = false; } u.uTime.value = t; u.uDot.value = stage.height / u.uView.value.w; u.uSolid.value = over ? 0 : 1; u.uRun.value.forEach((v, i) => { const q = this.runs[i]; if (q) v.set(q.x, q.y, q.r, q.s); else v.set(0, 0, 0, 0); });
    const b = over ? CustomBlending : NoBlending; if (this.mat.blending !== b) { this.mat.blending = b; this.mat.needsUpdate = true; } gl.setRenderTarget(null); gl.render(this.scene, this.eye);
  }
  /** one part of the glass as a picture of its own */
  /** after: what stands on the page again afterwards, when it is not this glass */
  async still(b: Box, w: number, h: number, t = 0, type = "image/jpeg", after?: () => void) { const v = this.u.uView.value; let n = 0; const p = this.stage.still(() => { const own = n++ === 0; if (!own && after) { after(); return; } v.set(own ? b.x : 0, own ? b.y : 0, own ? b.w : this.w, own ? b.h : this.h); this.paint(t); }, w, h, type, .94); v.set(0, 0, this.w, this.h); return p; }
}
