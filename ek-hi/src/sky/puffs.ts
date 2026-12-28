import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, Sphere, UnsignedByteType, Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "./mood";

/* Clouds that come close and fly past. Four real ones, photographed under light from six sides; whatever the sun does,
   they are lit from the right side. */
export type Puff = { x: number; y: number; z: number; /** metres from edge to edge */ s: number; /** 0 heap, 1 low ones, 2 tower, 3 mist */ k: number; a: number; flip?: boolean; /** how thick it is while the eye flies through it */ near?: number };
/** seven grey rows become two pictures of four colours */
function sheets(gl: WebGLRenderer, t: Texture): [Texture, Texture] {
  const s = new Scene(), c = new OrthographicCamera(-1, 1, 1, -1, 0, 1), out = [["0.", "1.", "2.", "3."], ["4.", "5.", "6.", "6."]].map((r) => {
    const rt = new WebGLRenderTarget(2048, 512, { type: UnsignedByteType, format: RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }), m = new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;float f(float r){return texture(t,vec2(v.x,(6.-r+clamp(v.y,.002,.998))/7.)).r;}void main(){o=vec4(${r.map((n) => `f(${n})`).join(",")});}`, uniforms: { t: { value: t } } }), q = new Mesh(new PlaneGeometry(2, 2), m);
    q.frustumCulled = false; s.add(q); const was = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.render(s, c); gl.setRenderTarget(was); s.remove(q); m.dispose(); return rt.texture; });
  t.dispose(); return out as [Texture, Texture];
}
export class Puffs {
  readonly mesh: Mesh; readonly list: Puff[] = []; private g = new InstancedBufferGeometry(); private A: InstancedBufferAttribute; private B: InstancedBufferAttribute; readonly u;
  constructor(gl: WebGLRenderer, sheet: Texture, private most = 90) {
    const [a, b] = sheets(gl, sheet), g = this.g; g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1); this.A = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.B = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.A.setUsage(DynamicDrawUsage); this.B.setUsage(DynamicDrawUsage); g.setAttribute("aA", this.A); g.setAttribute("aB", this.B);
    this.u = { uSh1: { value: a }, uSh2: { value: b }, uAll: { value: 1 }, uGain: { value: 1 }, /** how high the ground is: near it a cloud gets thin, so that no edge shows where they meet */ uFloor: { value: -999 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec2 position;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix;uniform float uFloor;out vec2 vT;out float vA;flat out float vF;out float vH;
void main(){vec4 c=viewMatrix*vec4(aA.xyz,1.);float d=-c.z;c.xy+=position*aA.w*.5;vA=aB.y*smoothstep(aB.w*.35,aB.w*1.3+.01,d);vF=aB.z;vec2 q=position*vec2(aB.z,1.)*.5+.5;vT=vec2((aB.x+clamp(q.x,.004,.996))/4.,q.y);vH=(aA.y-uFloor)/aA.w+(viewMatrix[1][0]*position.x+viewMatrix[1][1]*position.y)*.5;gl_Position=projectionMatrix*c;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec2 vT;in float vA,vH;flat in float vF;out vec4 o;uniform sampler2D uSh1,uSh2;uniform float uAll,uGain;uniform mat4 viewMatrix;
void main(){vec4 q=texture(uSh2,vT);float a=q.b*vA*uAll*smoothstep(.01,.24,vH);if(a<.004)discard;vec4 p=texture(uSh1,vT);p*=p;q*=q;if(vF<0.)p.xy=p.yx;vec3 s=mat3(viewMatrix)*uSunDir;
  float sun=max(s.x,0.)*p.x+max(-s.x,0.)*p.y+max(s.y,0.)*p.z+max(-s.y,0.)*p.w+max(s.z,0.)*q.x+max(-s.z,0.)*q.y*1.5;
  vec3 c=uSunC*sun*1.05+uUp*p.z*.55+uDown*p.w*.40+uSide*(p.x+p.y+q.x)*.20+uFlash*(p.z+q.y)*.8;o=vec4(film(c*uGain),a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  private far: [number, Puff][] = [];
  /** the furthest one first */
  update(cam: PerspectiveCamera) {
    const e = cam.matrixWorldInverse.elements, L = this.far; L.length = 0; for (const p of this.list) { if (p.a < .004) continue; const z = -(e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]); if (z > .1) L.push([z, p]); } L.sort((a, b) => b[0] - a[0]); const n = Math.min(this.most, L.length), a = this.A.array as Float32Array, b = this.B.array as Float32Array;
    for (let i = 0; i < n; i++) { const p = L[L.length - n + i][1]; a.set([p.x, p.y, p.z, p.s], i * 4); b.set([p.k, p.a, p.flip ? -1 : 1, p.near ?? 4], i * 4); } this.g.instanceCount = n; this.A.needsUpdate = this.B.needsUpdate = true; this.mesh.visible = n > 0;
  }
}
