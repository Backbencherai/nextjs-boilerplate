import { GLSL3, Matrix4, Mesh, PlaneGeometry, RawShaderMaterial, Vector3, Vector4, type PerspectiveCamera, type Texture } from "three";
import { FOCUS, HEAD } from "../engine/glsl";
import { SUN } from "./sun";
import type { Uniforms } from "./wood";

/* The floor of this world is paper: one endless cream sheet, and coloured ones that somebody has laid on top of it. */
export type Sheet = { /** a disc: w is its radius */ round?: boolean; /** middle */ x: number; z: number; /** half its size */ w: number; h?: number; turn?: number; color: Vector3; /** how high it lies, for the small shadow at its edge */ up?: number; /** round sheets can be cut into petals (how many, how deep), and have a row of dots printed along the edge (how many, how large, how far in) */ petals?: [number, number]; dots?: [number, number, number]; ink?: Vector3; /** lines across the middle of a rectangle: how many, half their length, how wide (1: as wide as the gap) */ dashes?: [number, number, number?] };
export const MOST = 9;
const FRAG = `${HEAD}${SUN}${FOCUS}uniform sampler2D uPaper,uGrain;uniform vec3 cameraPosition;uniform vec4 uSheet[${MOST}],uTurn[${MOST}];uniform vec3 uTint[${MOST}],uInk[${MOST}];uniform vec4 uEdge[${MOST}];uniform vec3 uWet;in vec3 vW;out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec3 v=cameraPosition-vW;float z=length(v);v/=z;vec3 base=uFloor;float shade=1.,lie=0.,seed=0.;vec2 L=-uSun.xz/uSun.y;float px=max(fwidth(vW.x),fwidth(vW.z));
  for(int i=0;i<${MOST};i++){if(uSheet[i].z<=0.)continue;float c=uTurn[i].x,s=uTurn[i].y,up=uTurn[i].z;vec2 p=vW.xz-uSheet[i].xy,q=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);bool disc=uTurn[i].w>.5;vec4 E=uEdge[i];float th=disc?atan(p.x,p.y)/(2.*PI):0.,rim=uSheet[i].z,pr=0.;if(disc&&E.x>0.){rim+=E.y*(sqrt(abs(cos(th*E.x*PI)))-1.);}float d=disc?(length(p)-rim)*(E.y>0.?.86:1.):box(q,uSheet[i].zw,.06);
    if(disc&&E.z>0.){float n=E.z,a=(fract(th*n)-.5)/n*2.*PI,l=length(p);pr=sat(.5-(length(vec2(l-(uSheet[i].z-uTurn[i].x),a*l))-E.w)/px);}
    vec2 l=p-L*up;float e=disc?(length(l)-rim)*(E.y>0.?.86:1.):box(vec2(l.x*c+l.y*s,-l.x*s+l.y*c),uSheet[i].zw,.06);float in_=sat(.5-d/px);
    // the edge of the sheet lifts a little: a thin shadow next to it, and a thin bright line on it
    shade=mix(shade*(1.-.62*smoothstep(up*.9+px,-up*.4,e))*(1.-.22*exp(-max(d,0.)*3.5)),1.,in_);if(!disc&&E.z>0.){float n=E.z*.5/uSheet[i].z,a=abs(fract(q.x*n)-.5)/n;pr=sat(.5+(.25/n*E.x-a)/px)*sat(.5+(E.w-abs(q.y))/px);}base=mix(base,mix(uTint[i],uInk[i],pr*.92),in_);lie=mix(lie,smoothstep(.09+px,0.,abs(d+.03))*.05,in_);seed=mix(seed,float(i)+1.,in_);}
  vec2 uv=vW.xz/13.+seed*.37;vec3 t=texture(uPaper,uv).rgb;float far=exp(-z*.012);vec3 n=normalize(vec3((t.r-.5)*.42*far,1.,(.5-t.g)*.42*far));float big=texture(uGrain,vW.xz*.004).a,mid=texture(uGrain,vW.xz*.021+.4).r;
  base*=(t.b/.80)*(.965+.05*big+.03*mid);
  float sh=onFloor(vW)*shade*leaves(vW);vec3 S=uSunC*max(dot(n,uSun),0.)*sh,A=soft(n)*near(vW.xz,0.)*mix(1.,shade,.4);
  vec3 shine;A+=lamps(vW,n,v,.1,shine)*near(vW.xz,0.)*mix(1.,shade,.5);vec3 c=base*(S+A)+lie*(S+A)+shine*.05;
  // paper is not quite dull: seen from very low it shines a little
  float F=pow(1.-max(dot(n,v),0.),5.);c+=room(normalize(reflect(-v,vec3(0.,1.,0.))+vec3(0.,.25,0.)),5.)*F*.20*near(vW.xz,2.);
  o=vec4(distant(c,v,z),blur(z));}`;
