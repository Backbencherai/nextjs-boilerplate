import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Object3D, RawShaderMaterial, type IUniform } from "three";
import { CANDLE, DEEP, FOCUS, HEAD } from "../engine/glsl";
import { Flames, tremble } from "./flame";

/* Small clay lamps with oil in them. Each one has a flame of its own that somebody has to light. */
const VERT = /* glsl */ `${HEAD}${DEEP}in vec3 position,normal;in vec4 iAt;in vec2 iWho;uniform mat4 projectionMatrix,viewMatrix;out vec3 vP,vN,vL;out float vZ;flat out vec2 vW;void main(){float c=cos(iWho.x),s=sin(iWho.x);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vL=position;vW=iWho;vP=iAt.xyz+m*position*iAt.w;vN=m*normal;vec4 v=viewMatrix*vec4(vP-vec3(0.,0.,uDeep.x),1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const FRAG = /* glsl */ `${HEAD}${DEEP}${CANDLE}${FOCUS}in vec3 vP,vN,vL;in float vZ;flat in vec2 vW;out vec4 o;uniform vec3 cameraPosition;void main(){vec3 n=normalize(vN),v=normalize(vP-EYE);if(dot(n,v)>0.)n=-n;float r=length(vL.xz);vec3 clay=vec3(.42,.135,.055)*(.8+.4*hash(floor(vL.xz*40.)));
  // its own flame stands above the pinched end: the inside glows, the outside only at the rim
  vec3 l=vec3(0.,.62,.70)-vL;float d=dot(l,l);l/=sqrt(d);float own=vW.y*(max(0.,dot(normalize(vN),l))*1.3+.16*smoothstep(.22,.42,vL.y))/(d+.25);bool oil=vL.y>.17&&vL.y<.21&&r<.78;vec3 c=clay*(lit(vP,n,.2)+day(vP,n,n)+WARM*(own*2.6+uRoom.w*burning()*.5));if(oil)c=vec3(.30,.13,.02)*(WARM*(own*1.8))+WARM*vW.y*pow(max(0.,1.-length(vL.xz-vec2(0.,.45))*1.3),3.)*3.;o=vec4(aged(c),blur(vZ));}`;
/** a bowl, pinched at one end. Its radius is 1 */
function bowl(K = 28) {
  const line: [number, number][] = [[0, 0], [.52, 0], [.80, .10], [.98, .30], [1.02, .42], [.95, .44], [.86, .32], [.76, .20], [0, .19]], p: number[] = [], n: number[] = [], ix: number[] = [], M = line.length;
  const P = (i: number, a: number): [number, number, number] => { const [r, y] = line[i], z = Math.cos(a), x = Math.sin(a), k = Math.max(0, z) ** 6 * (r > .5 ? 1 : r * 2); return [x * r * (1 - .35 * k), y + .05 * k, z * r * (1 + .34 * k)]; };
  for (let i = 0; i < M; i++) for (let j = 0; j <= K; j++) { const a = (j / K) * Math.PI * 2; p.push(...P(i, a)); const q = line[Math.max(0, i - 1)], w = line[Math.min(M - 1, i + 1)], dx = w[0] - q[0], dy = w[1] - q[1], l = Math.hypot(dx, dy) || 1; n.push((dy / l) * Math.sin(a), -dx / l, (dy / l) * Math.cos(a)); }
  for (let i = 0; i < M - 1; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } return { p, n, ix };
}
export type Lamp = { x: number; y: number; z: number; size: number; turn?: number };
export class Lamps {
  readonly group = new Object3D(); readonly bowls: Mesh; readonly flames: Flames; private readonly who: InstancedBufferAttribute; /** how strong each of them burns */ readonly on: number[];
  constructor(readonly list: Lamp[], light: Record<string, IUniform>) {
    const g = new InstancedBufferGeometry(), b = bowl(), n = list.length; this.on = list.map(() => 0); g.setAttribute("position", new BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(b.n), 3)); g.setIndex(b.ix); g.instanceCount = n;
    g.setAttribute("iAt", new InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => [l.x, l.y, l.z, l.size])), 4)); this.who = new InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => [l.turn ?? 0, 0])), 2); g.setAttribute("iWho", this.who);
    const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: light, side: 2 })); m.frustumCulled = false; this.flames = new Flames(n, light.uFocus, light.uDeep); this.bowls = m; this.group.add(m, this.flames.mesh);
  }
  /** wind: how much they lean */
  tick(t: number, wind = 0) { this.flames.u.uT.value = t; this.list.forEach((l, i) => { const w = this.on[i], a = l.turn ?? 0, k = tremble(t, i * 2.7), lean = wind + .10 * Math.sin(t * 1.3 + i * 1.9); this.flames.set(i, l.x + Math.sin(a) * l.size * 1.15, l.y + l.size * .46, l.z + Math.cos(a) * l.size * 1.15, l.size * 1.75, lean, lean * .5, (.35 + .65 * w) * k * (1 + .5 * Math.max(0, Math.sin(Math.min(1, w) * Math.PI))), w); this.who.setY(i, w * k); }); this.who.needsUpdate = true; }
}
