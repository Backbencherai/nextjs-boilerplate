import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, Sphere, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { light as small } from "../engine/light";
import type { Stage } from "../engine/stage";
import { sizeOf } from "../engine/tex";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { Dust } from "../world/dust";
import { PRINT } from "../world/mosaic";

/* A magic mirror, as smiths in old China and Japan made them: a polished disc of bronze that throws a picture onto the wall
   which nobody can see in the mirror itself. Here the light is really bent: every ray lands somewhere else, where many of
   them meet there are bright folds, and when the mirror calms down they lie side by side and are a photo. */
const BEND = /* glsl */ `uniform vec4 uBend; // how much it is bent, the time, how much of the photo's own colour, how bright
const vec4 A[8]=vec4[8](vec4(2.1,.4,.62,.31),vec4(-1.3,2.7,.50,-.27),vec4(3.6,2.2,.42,.36),vec4(-4.1,1.9,.40,.29),vec4(1.7,-5.3,.36,-.33),vec4(6.4,-2.6,.30,.41),vec4(-3.4,-7.1,.26,.37),vec4(8.8,4.4,.20,-.44));
// where a ray goes, and how the neighbours go with it
vec2 pull(vec2 u){vec2 g=vec2(0.);for(int i=0;i<8;i++){vec2 w=A[i].xy;g+=w/dot(w,w)*A[i].z*cos(dot(w,u)+uBend.y*A[i].w+float(i)*1.7);}return g;}
float pack(vec2 u,float a){vec3 h=vec3(0.);for(int i=0;i<8;i++){vec2 w=A[i].xy;float s=-A[i].z*sin(dot(w,u)+uBend.y*A[i].w+float(i)*1.7)/dot(w,w);h+=vec3(w.x*w.x,w.x*w.y,w.y*w.y)*s;}h*=a;return abs((1.+h.x)*(1.+h.z)-h.y*h.y);}`;
const SPAN = 1.5;
/** the middle of the light on the wall, and how large it is there */
export const SPOT = new Vector3(0, 1.45, 0), WIDE = .50;
const WALL = /* glsl */ `${HEAD}${CANDLE}${FOCUS}in vec3 vP;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uGrain,uLight;uniform vec4 uSpot; // its middle, how large, how bright
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec2 p=vP.xy;vec4 a=mix(texture(uGrain,rot(.6)*p*.17+.13),texture(uGrain,rot(-.45)*p*.23+.61),.5),b=mix(texture(uGrain,rot(1.1)*p*.8+a.xy*.12),texture(uGrain,rot(.25)*p*1.1+.37),.5),c=texture(uGrain,rot(.9)*p*3.3+b.zw*.06),d=texture(uGrain,rot(.35)*p*12.);
  // lime plaster, put on by hand and old: hollows of the trowel, fine sand, a few cracks, a paler patch
  vec2 s=(b.rg-.5)*.16+(c.rg-.5)*.22+(d.rg-.5)*.22;float crack=smoothstep(.016,.0,abs(b.b-.5+(c.a-.5)*.14))*smoothstep(.54,.70,a.g);s+=(c.ba-.5)*crack*1.4;vec3 n=normalize(vec3(s,1.));
  float old=smoothstep(.40,.72,a.r+(c.g-.5)*.22);vec3 alb=mix(vec3(.50,.385,.285),vec3(.415,.295,.21),old)*(.90+.20*c.a)*(1.-.62*crack)*mix(1.,.86,d.b);
  vec3 L=lit(vP,n,.05);vec2 q=(p-uSpot.xy)/(uSpot.z*${SPAN.toFixed(2)})*.5+.5;vec3 m=texture(uLight,clamp(q,0.,1.)).rgb*uSpot.w*(1.+(n.x*.5+n.y)*.45);
  o=vec4(L*alb*.46+m*mix(vec3(1.),alb/.44,.42),blur(vZ));}`;
