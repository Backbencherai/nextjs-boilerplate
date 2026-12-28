import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, type PerspectiveCamera, type Texture } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { mixed, pick, rgb, type Mix } from "./colours";
import { INKED, LATEX } from "./bunch";
import { random } from "./pack";

/* Single balloons: the ones that carry a photo, the ones that drift by, and the 22,000 that rise past the eye in the beginning.
   Like those of the bunch they are photographs of a real shape, lit while they are drawn. */
const FACE = `
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;out vec2 vT;out vec3 vX,vY,vZ;flat out vec3 vBase;flat out float vWhich;out float vD;
void none(){vT=vec2(0.);vWhich=0.;vX=vY=vZ=vec3(0.);vBase=vec3(0.);vD=0.;gl_Position=vec4(2.,2.,2.,1.);}
void face(vec3 w,float r,vec3 A,vec2 at){A=normalize(A);vec3 V=normalize(cameraPosition-w);float c=clamp(dot(A,V),-1.,1.);vec3 Y=A-V*c;float yl=length(Y);Y=yl>.02?Y/yl:normalize(cross(V,vec3(1.,0.,0.)));vec3 X=cross(Y,V);float k=min(15.,floor(acos(c)/PI*16.));vec2 q=at*vec2(1.12,1.64);
  float far=-(viewMatrix*vec4(w,1.)).z;if(far<.15){none();return;}vT=(vec2(mod(k,4.),floor(k/4.))+vec2(q.x/1.296,q.y/1.62)*.5+.5)/4.;vX=X;vY=Y;vZ=V;vD=far;gl_Position=projectionMatrix*viewMatrix*vec4(w+(X*q.x+Y*q.y)*r,1.);}`;
const FRAG = `${HEAD}${FILM}${LIGHT}${LATEX}${INKED}
in vec2 vT;in vec3 vX,vY,vZ;flat in vec3 vBase;flat in float vWhich;in float vD;out vec4 o;uniform sampler2D uShot;uniform vec3 uLow;uniform float uFoggy,uFar,uClear;
void main(){vec4 t=texture(uShot,vT,-.4);float a=sat((t.a-.5)/max(fwidth(t.a),.001)+.5);if(a<.02)discard;vec3 m=t.rgb/max(t.a,.02);vec2 n=m.xy*2.-1.;n*=min(1.,.95/max(length(n),.001));vec3 N=normalize(vX*n.x+vY*n.y+vZ*sqrt(max(.001,1.-dot(n,n))));
  vec3 c=latex(vBase,N,normalize(vZ),1.,vec3(1.),vec3(1.),m.z,uClear,.55);if(vWhich>0.&&vD<9.)c=inked(c,vBase,n,fract(vWhich*53.),smoothstep(9.,6.,vD),around(N)*.8+uSunC*.3);c=film(c);o=vec4(mix(c,uLow,uFoggy*sat(vD/uFar)),a);}`;

