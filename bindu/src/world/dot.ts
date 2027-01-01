import { BufferAttribute, DoubleSide, GLSL3, Matrix3, Mesh, PlaneGeometry, Quaternion, RawShaderMaterial, Vector3, Vector4 } from "three";
import { FOCUS, HEAD } from "../engine/glsl";
import { DARKER, SUN } from "./sun";
import { CASTED, HIDES, LACQUER, type Uniforms } from "./wood";
import { Work } from "./kit";

/* The dot. A small ball of wood with many coats of red lac. It is the only red thing in the world, and it has a heart of its own:
   it rolls, hops, makes itself small, and stretches when it is curious. */
export const R = 1.1;
/** squeezed along `uSqueeze.xyz` by w (and wider the other way) */
const PLACE = /* glsl */ `in vec3 position;uniform vec4 uBall,uSqueeze;uniform mat3 uRoll;uniform mat4 viewMatrix,projectionMatrix;
vec3 squeezed(vec3 p){vec3 a=uSqueeze.xyz;float k=uSqueeze.w,d=dot(p,a);float l=1.-k,w=1./sqrt(max(l,.2));return a*d*l+(p-a*d)*w;}`;
const VERT = `${HEAD}${PLACE}out vec3 vW,vN,vP;void main(){vec3 p=position,q=squeezed(p*uBall.w);vec3 a=uSqueeze.xyz;float l=1.-uSqueeze.w,w=1./sqrt(max(l,.2)),d=dot(p,a);vN=normalize(a*d/l+(p-a*d)/w);vP=p*uRoll;vW=q+uBall.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const FRAG = `#define SEES\n${HEAD}${SUN}${FOCUS}${LACQUER}uniform vec3 cameraPosition;uniform vec4 uBall;uniform vec3 uRed,uWarm;in vec3 vW,vN,vP;out vec4 o;
void main(){vec3 v=cameraPosition-vW;float z=length(v);v/=z;vec3 n=normalize(vN),p=normalize(vP);
  // turned on a lathe: fine rings around one line through the middle, and two pale spots where it was held
  float a=acos(clamp(p.y,-1.,1.)),h=textureLod(uGrain,vec2(a*.83,.31),0.).b,s=textureLod(uGrain,vec2(a*.36,.77),0.).r,fine=exp(-z*.02),pole=min(a,PI-a);
  vec3 t=p.y*p-vec3(0.,1.,0.);t/=max(length(t),.05);n=normalize(n+(h-.5)*.05*fine*t);
  float held=smoothstep(.115,.085,pole);vec3 base=uRed*(.86+.20*s+.06*(h-.5));vec2 m=vec2(atan(p.z,p.x)*.9,a*.25);base*=.93+.12*textureLod(uGrain,m*vec2(1.,.4),1.).g;base=mix(base,vec3(.60,.36,.19)*(.7+.5*textureLod(uGrain,p.xz*.9,0.).g),held*.85);
  float foot=sat((vW.y-uShadeK.w)/(uBall.w*1.5));vec3 close=vec3(mix(.28,1.,smoothstep(0.,1.,foot*.62+.38*sat(n.y*.5+.5))));
  float sh=dot(n,uSun)>-.05?sunOn(vW,n)*leaves(vW):0.;
  vec3 c=lacquer(vW,n,v,base,mix(1.,.3,held),0.,sh,close,uBall.w);c+=uWarm*(.35+.65*pow(max(dot(n,v),0.),1.5));
  o=vec4(c,blur(z));}`;
const FEET = `${HEAD}${PLACE}uniform vec4 uNearM,uShadeK;out vec2 vQ;void main(){float far=uBall.w*2.5+2.;vQ=position.xy*far;gl_Position=vec4((uBall.xz+vQ-uNearM.xy)/uNearM.z,0.,1.);}`;
const FOOT = `${HEAD}${HIDES}uniform vec4 uBall,uShadeK;in vec2 vQ;out vec4 o;void main(){float y=max(0.,uBall.y-uBall.w-uShadeK.w),d=length(vQ),r=uBall.w,k=hides(d,r,r+y);k+=exp(-max(d-r*.5,0.)*3.)*.45*exp(-y*3.);float e=1.-smoothstep(.75,1.,d/(r*2.5+2.));k=min(k,.95)*e;
  // red light creeps over the paper around it
  o=vec4(1.-k*vec3(.86,.975,.97)-e*.13*exp(-max(d-r*.6,0.)*.55)*vec3(0.,1.,.95),1.);}`;

export class Dot {
  readonly mesh: Mesh; readonly cast: Mesh; readonly feet: Mesh; readonly at = new Vector3(0, R, 0); readonly turn = new Quaternion();
  readonly u = { uBall: { value: new Vector4(0, R, 0, R) }, uSqueeze: { value: new Vector4(0, 1, 0, 0) }, uRoll: { value: new Matrix3() }, uRed: { value: new Vector3(.60, .0075, .014) }, uWarm: { value: new Vector3() } };
  constructor(shared: Uniforms, around: Uniforms) {
    const w = new Work(); w.ball(1, 0, { n: 64, m: 40 }); const g = w.done(); g.deleteAttribute("work"); g.deleteAttribute("normal"); const uniforms = { ...shared, ...around, ...this.u } as Uniforms, one = (vertexShader: string, fragmentShader: string, more = {}) => new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, ...more });
    this.mesh = new Mesh(g, one(VERT, FRAG)); this.cast = new Mesh(g, one(`${HEAD}${PLACE}out float vH;void main(){vec3 w=squeezed(position*uBall.w)+uBall.xyz;vH=w.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, CASTED, { side: DoubleSide })); const q = new PlaneGeometry(2, 2); this.feet = new Mesh(q, one(FEET, FOOT, { ...DARKER, side: DoubleSide })); for (const m of [this.mesh, this.cast, this.feet]) m.frustumCulled = false; void BufferAttribute;
  }
  /** it has rolled so far (x, z): the ball turns with it */
  roll(dx: number, dz: number) { const l = Math.hypot(dx, dz); if (l < 1e-6) return; const q = new Quaternion().setFromAxisAngle(new Vector3(dz / l, 0, -dx / l), l / this.u.uBall.value.w); this.turn.premultiply(q).normalize(); }
  /** everything about it goes to the chip */
  apply() { const b = this.u.uBall.value; b.x = this.at.x; b.y = this.at.y; b.z = this.at.z; const { x, y, z, w } = this.turn; this.u.uRoll.value.set(1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)); }
}
