import { AddEquation, CustomBlending, DepthTexture, DstColorFactor, HalfFloatType, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Matrix4, NoColorSpace, OrthographicCamera, RGBAFormat, Scene, UnsignedByteType, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget, ZeroFactor, type Texture, type WebGLRenderer } from "three";
import { light } from "../engine/light";

/* The light of a quiet room: the sun comes through a big window with a tree in front of it, and everything else comes from the
   bright window, the walls, and the paper that lies under the toys. All lengths in centimetres. */

/** what a small piece of paper gets from the room, for every way it can face (studio/sky.py) */
const ROOM = [[3.6309, 3.9471, 4.2636], [2.1731, 2.3347, 2.6309], [-1.3444, -1.7446, -2.1249], [-1.4166, -1.9038, -2.3551], [-.5712, -.7698, -1.0294], [-.5227, -.6866, -.9029], [-.0268, -.0326, -.0609], [.4646, .6432, .8020], [.0486, .1037, .0845]].map((c) => new Vector3(c[0], c[1], c[2]).divideScalar(Math.PI));
/* and a big white card that somebody holds in front of everything, a little to the right */
{ const [x, y, z] = [.42, .30, .857], Y = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], A = [1, .667, .667, .667, .25, .25, .25, .25, .25], c = [1.15, .98, .78]; ROOM.forEach((v, i) => { const k = Y[i] * A[i] * 2.1; v.x += k * c[0]; v.y += k * c[1]; v.z += k * c[2]; }); }

export const SUN = /* glsl */ `
uniform vec3 uSun,uSunC,uFill,uFloor,uSH[9];uniform sampler2D uRoom,uLeaves,uMask,uNear;uniform highp sampler2DShadow uShade;uniform mat4 uShadeM;
uniform vec4 uShadeK; // one dot of it, dots per cm, how soft per cm of height, how high the floor lies
uniform vec4 uNearM;  // the middle of the picture of the floor (x, z), half its size, how much
uniform vec4 uLeaf;   // size of the tree's shadow, how much of it, and how the wind moves it
/** what one sees above the table when one looks that way */
vec3 room(vec3 d,float l){vec2 p=d.xz/sqrt(1.+max(d.y,0.));p*=min(1.,.985/max(length(p),1e-4));vec3 c=textureLod(uRoom,vec2(p.x*.5+.5,.5-p.y*.5),l).rgb;return c*c*12.*uFill;}
vec3 soft(vec3 n){return max(vec3(.03),uSH[0]*.282095+.488603*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+1.092548*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[8]*.546274*(n.x*n.x-n.y*n.y))*uFill;}
uniform vec4 uAir[2]; // low down and from which distance on; higher up and how quickly
vec3 air(vec3 d){return mix(uAir[0].rgb,uAir[1].rgb,smoothstep(0.,uAir[1].w,d.y));}
vec3 distant(vec3 c,vec3 v,float z){z*=sqrt(max(1.-v.y*v.y,0.));return mix(air(-v),c,exp(-sq(max(z-uAir[0].w*.25,0.)/uAir[0].w)));}
uniform vec4 uDotAt;
vec3 byDot(vec3 w,vec3 n){vec3 d=uDotAt.xyz-w;float l=max(length(d),uDotAt.w*1.001),k=sat(dot(n,d)/l*uDotAt.w*uDotAt.w/(l*l));return 1.-k*vec3(.80,.94,.93);}
uniform int uLitN;uniform vec4 uLit[6];uniform vec3 uLitC[6]; // where, how soft; its colour and how strong it is at one centimetre
/** what small lights do. shine: their reflection in something glossy */
vec3 lamps(vec3 w,vec3 n,vec3 v,float gloss,out vec3 shine){shine=vec3(0.);vec3 s=vec3(0.);float p=mix(18.,420.,gloss);for(int i=0;i<uLitN;i++){vec3 d=uLit[i].xyz-w;float q=dot(d,d),l=sqrt(q);d/=l;vec3 c=uLitC[i]/(q+uLit[i].w);s+=c*sat(dot(n,d)*.85+.15);float h=max(dot(n,normalize(v+d)),0.);shine+=c*pow(h,p)*(p+8.)*.02*smoothstep(0.,.2,dot(n,d));}return s;}
float leaves(vec3 w){if(uLeaf.y<=0.)return 1.;vec2 p=(w.xz-uSun.xz*(w.y/uSun.y))/uLeaf.x;float a=textureLod(uLeaves,p+uLeaf.zw,0.).r*textureLod(uLeaves,p*.73+uLeaf.wz*.6+.37,0.).g;return mix(1.,a,uLeaf.y);}
/** a spot on a toy: does the sun reach it? */
float sunOn(vec3 w,vec3 n){vec3 p=(uShadeM*vec4(w+n*(.03+1.7/uShadeK.y),1.)).xyz*.5+.5;if(any(lessThan(p,vec3(.003)))||any(greaterThan(p,vec3(.997))))return 1.;float s=0.,k=uShadeK.x;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*1.5-.75;s+=texture(uShade,vec3(p.xy+e*k,p.z-.0004));}return s*.25;}
vec2 from(vec3 w){return(uShadeM*vec4(w,1.)).xy*.5+.5;}
/** how much stands between the floor and the sun, seen with half closed eyes */
float veiled(vec3 w,float l){vec2 p=from(w),b=min(p,1.-p);return textureLod(uMask,p,l).g*smoothstep(0.,.02,min(b.x,b.y));}
/** a spot on the floor. The higher the thing is that stands in the way, the softer its shadow */
float onFloor(vec3 w){vec2 p=from(w),b=min(p,1.-p);float in_=smoothstep(0.,.02,min(b.x,b.y));if(in_<=0.)return 1.;
  vec2 a=textureLod(uMask,p,4.2).rg;if(a.g<.0015)return 1.;float h=a.r/a.g,R=max(1.1,h*uShadeK.z*uShadeK.y);a=textureLod(uMask,p,clamp(log2(R)+.6,0.,6.)).rg;if(a.g>.0005){h=mix(h,a.r/a.g,.75);R=max(1.1,h*uShadeK.z*uShadeK.y);}
  float l=max(0.,log2(R)-.55),s=textureLod(uMask,p,l).g*.25;for(int i=0;i<6;i++){float t=float(i)*1.0472+.35;s+=textureLod(uMask,p+vec2(cos(t),sin(t))*R*.72*uShadeK.x,l).g*.125;}return 1.-sat(s)*in_;}
/** how dark the floor is next to the feet of what stands there, and a little of its colour */
vec3 near(vec2 q,float l){vec2 p=(q-uNearM.xy)/uNearM.z*.5+.5;if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return vec3(1.);vec2 b=min(p,1.-p);return mix(vec3(1.),textureLod(uNear,p,l).rgb,uNearM.w*smoothstep(0.,.04,min(b.x,b.y)));}
/** the light that the floor itself sends back, seen from far enough away */
vec3 floorAt(vec3 g,float l){return uFloor*(uSunC*uSun.y*(1.-veiled(g,l))*mix(1.,.72,uLeaf.y)+soft(vec3(0.,1.,0.))*near(g.xz,l*.6));}
`;

