import { GLSL3, LinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, UnsignedByteType, WebGLRenderTarget, type Camera, type Scene as World } from "three";
import type { Stage } from "./stage";

/* What a real lens does: something close is sharp, and everything behind it melts. Only used where something is that close.
   Things on layer 1 stay sharp. */
export class Focus {
  private a?: WebGLRenderTarget; private b?: WebGLRenderTarget; private scene = new Scene(); private eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private u = { uT: { value: null as unknown }, uR: { value: [0, 0] }, uTurn: { value: 0 }, uLift: { value: 0 } };
  constructor() {
    const m = new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uR;uniform float uTurn,uLift;
void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<26;i++){float k=float(i)+.5,r=sqrt(k/26.),a=k*2.39996+uTurn;vec3 c=texture(uT,v+vec2(cos(a),sin(a))*r*uR).rgb;float w=1.+uLift*pow(max(c.r,max(c.g,c.b)),6.);s+=c*w;n+=w;}o=vec4(s/n,1.);}` });
    const q = new Mesh(new PlaneGeometry(2, 2), m); q.frustumCulled = false; this.scene.add(q);
  }
  /** soft: how far the blur reaches, in parts of the height of the picture */
  draw(stage: Stage, world: World, cam: Camera, soft: number) {
    const { gl } = stage, k = Math.min(1, 520 / stage.height), w = Math.max(2, Math.round(stage.width * k)), h = Math.max(2, Math.round(stage.height * k)); if (!this.a || this.a.width !== w || this.a.height !== h) { this.free(); const make = (s: number, depth: boolean) => new WebGLRenderTarget(w, h, { type: UnsignedByteType, format: RGBAFormat, samples: s, depthBuffer: depth, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }); this.a = make(4, true); this.b = make(0, false); }
    const pass = (t: WebGLRenderTarget, to: WebGLRenderTarget | null, r: number, turn: number, lift: number) => { this.u.uT.value = t.texture; this.u.uR.value = [(r * h) / w, r]; this.u.uTurn.value = turn; this.u.uLift.value = lift; gl.setRenderTarget(to); gl.render(this.scene, this.eye); };
    cam.layers.set(0); gl.setRenderTarget(this.a); gl.clear(); gl.render(world, cam); pass(this.a, this.b!, soft, 0, 2.5); pass(this.b!, null, soft * .42, 1.3, 0); gl.clearDepth(); cam.layers.set(1); gl.render(world, cam); cam.layers.enableAll();
  }
  free() { this.a?.dispose(); this.b?.dispose(); this.a = this.b = undefined; }
}