export class Magic implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [2.4, 3.2, 4, .03]; readonly dust: Dust; private readonly rt: WebGLRenderTarget; private readonly rays = new Scene(); private readonly flat = new PerspectiveCamera(); private readonly beam: Mesh;
  readonly u = { uPhoto: { value: null as Texture | null }, uPart: { value: new Vector4(.5, .5, .3, 1) }, uBend: { value: new Vector4(1, 0, 0, 1) }, uSpot: { value: new Vector4(SPOT.x, SPOT.y, WIDE, 1) }, /** the mirror, and how wide the beam is there */ uLens: { value: new Vector4(0, .6, 1.3, .08) }, /** how much there is in the air */ uAir: { value: 1 }, uLight: { value: null as unknown } };
  constructor(e: Eye, grain: Texture) {
    const light = e.light as unknown as Record<string, IUniform>, S = small ? 512 : 768; this.rt = new WebGLRenderTarget(S, S, { type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); this.u.uLight.value = this.rt.texture;
    const wall = new Mesh(new PlaneGeometry(9, 6), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...light, ...this.u, uGrain: { value: grain } } as never, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec3 vP;out float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`, fragmentShader: WALL })); wall.position.set(0, 1.5, 0); wall.frustumCulled = false; this.scene.add(wall);
    // the rays: a fine net that is pulled out of shape. Its colour is worked out for every dot
    const N = small ? 72 : 96, p = new Float32Array((N + 1) ** 2 * 2), idx: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { p[(j * (N + 1) + i) * 2] = (i / N) * 2 - 1; p[(j * (N + 1) + i) * 2 + 1] = (j / N) * 2 - 1; if (i < N && j < N) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 2)); g.setIndex(idx); g.boundingSphere = new Sphere(); const net = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u as never, side: DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: AdditiveBlending, premultipliedAlpha: true, vertexShader: `${HEAD}${BEND}in vec2 position;out vec2 vU;void main(){vU=position;gl_Position=vec4((position+pull(position)*uBend.x)/${SPAN.toFixed(2)},0.,1.);}`,
      fragmentShader: `${HEAD}${BEND}${PRINT}in vec2 vU;out vec4 o;uniform sampler2D uPhoto;uniform vec4 uPart;void main(){float r=length(vU);if(r>1.)discard;float k=1./max(pack(vU,uBend.x),.055);vec3 c=print(texture(uPhoto,uPart.xy+vU*vec2(1.,uPart.w)*uPart.z).rgb);c=mix(vec3(1.,.64,.28)*.42,c,uBend.z);o=vec4(c*k*smoothstep(1.,.965,r)*uBend.w,1.);}` })); net.frustumCulled = false; this.rays.add(net);
    // the beam: the same light, seen where it passes through the dust
    const M = 16, b = new InstancedBufferGeometry(); b.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); b.instanceCount = M; b.setAttribute("iAt", new InstancedBufferAttribute(Float32Array.from({ length: M }, (_, i) => (i + .5) / M), 1));
    this.beam = new Mesh(b, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...this.u, uGrain: { value: grain } } as never, side: DoubleSide, transparent: true, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 201, vertexShader: `${HEAD}in vec3 position;in float iAt;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uSpot,uLens;out vec2 v;out vec3 vP;flat out float vK;void main(){float k=pow(iAt,.8);v=position.xy;vK=k;vec3 c=mix(uLens.xyz,vec3(uSpot.xy,0.),k);float r=mix(uLens.w,uSpot.z,k)*${SPAN.toFixed(2)};vP=c+vec3(v*r,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader: `${HEAD}in vec2 v;in vec3 vP;flat in float vK;out vec4 o;uniform sampler2D uLight,uGrain;uniform vec4 uSpot,uLens,uBend;uniform float uAir;void main(){float r=mix(uLens.w,uSpot.z,vK)/uSpot.z;vec3 c=textureLod(uLight,v*.5+.5,mix(5.,3.,vK)).rgb;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.,.70,.40),.5);float d=texture(uGrain,vP.xy*.55+vec2(uBend.y*.012,vK*3.1-uBend.y*.02)).r*.8+.3;o=vec4(min(c,vec3(2.5))*uSpot.w*uAir*d*.012/(r*r+.05)*smoothstep(0.,.12,vK),0.);}` })); this.beam.frustumCulled = false; this.beam.renderOrder = 7; this.scene.add(this.beam);
    this.dust = new Dust(small ? 260 : 520, light.uFocus).box(-.8, .4, .05, .8, 2.1, 1.0).ink(5, 3.4, 1.9, .0011); this.scene.add(this.dust.mesh);
  }
  photo(t: Texture, [x, y, r]: [number, number, number]) { const { width, height } = sizeOf(t); this.u.uPhoto.value = t; this.u.uPart.value.set(x, 1 - y, r, width / height); }
  tick(t: number, _dt: number, _l: Look) { this.u.uBend.value.y = t; this.dust.tick(t); const { uSpot: s, uLens: m } = this.u; this.dust.u.uFrom.value.copy(m.value); this.dust.u.uTo.value.set(s.value.x, s.value.y, 0, s.value.z); this.dust.u.uSpan.value.z = Math.max(.1, m.value.z - .08); this.beam.visible = this.dust.mesh.visible = s.value.w > .002; }
  before(stage: Stage) { const g = stage.gl, was = g.getRenderTarget(); g.setRenderTarget(this.rt); g.clear(); if (this.u.uSpot.value.w > .002) g.render(this.rays, this.flat); g.setRenderTarget(was); }
}
