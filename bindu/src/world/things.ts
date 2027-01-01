import { CanvasTexture, CubeCamera, DoubleSide, FrontSide, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, PlaneGeometry, RawShaderMaterial, RGBAFormat, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type IUniform, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer } from "three";
import { FOCUS, HEAD, UNFILM } from "../engine/glsl";
import { work } from "./kit";
import { DARKER, SUN } from "./sun";
import { CASTED, FRAG, HIDES, LACQUER, STICKS, type Uniforms } from "./wood";

/* Single things that go their own ways: they can be anywhere, turned in any direction. */
const MOVE = `in vec3 position,normal;in vec3 work;uniform mat4 uM;uniform mat4 viewMatrix,projectionMatrix;`;
const VERT = `${HEAD}${MOVE}uniform vec4 uHow;out vec3 vW,vN,vP,vK;flat out float vTone;flat out vec3 vC;flat out vec2 vL;void main(){vTone=work.x;vec4 w=uM*vec4(position,1.);vW=w.xyz;vN=mat3(uM)*normal;vP=position;vK=work;vC=uHow.xyz;vL=vec2(uHow.w,1.);gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAST = `${HEAD}${MOVE}out float vH;void main(){vec4 w=uM*vec4(position,1.);vH=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FEET = `${HEAD}in vec3 position;uniform mat4 uM;uniform vec4 uNearM,uFoot,uShadeK;out vec2 vQ;flat out vec4 vF;void main(){float y=max(0.,uM[3].y+uFoot.z-uShadeK.w),far=uFoot.x+uFoot.y*1.5+1.;vQ=position.xy*far;vF=vec4(uFoot.x,uFoot.y,y,1.);gl_Position=uFoot.w<.5?vec4(2.,2.,2.,1.):vec4((uM[3].xz+vQ-uNearM.xy)/uNearM.z,0.,1.);}`;
const FOOT = `${HEAD}${HIDES}in vec2 vQ;flat in vec4 vF;uniform vec3 uTone;out vec4 o;void main(){o=vec4(feet(length(vQ),vF.x,vF.y,vF.z,uTone),1.);}`;
const quad = new PlaneGeometry(2, 2);

export class Thing {
  readonly mesh: Mesh; readonly cast: Mesh; readonly feet: Mesh; readonly m = new Matrix4(); readonly at = new Vector3(); /** turned around y first, then leaning */ readonly turn = new Vector3(); s = 1; /** light that comes out of it */ readonly glow: IUniform<Vector3> = { value: new Vector3() }; readonly how: IUniform<Vector4>; readonly foot: IUniform<Vector4>;
  constructor(shape: BufferGeometry, shared: Uniforms, c: [number, number?, number?], foot: [number, number] | null, o: { frag?: string; vert?: string; shadow?: string; more?: Uniforms; luck?: number } = {}) {
    this.how = { value: new Vector4(c[0], c[1] ?? c[0], c[2] ?? c[0], o.luck ?? Math.random()) }; this.foot = { value: new Vector4(foot?.[0] ?? 0, foot?.[1] ?? 0, 0, foot ? 1 : 0) };
    const uniforms: Uniforms = { ...shared, ...o.more, uPal: { value: STICKS }, uM: { value: this.m }, uHow: this.how, uFoot: this.foot, uTone: { value: STICKS[c[0]] }, uGlow: this.glow }, one = (vertexShader: string, fragmentShader: string, more = {}) => new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, side: FrontSide, ...more });
    this.mesh = new Mesh(shape, one(o.vert ?? VERT, o.frag ?? FRAG)); this.cast = new Mesh(shape, one(o.shadow ?? CAST, CASTED, { side: DoubleSide })); this.feet = new Mesh(quad, one(FEET, FOOT, { ...DARKER, side: DoubleSide })); for (const m of [this.mesh, this.cast, this.feet]) { m.frustumCulled = false; /* nobody sees it before it stands somewhere */ m.visible = false; }
  }
  /** it is where it should be */
  put() { const { x, y, z } = this.turn, cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), s = this.s; this.m.set(s * (cy * cz + sy * sx * sz), s * (-cy * sz + sy * sx * cz), s * sy * cx, this.at.x, s * cx * sz, s * cx * cz, -s * sx, this.at.y, s * (-sy * cz + cy * sx * sz), s * (sy * sz + cy * sx * cz), s * cy * cx, this.at.z, 0, 0, 0, 1); return this; }
  show(on: boolean) { for (const m of [this.mesh, this.cast, this.feet]) m.visible = on; }
  free() { for (const m of [this.mesh, this.cast, this.feet]) { m.removeFromParent(); (m.material as RawShaderMaterial).dispose(); } this.mesh.geometry.dispose(); }
}

