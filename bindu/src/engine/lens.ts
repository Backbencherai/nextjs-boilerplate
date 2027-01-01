import { GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, Vector2, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
import { FILM, HEAD } from "./glsl";
import { light, tiny } from "./light";

/** what the glass of the camera does at this moment */
export type Glass = { /** exposure, colour, contrast */ grade: Vector3; /** how much bright things glow */ glow: number; /** how dark the corners are */ corners: number; /** everything goes towards this colour, by this much */ fade: Vector4 };
export const glass = (): Glass => ({ grade: new Vector3(1, 1.1, 1.08), glow: .10, corners: .22, fade: new Vector4(0, 0, 0, 0) });
/** the widest blur, in parts of the height of the picture */
export const WIDEST = .034;

/* A macro lens. Only a sheet as thin as paper is sharp; every bright point outside it becomes a disc. That is how the eye
   knows that something is tiny. The scene is drawn with real light (half floats) and how far out of focus every dot is; then
   half the size: every dot collects the discs that reach it (after Dennis Gustafsson's single pass). */
export class Lens {
  private a?: WebGLRenderTarget; private b?: WebGLRenderTarget; private c?: WebGLRenderTarget; private eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private sets: Scene[] = [];
  private u = { uA: { value: null as unknown }, uB: { value: null as unknown }, uC: { value: null as unknown }, uPx: { value: new Vector2() }, uR: { value: 1 }, uGrade: { value: new Vector3() }, uLook: { value: new Vector3() }, uFade: { value: new Vector4() }, uTime: { value: 0 } };
  constructor() {
    const step = tiny ? 2.1 : light ? 1.75 : 1.5, one = (fragmentShader: string) => { const s = new Scene(), q = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: HEAD + "in vec2 v;out vec4 o;uniform sampler2D uA,uB,uC;uniform vec2 uPx;uniform float uR;" + fragmentShader })); q.frustumCulled = false; s.add(q); this.sets.push(s); };
    // half the size. Of four dots the one that lies most in front decides how far the disc of this place reaches; one that is far too bright does not flicker
    one(`void main(){vec4 s=vec4(0.);float w=0.,near=1.;for(int i=0;i<4;i++){vec4 c=texelFetch(uA,ivec2(gl_FragCoord.xy)*2+ivec2(i&1,i>>1),0);float k=1./(1.+.18*max(c.r,max(c.g,c.b)));s+=vec4(c.rgb*k,c.a*k);w+=k;near=min(near,c.a);}s/=w;o=vec4(min(s.rgb,vec3(60.)),near<-.02?min(near,s.a):s.a);}`);
    one(`void main(){vec4 m=textureLod(uB,v,0.);float mine=abs(m.a)*uR;vec3 c=m.rgb;float n=1.,front=0.,r=${step.toFixed(2)},a=hash(gl_FragCoord.xy)*.6;
  for(int i=0;i<96;i++){if(r>uR)break;a+=2.39996323;vec4 s=textureLod(uB,v+vec2(cos(a),sin(a))*r*uPx,0.);float size=abs(s.a)*uR;if(s.a>m.a)size=min(size,mine*2.);float k=smoothstep(r-.6,r+.6,size);c+=mix(c/n,s.rgb,k);n+=1.;front+=s.a<0.?k:0.;r+=${step.toFixed(2)}*${step.toFixed(2)}/r;}
  o=vec4(c/n,clamp(front/n*3.,0.,1.));}`);
    one(FILM + `uniform vec3 uGrade,uLook;uniform vec4 uFade;uniform float uTime;
vec3 up(float l){vec2 e=exp2(l)*uPx*.5;return(textureLod(uC,v+e*vec2(-1.,-1.),l).rgb+textureLod(uC,v+e*vec2(1.,-1.),l).rgb+textureLod(uC,v+e*vec2(-1.,1.),l).rgb+textureLod(uC,v+e,l).rgb)*.25;}
void main(){vec4 a=textureLod(uA,v,0.),b=textureLod(uC,v,0.);
  // next to something sharp the picture stays as it is: its edge is smooth already, and what lies far behind is soft from the start
  float m=abs(a.a);for(int i=0;i<4;i++)m=min(m,abs(textureLod(uA,v+uPx*.5*vec2((i&1)*2-1,(i>>1)*2-1),0.).a));vec3 c=mix(a.rgb,b.rgb,clamp(max(m*uR-.45,b.a),0.,1.));c=min(c,vec3(80.));vec3 g=up(2.)*.30+up(3.5)*.34+up(5.)*.36;c=mix(c,g,uLook.x);vec2 p=(v-.5)*2.;c*=1.-uLook.y*smoothstep(.35,1.5,dot(p,p)*.75);c=film(c,uGrade);c=mix(c,uFade.rgb,uFade.a);o=vec4(c+(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.016,1.);}`);
  }
  /** open the lens: everything that is drawn from here on is caught */
  open(gl: WebGLRenderer, w: number, h: number) {
    if (!this.a || this.a.width !== w || this.a.height !== h) { this.free(); const soft = { type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, magFilter: LinearFilter } as const; this.a = new WebGLRenderTarget(w, h, { ...soft, samples: tiny ? 2 : 4, depthBuffer: true, minFilter: LinearFilter }); this.b = new WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { ...soft, depthBuffer: false, minFilter: LinearFilter }); this.c = new WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { ...soft, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); }
    gl.setRenderTarget(this.a); gl.clear();
  }
  /** close it: the picture appears where it should (null: on the page) */
  close(gl: WebGLRenderer, g: Glass, time: number, to: WebGLRenderTarget | null = null) {
    const { u } = this, a = this.a!, b = this.b!, c = this.c!; u.uPx.value.set(1 / b.width, 1 / b.height); u.uR.value = Math.max(1.5, WIDEST * b.height); u.uA.value = a.texture; gl.setRenderTarget(b); gl.render(this.sets[0], this.eye); u.uB.value = b.texture; gl.setRenderTarget(c); gl.render(this.sets[1], this.eye); u.uC.value = c.texture;
    u.uGrade.value.copy(g.grade); u.uLook.value.set(g.glow, g.corners, 0); u.uFade.value.copy(g.fade); u.uTime.value = time; gl.setRenderTarget(to); gl.render(this.sets[2], this.eye);
  }
  free() { this.a?.dispose(); this.b?.dispose(); this.c?.dispose(); this.a = this.b = this.c = undefined; }
}
