import { AdditiveBlending, GLSL3, LatheGeometry, Mesh, PlaneGeometry, RawShaderMaterial, Vector2, Vector3 } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U } from "../sky/mood";
import { ENAMEL } from "./enamel";
import { SHADE, shade } from "./shade";

/* A small clay lamp, the kind that stands in every doorway at Diwali. */
function bowl() {
  const P: [number, number][] = [[0, .012], [.26, 0], [.34, .02], [.52, .13], [.78, .30], [.96, .42], [1, .455], [.985, .48], [.93, .475], [.74, .36], [.48, .24], [.22, .19], [0, .18]], g = new LatheGeometry(P.map(([x, y]) => new Vector2(x, y)), 48), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, z), f = Math.atan2(x, z), q = Math.exp(-((f / .34) ** 2)) * Math.max(0, r - .5) * 2; a.setXYZ(i, x * (1 - .25 * q), y + q * .03, z + q * .36); } g.computeVertexNormals(); return g;
}
export class Lamp {
  readonly mesh: Mesh; readonly flame: Mesh; readonly u = { uFire: { value: 0 }, uAt: { value: new Vector3() }, uBig: { value: 1 } };
  /** r: how wide the bowl is, half of it */
  constructor(readonly r: number) {
    const all = { ...U, ...shade.u, uLens: lens, ...this.u }; this.u.uBig.value = r;
    this.mesh = new Mesh(bowl(), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: all, vertexShader: `${HEAD}in vec3 position,normal;uniform mat4 modelMatrix,projectionMatrix,viewMatrix;out vec3 vW,vN,vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${SHADE}${ENAMEL}${LENS}
in vec3 vW,vN,vP;out vec4 o;uniform vec3 cameraPosition;uniform float uFire;
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=-n;float r=length(vP.xz);vec3 base=mix(vec3(.50,.17,.075),vec3(.62,.23,.10),hash(floor(vP.xz*70.))*.35);float rim=smoothstep(.40,.47,vP.y);base=mix(base,vec3(.86,.80,.70),smoothstep(.41,.425,vP.y)*smoothstep(.452,.437,vP.y)*step(.8,r));float oil=smoothstep(.84,.80,r)*step(.10,n.y);vec3 c=enamel(base,n,V,mix(.62,.12,oil),shaded(vW,n),1.-.5*exp(-vP.y*9.),.0);
  vec3 q=vec3(0.,.62,.86)-vP;float d=length(q);c+=base*vec3(1.,.55,.22)*uFire*3.2*max(dot(n,q/d),0.)/(.12+d*d);c+=vec3(1.,.5,.2)*uFire*oil*.9;o=vec4(film(c),melt(length(cameraPosition-vW)));}`, side: 2 })); this.mesh.scale.setScalar(r); this.mesh.frustumCulled = false;
    this.flame = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, uniforms: { ...U, uLens: lens, ...this.u }, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uAt;uniform float uBig;out vec2 vQ;void main(){vQ=position.xy;vec4 e=viewMatrix*vec4(uAt,1.);e.xy+=position.xy*uBig*2.6;gl_Position=projectionMatrix*e;}`, fragmentShader: `${HEAD}in vec2 vQ;out vec4 o;uniform float uFire,uTime;
void main(){vec2 q=vQ*2.6;float w=sin(uTime*7.3)*.5+sin(uTime*11.9+1.)*.3+sin(uTime*3.1)*.6;q.x-=.05*w*max(q.y+.3,0.);float h=q.y+.10,l=1.02+.06*sin(uTime*9.);float s=h>0.?.155*pow(max(0.,1.-h/l),.72)*(1.-exp(-h*9.)*.55):0.;float a=s>0.?smoothstep(s,s*.45,abs(q.x))*smoothstep(0.,.05,h):0.;vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.93,.70),smoothstep(.0,.75,a)*smoothstep(1.02,.25,h/l));c=mix(c,vec3(.25,.35,1.),smoothstep(.10,.0,h)*.5);float glow=exp(-dot(q-vec2(0.,.35),q-vec2(0.,.35))*2.6)*.26+exp(-length(q-vec2(0.,.35))*2.4)*.16;glow*=smoothstep(2.6,1.4,length(q));o=vec4((c*a*1.15+vec3(1.,.55,.22)*glow)*uFire,0.);}` })); this.flame.frustumCulled = false; this.flame.renderOrder = 60;
  }
  place(x: number, y: number, z: number) { this.mesh.position.set(x, y, z); this.mesh.updateMatrixWorld(true); this.u.uAt.value.set(x, y + .56 * this.r, z + .98 * this.r); }
  set visible(v: boolean) { this.mesh.visible = v; this.flame.visible = v && this.u.uFire.value > .01; }
}
