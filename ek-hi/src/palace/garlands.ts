import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, type IUniform, type Texture } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import type { Shapes } from "./load";

/* The garlands. studio/palace.py has only strung beads there; in their places hang marigolds with all their petals
   (studio/marigold.py), which turn their face to whoever looks. They keep the light that was painted onto the beads. */
export const isFlower = (p: { soft: boolean; mat: string }) => p.soft && (p.mat === "marigold" || p.mat === "saffron" || p.mat === "pinkshoe");
export class Garlands {
  readonly mesh: Mesh;
  constructor(s: Shapes, map: Texture, shared: Record<string, IUniform>, T: number) {
    const P = s.soft.getAttribute("aP").array as Uint16Array, L = s.soft.getAttribute("aL").array as Uint8Array, K = s.soft.getAttribute("aK").array as Uint8Array, sum = new Map<number, number[]>();
    for (let i = 0; i < P.length; i += 4) { const id = P[i + 3]; if (!isFlower(s.pieces[id])) continue; const q = sum.get(id) ?? [0, 0, 0, 0, 0, 0]; if (!q[5]) sum.set(id, q); for (let k = 0; k < 4; k++) q[k] += L[i + k]; q[4] += K[i]; q[5]++; }
    const n = sum.size, C = new Float32Array(n * 4), I = new Float32Array(n * 4), l = new Float32Array(n * 4), k1 = new Float32Array(n); let i = 0; const rnd = (a: number) => { const v = Math.sin(a * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (const [id, q] of sum) { const p = s.pieces[id], h = Math.max(0, p.mid.y); C.set([p.mid.x, p.mid.y, p.mid.z, p.size * .36 * 1.34], i * 4); I.set([rnd(id), s.mats.indexOf(p.mat), p.part, p.part === 5 ? -9 : T * (.66 + .24 * Math.min(1, h / 7)) + rnd(id + 3) * .5], i * 4); for (let k = 0; k < 4; k++) l[i * 4 + k] = q[k] / q[5] / 255; k1[i++] = q[4] / q[5] / 255; }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [name, a, w] of [["aC", C, 4], ["aI", I, 4], ["aL", l, 4], ["aK", k1, 1]] as const) g.setAttribute(name, new InstancedBufferAttribute(a, w)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 20);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, alphaToCoverage: true, uniforms: { ...U, ...shared, uMap: { value: map } }, vertexShader: `${HEAD}
in vec2 position;in vec4 aC,aI,aL;in float aK;uniform mat4 projectionMatrix,viewMatrix,uPart[6];uniform vec3 uShift,cameraPosition;uniform vec4 uPaint[48];uniform float uBuild;out vec2 vT;out vec3 vV,vX,vY,vZ;flat out vec3 vC;flat out vec4 vL;flat out float vK;
void main(){float t=sat((uBuild-aI.w)/.6)-1.,g=t<=-1.?0.:1.+2.7*t*t*t+1.7*t*t;vec3 c=(uPart[int(aI.z+.5)]*vec4(aC.xyz,1.)).xyz+uShift,z=normalize(cameraPosition-c),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);
  float a=aI.x*6.2832,co=cos(a),si=sin(a);vX=x*co+y*si;vY=y*co-x*si;vZ=z;vec3 p=c+(vX*position.x+vY*position.y)*aC.w*g+z*aC.w*.45;
  vT=vec2((floor(fract(aI.x*7.)*3.999)+position.x*.496+.5)/4.,.5+position.y*.496);vV=cameraPosition-p;vC=uPaint[int(aI.y+.5)].rgb;vL=aL;vK=aK;gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec2 vT;in vec3 vV,vX,vY,vZ;flat in vec3 vC;flat in vec4 vL;flat in float vK;out vec4 o;uniform sampler2D uMap;uniform vec4 uTops,uNear;uniform float uTopLamp,uFoggy,uBuild;uniform vec3 uLow;
void main(){vec4 m=texture(uMap,vT);float a=sat((m.a-.5)/max(fwidth(m.a),.02)+.5);if(a<.02)discard;vec2 q=m.rg*2.-1.;vec3 N=normalize(vX*q.x+vY*q.y+vZ*sqrt(max(.02,1.-dot(q,q)))),V=normalize(vV);
  vec4 L=vL*vL*uTops;float K=vK*vK*uTopLamp;if(uBuild<7.7)L.x=max(L.x,(1.-smoothstep(5.4,7.7,uBuild))*.42);
  float sun=clamp(.34+1.35*dot(N,uSunDir),0.,1.8);vec3 lit=L.x*(1.05+.45*N.y)*(uSkyC+uFlash)+(L.y*uDayC+L.z*uSetC+L.w*uRiseC)*sun*1.15+K*uLampC*(.8+.3*dot(N,V));
  // deep between the petals the colour gets darker and redder, at their tips it is light
  vec3 base=pow(vC,vec3(1.+.55*(1.-m.b)))*pow(m.b,1.2)*1.95;vec3 c=base*lit+base*vec3(1.05,1.,.7)*uSunC*(pow(sat(dot(-V,uSunDir)),2.)*.8+.12)*sat(L.x*.8)*.35;
  if(uNear.w>.001){vec3 d=uNear.xyz-(cameraPosition-vV);float r=dot(d,d);c+=base*vec3(1.,.72,.42)*uNear.w*sat(.25+dot(N,d)/sqrt(r+.001))/(.6+r);}
  c=film(c);o=vec4(mix(c,uLow,uFoggy*smoothstep(0.,1.,sat(length(vV)/60.))),a);}`.replace("uniform vec4 uTops", "uniform vec3 cameraPosition;uniform vec4 uTops") })); this.mesh.frustumCulled = false;
  }
}