/** a block of wood with a print glued on its front */
export const PRINT = `${HEAD}${SUN}${FOCUS}${LACQUER}${UNFILM}uniform vec3 uPal[17],cameraPosition;uniform sampler2D uPic;uniform vec4 uSize;in vec3 vW,vN,vP,vK;flat in float vTone;flat in vec3 vC;flat in vec2 vL;out vec4 o;
void main(){vec3 v=cameraPosition-vW;float z=length(v);v/=z;vec3 n=normalize(vN);float sh=dot(n,uSun)>-.05?sunOn(vW,n)*leaves(vW):0.,foot=sat((vW.y-uShadeK.w)/2.);vec3 close=mix(vec3(.55),vec3(1.),smoothstep(0.,1.,foot))*byDot(vW,n);vec3 c;
  if(vTone>6.5&&vTone<7.5||vTone>8.5&&vTone<9.5){bool page=vTone>8.;vec2 uv=page?vK.yz:vP.xy/uSize.xy+vec2(.5,uSize.w);vec3 p=unfilm(texture(uPic,uv).rgb);
    // painted wood takes the light like every other piece
    if(uSize.z<0.){o=vec4(distant(lacquer(vW,n,v,pow(texture(uPic,uv).rgb,vec3(2.2))*-uSize.z,.42,0.,sh,close,2.5),v,z),blur(z));return;}
    // the picture itself is always well lit; sun and shade only play over it a little
    vec3 l=(page?byDot(vW,n):vec3(1.))*mix(page?.52:.80,1.06,min(1.,sh*max(dot(n,uSun),0.)*(page?1.55:1.3)))*mix(.80,1.,smoothstep(0.,1.,foot*1.6+.25));float nv=max(dot(n,v),.02);vec3 r=reflect(-v,n);float F=.04+.5*pow(1.-nv,5.);vec3 seen=mix(room(vec3(r.x,max(r.y,0.),r.z),2.6),uFloor*2.2,smoothstep(.1,-.1,r.y));c=p*l*uSize.z+seen*F*.35;}
  else if(vTone>2.5&&vTone<3.5)c=lacquer(vW,n,v,bare(vP,1.,vL.x),.12,0.,sh,close,2.);else{int id=vTone>9.5?int(vTone-9.5):vTone<.5?int(vC.x+.5):vTone<1.5?int(vC.y+.5):vTone<2.5?int(vC.z+.5):vTone<4.5?8:vTone<5.5?13:16;float paper=vTone>3.5&&vTone<4.5?1.:0.;vec3 b=mix(uPal[id],vec3(.84,.78,.66)*(.86+.2*textureLod(uGrain,vec2(vP.x*.02,vP.y*3.1),0.).b),paper);c=lacquer(vW,n,v,b,paper>.5?0.:.8,0.,sh,close,2.);}
  o=vec4(distant(c,v,z),blur(z));}`;
export class Block extends Thing {
  readonly pic: IUniform<Texture | null>; readonly size: IUniform<Vector4>; readonly w: number; readonly h: number;
  constructor(shared: Uniforms, w: number, h: number, d = 1.5) {
    const pic: IUniform<Texture | null> = { value: null }, size = { value: new Vector4(w, h, 1, 0) }, shape = work((q) => { q.box(w, h, d, .09, [3, 3, 7, 3, 3, 3]); }); super(shape, shared, [12, 12, 12], [Math.min(w, h) * .42, h * .7], { frag: PRINT, more: { uPic: pic, uSize: size } }); this.pic = pic; this.size = size; this.w = w; this.h = h;
  }
  free() { super.free(); this.pic.value?.dispose(); }
}
/** something drawn on a canvas, as a picture on the chip. The canvas can go afterwards */
export function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d")!; draw(g); const t = new CanvasTexture(c); t.colorSpace = ""; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; return t;
}

/** What the dot sees around itself: six small pictures, one after the other, so that it costs almost nothing */
export class Around {
  readonly rt = new WebGLCubeRenderTarget(112, { type: HalfFloatType, format: RGBAFormat, colorSpace: LinearSRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: true }); private eye = new CubeCamera(.3, 260, this.rt); private next = 0; private ready = false;
  readonly u = { uCube: { value: this.rt.texture as unknown }, uCubeOn: { value: 0 } };
  /** n: how many of the six sides are new */
  take(gl: WebGLRenderer, scene: Scene, hide: Mesh[], at: Vector3, focus: IUniform, n = 1) {
    if (!this.ready) { this.eye.coordinateSystem = gl.coordinateSystem; this.eye.updateCoordinateSystem(); this.ready = true; n = 6; } const was = gl.getRenderTarget(), vis = hide.map((m) => m.visible), f = focus.value; focus.value = [-1e5, 1, 1, 1]; hide.forEach((m) => (m.visible = false)); this.eye.position.copy(at); this.eye.updateMatrixWorld(true); gl.setClearColor(0x000000, 0);
    for (let i = 0; i < n; i++) { this.rt.texture.generateMipmaps = this.next === 5; gl.setRenderTarget(this.rt, this.next); gl.clear(); gl.render(scene, this.eye.children[this.next] as PerspectiveCamera); this.next = (this.next + 1) % 6; if (!this.next) this.u.uCubeOn.value = 1; }
    gl.setRenderTarget(was); hide.forEach((m, i) => (m.visible = vis[i])); focus.value = f; gl.setClearColor(0x000000, 1);
  }
}
void Vector2;
