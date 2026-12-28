import { GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, UnsignedByteType, Vector2, Vector4, WebGLRenderTarget, type Camera, type Scene as World } from "three";
import { tiny } from "./light";
import type { Stage } from "./stage";

/* A real lens: only one distance is sharp. The smaller the thing it looks at, the sooner everything else melts. That is how
   an eye knows that a tile is as small as a fingernail. Every surface writes down how far out of focus it is. */
export const lens = { value: new Vector4(1, 0, 1, 0) };
export const LENS = /* glsl */ `uniform vec4 uLens; // sharp here, how strong, the most, on
float melt(float d){return uLens.w>0.?clamp(abs(d-uLens.x)/max(d,1e-4)*uLens.y-.05,0.,uLens.z):1.;}
`;
const VS = "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
export class Lens {
  private a?: WebGLRenderTarget; private b?: WebGLRenderTarget; private scene = new Scene(); private small = new Scene(); private eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private u = { uT: { value: null as unknown }, uB: { value: null as unknown }, uR: { value: new Vector2() }, uPx: { value: 1 } };
  constructor() {
    const n = tiny ? 22 : 38, one = (s: Scene, fragmentShader: string) => { const q = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: VS, fragmentShader })); q.frustumCulled = false; s.add(q); };
    // half the size, every colour weighed with its own blur: what is sharp has no weight and cannot smear into the rest
    one(this.small, `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT;void main(){vec2 e=.5/vec2(textureSize(uT,0));vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 c=textureLod(uT,v+vec2(i&1,i>>1)*e*2.-e,0.);float w=c.a*c.a+.0005,l=max(c.r,max(c.g,c.b));w*=1.+3.*pow(l,8.)*c.a;s+=vec4(c.rgb*w,w);}o=s*.25;}`);
    one(this.scene, `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT,uB;uniform vec2 uR;uniform float uPx;
/** what lies far behind something that is nearly sharp is melted already, and counts no more than the thing itself */
vec4 take(vec2 p,float lod,float mine){vec4 t=textureLod(uB,p,lod);if(t.a>4.5*mine*mine+.002){t=textureLod(uB,p,max(lod,log2(uPx*sqrt(min(t.a,1.))*.5)-1.));t*=.6*mine*mine/max(t.a,1e-6);}return t;}
void main(){vec4 c=textureLod(uT,v,0.);float mine=c.a;if(mine<.012){o=vec4(c.rgb,1.);return;}float R=mine,lod=max(0.,log2(uPx*R*${(1.5 / Math.sqrt(n)).toFixed(4)})-1.);vec4 s=take(v,lod,mine);for(int i=0;i<${n};i++){float k=(float(i)+.5)/${n}.,a=float(i)*2.39996;s+=take(v+vec2(cos(a),sin(a))*sqrt(k)*R*uR,lod,mine);}
  // a dot on the edge of something belongs half to it and half to what is melted behind it
  vec3 S=s.rgb/max(s.a,1e-6);vec2 e=1.5/vec2(textureSize(uT,0));float hi=max(max(textureLod(uT,v+vec2(e.x,0.),0.).a,textureLod(uT,v-vec2(e.x,0.),0.).a),max(textureLod(uT,v+vec2(0.,e.y),0.).a,textureLod(uT,v-vec2(0.,e.y),0.).a)),f=min(1.,mine/max(hi,1e-4));vec3 r=mix(c.rgb,S,smoothstep(.012,.06,mine));float d=smoothstep(.06,.16,hi-mine)*(1.-smoothstep(.75,.93,f));if(d>0.){vec4 b=textureLod(uB,v,1.);r=mix(r,max(vec3(0.),c.rgb+f*(S-b.rgb/max(b.a,1e-6))),d);}o=vec4(r,1.);}`);
  }
  /** wide: how far the strongest blur reaches, in parts of the height of the picture */
  draw(stage: Stage, world: World, cam: Camera, wide: number) {
    const { gl } = stage, w = stage.width, h = stage.height; if (!this.a || this.a.width !== w || this.a.height !== h) { this.free(); this.a = new WebGLRenderTarget(w, h, { type: UnsignedByteType, format: RGBAFormat, samples: 4, depthBuffer: true, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }); this.b = new WebGLRenderTarget(w >> 1, h >> 1, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }); }
    gl.setRenderTarget(this.a); gl.clear(); gl.render(world, cam); this.u.uT.value = this.a.texture; gl.setRenderTarget(this.b!); gl.render(this.small, this.eye); this.u.uB.value = this.b!.texture; this.u.uR.value.set((wide * h) / w, wide); this.u.uPx.value = wide * h; gl.setRenderTarget(null); gl.render(this.scene, this.eye);
  }
  free() { this.a?.dispose(); this.b?.dispose(); this.a = this.b = undefined; }
}
