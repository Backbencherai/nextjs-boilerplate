import { GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, type PerspectiveCamera, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { tex } from "../engine/tex";
import { FOGS } from "./above";

/* The one moment when the eye looks up from the small things and sees the whole pond: lotus, trees, the sun in the mist. The
   picture is from studio/garden.py; the water in it moves, and the mist rises. */
const L = -48, R = 48, D = -34, U = 50;
export class View {
  readonly mesh: Mesh; readonly u = { uView: { value: null as Texture | null }, uTan: { value: new Vector2() }, /** where the middle of the picture sits on the screen */ uOff: { value: new Vector2() }, uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() }, uTime: { value: 0 }, uFog: { value: new Vector4(0, 0, 1, 0) }, uFogC: { value: new Vector3(1.55, 1.12, .74) }, /** where the sun stands; how much mist lies on the water */ uSunAt: { value: new Vector3() }, uMist: { value: 1 } };
  constructor(sun: [number, number]) {
    const [a, e] = sun.map((v) => (v * Math.PI) / 180); this.u.uSunAt.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    this.mesh = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: true, depthWrite: false, uniforms: this.u, vertexShader: "in vec3 position;uniform vec3 uX,uY,uZ;uniform vec2 uTan,uOff;out vec3 vD;out vec2 vS;void main(){vec2 t=(position.xy-uOff)*uTan;vD=uX*t.x+uY*t.y-uZ;vS=position.xy*uTan/uTan.y;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `${HEAD}in vec3 vD;in vec2 vS;out vec4 o;uniform sampler2D uView;uniform vec3 uSunAt;uniform float uMist;${FOGS}
vec3 seen(vec2 a){vec3 s=texture(uView,clamp(vec2((a.x-(${L.toFixed(1)}))/${(R - L).toFixed(1)},1.-(${U.toFixed(1)}-a.y)/${(U - D).toFixed(1)}),vec2(.001),vec2(.999))).rgb;s*=s;return s/(1.004-s);}
void main(){vec3 d=normalize(vD);vec2 a=vec2(degrees(atan(d.x,-d.z)),degrees(asin(clamp(d.y,-1.,1.))));vec3 more=vec3(0.);float far=acos(clamp(dot(d,uSunAt),-1.,1.));
  if(a.y<-.35){ // the water: small waves move what is mirrored in it, and the sun breaks into sparks
    vec2 p=vec2(d.x,-d.z)/-d.y*.17;float near=smoothstep(-1.5,-14.,a.y),t=uTime;vec2 q=p*vec2(5.,9.)+vec2(t*.10,-t*.22),k=p*vec2(17.,30.)+vec2(-t*.3,t*.5);float e=.12;vec2 s=vec2(n2(q+vec2(e,0.))-n2(q),n2(q+vec2(0.,e))-n2(q))/e,z=vec2(n2(k+vec2(e,0.))-n2(k),n2(k+vec2(0.,e))-n2(k))/e;
    s=s*.75+z*.30;a+=vec2(s.x*.75,s.y*2.1)*near;a.y=min(a.y,-.3);vec3 n=normalize(vec3(s.x*.035,1.,s.y*.05)),r=reflect(d,n);float h=max(dot(r,uSunAt),0.);more=vec3(1.,.72,.42)*(pow(h,2600.)*26.+pow(h,240.)*.55)*smoothstep(-.4,-2.,a.y);}
  vec3 c=seen(a)+more;
  // mist lies on the water and rises slowly
  float g=1.+2.6*exp(-far*3.4),low=exp(-abs(a.y+1.)/(3.2+4.*uFog.w)),m=fbm(vec2(a.x*.07-uTime*.035,a.y*.16-uTime*.10)),m2=fbm(vec2(a.x*.16+uTime*.05,a.y*.30-uTime*.17)+m);c=mix(c,vec3(.98,.70,.46)*.62*g,clamp(uMist*low*smoothstep(.22,.80,m*.7+m2*.4),0.,.9));
  c+=vec3(1.,.66,.36)*(exp(-far*far*90.)*1.2+exp(-far*4.)*.16);
  o=vec4(fogged(c,vS),0.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 100;
  }
  async load() { this.u.uView.value ??= await tex("/garden/pond-view.webp", { mips: true }); }
  see(cam: PerspectiveCamera, time: number) { const e = cam.matrixWorld.elements, q = cam.projectionMatrix.elements, t = Math.tan((cam.fov * Math.PI) / 360); this.u.uTan.value.set(t * cam.aspect, t); this.u.uOff.value.set(-q[8], -q[9]); this.u.uX.value.set(e[0], e[1], e[2]); this.u.uY.value.set(e[4], e[5], e[6]); this.u.uZ.value.set(e[8], e[9], e[10]); this.u.uTime.value = time; }
}
