import { BufferAttribute, CanvasTexture, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, Quaternion, RawShaderMaterial, Sphere, Vector3 } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { rgb } from "./colours";
import { balloon } from "./shape";
import { LATEX } from "./bunch";

/* Balloons that come close enough to read: real shapes, with something written on them. They can be filled with breath. */
export type Near = { at: Vector3; /** where its top points */ up: Vector3; /** half the width in metres */ r: number; c: string; /** 0 empty, 1 full */ fill: number; /** how much of the writing can be seen */ ink: number; turn: number; on: boolean };
export const near = (o: Partial<Near> = {}): Near => ({ at: new Vector3(), up: new Vector3(0, 1, 0), r: .15, c: "#E4173A", fill: 1, ink: 0, turn: 0, on: true, ...o });
/** white ink on latex */
export function write(text: string[], font: string, size = 512) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = c.height = size; g.fillStyle = "#000"; g.fillRect(0, 0, size, size); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; const n = text.length; let px = size * (n > 2 ? .235 : .28); g.font = `${px}px ${font}`; const w = Math.max(...text.map((t) => g.measureText(t).width)); px *= Math.min(1.25, (size * .86) / w); g.font = `${px}px ${font}`; text.forEach((t, i) => g.fillText(t, size / 2, size / 2 + (i - (n - 1) / 2) * px * .95));
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return t;
}
/** sixteen ways to say it on one sheet, for the balloons that come close */
const SAY = [["I love", "you"], ["હું તને", "પ્રેમ કરું છું"], ["Te", "amo"], ["Je", "t'aime"], ["愛してる"], ["अहं त्वयि", "स्निह्यामि"], ["Ti", "amo"], ["আমি তোমাকে", "ভালোবাসি"], ["사랑해"], ["Я тебя", "люблю"], ["I love", "you"], ["Seni", "seviyorum"], ["Σ' αγαπώ"], ["أحبك"], ["Naku", "penda"], ["Ich liebe", "dich"]];
export function tongues(size = 1024) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, k = size / 4; c.width = c.height = size; g.fillStyle = "#000"; g.fillRect(0, 0, size, size); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  SAY.forEach((t, i) => { const font = '700 100px Kalam, "Noto Sans Gujarati", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans CJK JP", sans-serif'; g.font = font; const w = Math.max(...t.map((r) => g.measureText(r).width)), px = Math.min(k * (t.length > 1 ? .34 : .40), (k * .84 * 100) / w); g.font = font.replace("100px", `${px}px`); const x = ((i % 4) + .5) * k, y = (Math.floor(i / 4) + .5) * k; t.forEach((r, j) => g.fillText(r, x, y + (j - (t.length - 1) / 2) * px * 1.02)); });
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 2; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; return t;
}
const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), Y = new Vector3(0, 1, 0), T = new Quaternion();
export class Nears {
  readonly list: Near[] = []; readonly mesh: Mesh; private g = new InstancedBufferGeometry(); private m: InstancedBufferAttribute[]; private c: InstancedBufferAttribute; private d: InstancedBufferAttribute; readonly u;
  constructor(ink: CanvasTexture, private most = 24, seg = 56, rings = 60) {
    const b = balloon(seg, rings), g = this.g; for (const k of ["position", "normal"]) g.setAttribute(k, b.getAttribute(k)); g.setIndex(b.index as BufferAttribute); g.boundingSphere = new Sphere(new Vector3(), 1); const at = (k: number) => { const a = new InstancedBufferAttribute(new Float32Array(most * k), k); a.setUsage(DynamicDrawUsage); return a; };
    this.m = [0, 1, 2, 3].map((i) => { const a = at(4); g.setAttribute(`m${i}`, a); return a; }); this.c = at(4); this.d = at(2); g.setAttribute("aC", this.c); g.setAttribute("aD", this.d); this.u = { uInk: { value: ink }, uFoggy: { value: 0 }, uClear: { value: 1 }, uWhite: { value: 1 }, uRich: { value: 0 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec3 position,normal;in vec4 m0,m1,m2,m3,aC;in vec2 aD;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;out vec3 vN,vV,vP;flat out vec4 vC;flat out float vI;out float vThin;
void main(){float f=aC.w,k=pow(f,.62);vec3 p=position,n=normal;float neck=smoothstep(-.95,-1.36,p.y);
  // little breath: a small soft pear; more breath: a round one
  float low=smoothstep(.55,-1.15,p.y);float w=mix(mix(.30,.13,low),1.,k),h=mix(.42,1.,mix(k,k*k,.35));float wn=mix(w,mix(.62,1.,f),neck);p.xz*=wn;p.y=mix((p.y+1.)*h-1.,p.y,neck);n=normalize(vec3(n.x*h,n.y*w+(1.-k)*low*-.18*length(n.xz),n.z*h));
  mat4 m=mat4(m0,m1,m2,m3);vec4 q=m*vec4(p,1.);vN=mat3(m)*n;vV=cameraPosition-q.xyz;vP=vec3(position.x,position.y,position.z);vC=aC;vI=aD.x;vThin=mix(.0,1.,k)*(1.-.75*neck)*(1.-.35*smoothstep(.93,1.,position.y));gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${LATEX}
in vec3 vN,vV,vP;flat in vec4 vC;flat in float vI;in float vThin;out vec4 o;uniform sampler2D uInk;uniform vec3 uLow;uniform float uFoggy,uClear,uWhite,uRich;
void main(){vec3 N=normalize(vN),V=normalize(vV);float nv=sat(dot(N,V));vec3 base=mix(vC.rgb*vC.rgb*.55,vC.rgb,vThin);base=mix(base,base*base,uRich);
  vec3 c=latex(base,N,V,1.,vec3(1.),vec3(1.),mix(.55,1.,vThin),uClear,.55);
  // the light that went in on the sunny side leaves on the other one, and the back wall shines through a little
  vec3 dense=pow(base,vec3(1.3));float spot=pow(sat(dot(N,-reflect(uSunDir,V)*.35-uSunDir*.75)),5.);c+=dense*uSunC*spot*.55*vThin;c+=dense*around(-V)*.16*vThin*nv;
  // a second, dimmer mirror image from the inner skin
  vec3 R=reflect(-V,normalize(N*vec3(-1.,-1.,1.)+V*.9));c+=env(R)*.022*vThin*uClear;c*=mix(1.,.86+.14*smoothstep(.0,.35,nv),1.);
  if(vI>.001&&vP.z>0.){vec2 q=vP.xy*vec2(.60,.60)+vec2(.5,.47);float i=texture(uInk,q).r*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);i=smoothstep(.35,.65,i)*vI;vec3 w=vec3(1.,.985,.96)*uWhite*(.62+.45*(around(N)*.8+uSunC*(.55*sat(dot(N,uSunDir))+.16)+uFlash));c=mix(c,w,i*.95);}
  c=film(c);o=vec4(mix(c,uLow,uFoggy*sat(length(vV)/60.)),1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  /** a matrix that puts something onto this balloon (its own axis is up) */
  static matrix(b: Near, out = M) { T.setFromAxisAngle(Y, b.turn); Q.setFromUnitVectors(Y, S.copy(b.up).normalize()).multiply(T); return out.compose(b.at, Q, S.setScalar(b.r)); }
  update() { let n = 0; for (const b of this.list) { if (!b.on || b.fill <= 0 || n >= this.most) continue; const e = Nears.matrix(b).elements; for (let i = 0; i < 4; i++) (this.m[i].array as Float32Array).set([e[i * 4], e[i * 4 + 1], e[i * 4 + 2], e[i * 4 + 3]], n * 4); const c = tint(b.c); (this.c.array as Float32Array).set([c[0], c[1], c[2], b.fill], n * 4); (this.d.array as Float32Array).set([b.ink, 0], n * 2); n++; } this.g.instanceCount = n; this.mesh.visible = n > 0; for (const a of [...this.m, this.c, this.d]) a.needsUpdate = true; }
}
const known = new Map<string, [number, number, number]>(); const tint = (h: string) => { let c = known.get(h); if (!c) known.set(h, (c = rgb(h))); return c; };