/** and behind it: the paper bends up into the light */
const BACK = `${HEAD}${SUN}${FOCUS}uniform mat4 uUnview;in vec2 vQ;out vec4 o;void main(){vec4 p=uUnview*vec4(vQ,1.,1.);vec3 d=normalize(p.xyz/p.w);vec3 c=air(d);/* the window throws some of its light on the wall, too */vec2 w=vec2(atan(d.x,-d.z)*1.1,d.y*1.9);float l=textureLod(uLeaves,w*.42+uLeaf.zw*.6,2.5).r*textureLod(uLeaves,w*.3+.4,2.).g;c*=1.+(l-.45)*.20*smoothstep(.02,.22,d.y);o=vec4(c,uFocus.w);}`;
export class Floor {
  readonly mesh: Mesh; readonly back: Mesh; readonly u; private un = { value: new Matrix4() };
  constructor(shared: Uniforms, paper: Texture, size = 1200) {
    this.u = { uPaper: { value: paper as unknown }, uSheet: { value: Array.from({ length: MOST }, () => new Vector4()) }, uTurn: { value: Array.from({ length: MOST }, () => new Vector4(1, 0, .05, 0)) }, uTint: { value: Array.from({ length: MOST }, () => new Vector3(1, 1, 1)) }, uInk: { value: Array.from({ length: MOST }, () => new Vector3(1, 1, 1)) }, uEdge: { value: Array.from({ length: MOST }, () => new Vector4()) }, uWet: { value: new Vector3() } };
    const g = new PlaneGeometry(size, size); g.rotateX(-Math.PI / 2); this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...shared, ...this.u } as Uniforms, vertexShader: `${HEAD}in vec3 position;uniform mat4 viewMatrix,projectionMatrix,modelMatrix;out vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: FRAG })); this.mesh.frustumCulled = false;
    this.back = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthWrite: false, depthTest: true, uniforms: { ...shared, uUnview: this.un } as Uniforms, vertexShader: `${HEAD}in vec3 position;out vec2 vQ;void main(){vQ=position.xy;gl_Position=vec4(position.xy,1.,1.);}`, fragmentShader: BACK })); this.back.frustumCulled = false; this.back.renderOrder = -1;
  }
  /** where the eye looks */
  look(c: PerspectiveCamera) { this.mesh.position.set(c.position.x, 0, c.position.z); this.mesh.updateMatrixWorld(); const m = c.matrixWorld.clone(); m.elements[12] = m.elements[13] = m.elements[14] = 0; this.un.value.multiplyMatrices(m, c.projectionMatrixInverse); }
  sheet(i: number, s: Sheet | null) { const a = this.u.uSheet.value[i]; if (!s) { a.set(0, 0, 0, 0); return; } a.set(s.x, s.z, s.w, s.h ?? s.w); this.u.uTurn.value[i].set(Math.cos(s.turn ?? 0), Math.sin(s.turn ?? 0), s.up ?? .05, s.round ? 1 : 0); this.u.uTint.value[i].copy(s.color); this.u.uInk.value[i].copy(s.ink ?? s.color); this.u.uEdge.value[i].set(s.petals?.[0] ?? 0, s.petals?.[1] ?? 0, s.dots?.[0] ?? 0, s.dots?.[1] ?? 0); if (s.round) this.u.uTurn.value[i].x = s.dots?.[2] ?? 1; else if (s.dashes) this.u.uEdge.value[i].set(s.dashes[2] ?? 1, 0, s.dashes[0], s.dashes[1]); }
}