export class Sun {
  /** everything that throws a shadow; everything that darkens the floor around its feet */
  readonly casters = new Scene(); readonly feet = new Scene(); readonly size = light ? 1024 : 1536;
  private rt: WebGLRenderTarget; private low: WebGLRenderTarget; private cam = new OrthographicCamera(-1, 1, 1, -1, .1, 10);
  readonly u;
  constructor(art: { room: Texture; leaves: Texture }) {
    const d = new DepthTexture(this.size, this.size, UnsignedIntType); d.compareFunction = LessEqualCompare; d.minFilter = d.magFilter = LinearFilter;
    this.rt = new WebGLRenderTarget(this.size, this.size, { type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, depthTexture: d, depthBuffer: true, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    this.low = new WebGLRenderTarget(512, 512, { type: UnsignedByteType, format: RGBAFormat, colorSpace: NoColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    this.u = { uSun: { value: new Vector3(-.62, .62, -.50).normalize() }, uSunC: { value: new Vector3(7.6, 6.5, 4.95) }, uFill: { value: new Vector3(1.9, 1.9, 1.9) }, uFloor: { value: new Vector3(.86, .80, .69) }, uSH: { value: ROOM }, uRoom: { value: art.room as unknown }, uLeaves: { value: art.leaves as unknown }, uMask: { value: this.rt.texture as unknown }, uNear: { value: this.low.texture as unknown }, uShade: { value: d as unknown }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector4(1 / this.size, 1, .11, 0) }, uNearM: { value: new Vector4(0, 0, 1, 1) }, uLeaf: { value: new Vector4(64, .62, 0, 0) }, uDotAt: { value: new Vector4(0, -99, 0, 1) }, uLitN: { value: 0 }, uLit: { value: Array.from({ length: 6 }, () => new Vector4()) }, uLitC: { value: Array.from({ length: 6 }, () => new Vector3()) }, uAir: { value: [new Vector4(4.6, 4.15, 3.4, 170), new Vector4(3.9, 3.75, 3.4, .45)] } };
  }
  /** the wind in the tree */
  wind(t: number) { const l = this.u.uLeaf.value; l.z = .010 * Math.sin(t * .53) + .006 * Math.sin(t * 1.37 + 1); l.w = .008 * Math.sin(t * .41 + 2) + .004 * Math.sin(t * 1.9); }
  /** two pictures before the picture: from the sun, and from straight above. mid: the middle of what matters, r: how far around it, tall: the highest thing in it */
  take(gl: WebGLRenderer, mid: Vector3, r: number, tall = 20, rx = r) {
    const c = this.cam, L = this.u.uSun.value, deep = r * 2 + tall * 2; c.left = -rx; c.right = rx; c.top = r; c.bottom = -r; c.near = .1; c.far = deep * 2; c.position.copy(mid).addScaledVector(L, deep); c.up.set(0, 1, 0); c.lookAt(mid); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    // whole dots only: otherwise the edges tremble when the eye moves
    const s = this.size / 2, o = new Vector3(0, 0, 0).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix); c.projectionMatrix.elements[12] += Math.round(o.x * s) / s - o.x; c.projectionMatrix.elements[13] += Math.round(o.y * s) / s - o.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.u.uShadeM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.u.uShadeK.value.y = this.size / (r * 2); const was = gl.getRenderTarget(); gl.setClearColor(0x000000, 0); gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.casters, c);
    /* whoever darkens the floor finds its place in this picture by itself (uNearM) */ this.u.uNearM.value.set(mid.x, mid.z, Math.max(r, rx), 1);
    gl.setClearColor(0xffffff, 1); gl.setRenderTarget(this.low); gl.clear(); gl.render(this.feet, c); gl.setRenderTarget(was); gl.setClearColor(0x000000, 1);
  }
}
/** one thing after another makes the floor darker */
export const DARKER = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: ZeroFactor, depthTest: false, depthWrite: false, transparent: true } as const;