export type Free = { x: number; y: number; z: number; r: number; c: readonly [number, number, number]; /** where its top points */ ax: number; ay: number; az: number };
export class Loose {
  readonly mesh: Mesh; readonly list: Free[] = []; private g = new InstancedBufferGeometry(); private a: InstancedBufferAttribute[]; readonly u;
  constructor(shot: Texture, tongue: Texture, private most = 120) {
    const g = this.g; g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1); this.a = ["aW", "aU", "aC"].map((n, i) => { const a = new InstancedBufferAttribute(new Float32Array(most * (i ? 3 : 4)), i ? 3 : 4); a.setUsage(DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.u = { uTongue: { value: tongue }, uShot: { value: shot }, uFoggy: { value: 0 }, uFar: { value: 60 }, uClear: { value: 1 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, alphaToCoverage: true, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}${FACE}\nin vec2 position;in vec4 aW;in vec3 aU,aC;void main(){vBase=aC;if(aW.w<=0.){none();return;}face(aW.xyz,aW.w,aU,position);vBase=aC;}`, fragmentShader: FRAG })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  update() { const [W, A, C] = this.a.map((a) => a.array as Float32Array), n = Math.min(this.most, this.list.length); for (let i = 0; i < n; i++) { const b = this.list[i]; W[i * 4] = b.x; W[i * 4 + 1] = b.y; W[i * 4 + 2] = b.z; W[i * 4 + 3] = b.r; A[i * 3] = b.ax; A[i * 3 + 1] = b.ay; A[i * 3 + 2] = b.az; C[i * 3] = b.c[0]; C[i * 3 + 1] = b.c[1]; C[i * 3 + 2] = b.c[2]; } this.g.instanceCount = n; this.mesh.visible = n > 0; this.a.forEach((a) => (a.needsUpdate = true)); }
}

/** all of them, rising from below past the eye. More and more, until nothing else can be seen; then the last ones leave */
export class Stream {
  readonly mesh: Mesh; readonly u; /** seconds until the first one, the thickest moment, and the last one is gone */ readonly full = 4.1; readonly end = 7.0; private g = new InstancedBufferGeometry();
  constructor(shot: Texture, tongue: Texture, n = 3600, mix: Mix = mixed()) {
    const g = this.g, rnd = random(22), cols = mix.map((m) => rgb(m[0])), S = new Float32Array(n * 4), C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const s = [rnd(), rnd(), rnd(), rnd()], k = pick(mix, rnd()), q = cols[s[0] < .09 && (k > 9 || k === 7) ? k % 4 : k], v = .88 + .24 * rnd(); S.set(s, i * 4); C.set([q[0] * v, q[1] * v, q[2] * v], i * 3); }
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aS", new InstancedBufferAttribute(S, 4)); g.setAttribute("aC", new InstancedBufferAttribute(C, 3)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 1);
    this.u = { uTongue: { value: tongue }, uShot: { value: shot }, uFoggy: { value: 1 }, uFar: { value: 74 }, uClear: { value: 1 }, uT: { value: 0 }, uAt: { value: new Vector3() }, uWide: { value: 1 }, uTall: { value: .45 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, alphaToCoverage: true, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}${FACE}
in vec2 position;in vec4 aS;in vec3 aC;uniform float uT,uWide,uTall,uTime;uniform vec3 uAt;
void main(){vBase=aC;
  // near ones are few and quick, far ones are many and slow
  float z=mix(1.5,30.,pow(aS.x,.62)),h=z*uTall+.9,w=h*uWide+.6;
  // the later, the more of them start: that is what makes it grow
  float start=mix(.0,4.3,pow(aS.y,.42)),speed=mix(1.25,.78,aS.w)*(2.*h+1.2)/1.75,t=uT-start;if(t<=0.){none();vBase=aC;return;}
  float y=-h-.5+speed*t*(1.+.10*t);if(y>h+1.2){none();vBase=aC;return;}
  vec3 p=uAt+vec3((aS.z*2.-1.)*w+sin(uTime*.9+aS.w*50.)*.16,y,-z);float r=mix(.15,.19,aS.w)*(1.+.5*smoothstep(3.6,4.3,uT)*step(.12,aS.x));
  vec3 A=vec3(sin(uTime*1.1+aS.z*40.)*.24+(aS.w-.5)*.5,1.,cos(uTime*.8+aS.x*40.)*.24);face(p,r,A,position);vBase=aC;vWhich=.001+fract(aS.w*7.7+aS.z*3.1)*.998;}`, fragmentShader: FRAG })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.visible = false;
  }
  play(t: number, cam: PerspectiveCamera) { const on = t > 0 && t < this.end; this.mesh.visible = on; if (!on) return; this.u.uT.value = t; this.u.uAt.value.copy(cam.position); this.u.uTall.value = Math.tan((cam.fov * Math.PI) / 360); this.u.uWide.value = cam.aspect; }
}

/** threads between two places: photo and balloon, paper and pole */
export type Thread = { a: Vector3; b: Vector3; /** how far it hangs through */ sag: number; w: number; c: readonly [number, number, number] };
export class Threads {
  readonly mesh: Mesh; readonly list: Thread[] = []; private g = new InstancedBufferGeometry(); private a: InstancedBufferAttribute[]; readonly u = { uView: { value: 900 }, uAlpha: { value: 1 } };
  constructor(private most = 160, seg = 9) {
    const g = this.g, P: number[] = [], I: number[] = []; for (let j = 0; j <= seg; j++) { P.push(j / seg, -1, 0, j / seg, 1, 0); if (j < seg) { const o = j * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 1); this.a = ["aA", "aB", "aC"].map((n, i) => { const k = i < 2 ? 4 : 3, a = new InstancedBufferAttribute(new Float32Array(most * k), k); a.setUsage(DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec3 position,aC;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix;uniform float uView;out float vA;flat out vec3 vC;vec3 way(float t){vec3 p=mix(aA.xyz,aB.xyz,t);p.y-=aA.w*4.*t*(1.-t);return p;}
void main(){float t=position.x;vec4 c=viewMatrix*vec4(way(t),1.),d=viewMatrix*vec4(way(t+.03),1.);vec2 g=normalize(d.xy/max(.1,-d.z)-c.xy/max(.1,-c.z)+vec2(1e-5));float px=-c.z*2./(projectionMatrix[1][1]*uView),w=max(aB.w,px*.55);vA=min(1.,aB.w/w)*.9+.1;c.xy+=vec2(-g.y,g.x)*position.y*w;vC=aC;gl_Position=projectionMatrix*c;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}in float vA;flat in vec3 vC;out vec4 o;uniform float uAlpha;void main(){o=vec4(film(vC*(uSide*.7+uUp*.25+uSunC*.30+uFlash)),vA*uAlpha);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  update() { const [A, B, C] = this.a.map((a) => a.array as Float32Array), n = Math.min(this.most, this.list.length); for (let i = 0; i < n; i++) { const t = this.list[i]; A.set([t.a.x, t.a.y, t.a.z, t.sag], i * 4); B.set([t.b.x, t.b.y, t.b.z, t.w], i * 4); C.set(t.c, i * 3); } this.g.instanceCount = n; this.mesh.visible = n > 0; this.a.forEach((a) => (a.needsUpdate = true)); }
}
