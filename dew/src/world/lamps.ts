import { BufferAttribute, CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, ZeroFactor } from "three";
import { HEAD } from "../engine/glsl";
import { random } from "../lib/random";
import type { Garden } from "./garden";

/* Strings of small lamps far behind whatever is sharp. A lens that is wide open turns every one of them into a round disc with a
   slightly brighter rim, so each is drawn as one: in the direction in which it hangs, behind everything else. */
const WARM = [1, .50, .13], OTHER = [[1, .30, .14], [1, .20, .30], [.22, .58, 1], [1, .58, .20], [1, .40, .06]];
export class Lamps {
  readonly mesh: Mesh; readonly u = { /** how much light is on */ uOn: { value: 1 }, /** somebody has touched it */ uFlash: { value: 0 } };
  constructor(garden: Garden) {
    const r = random(31), at: number[] = [], c: number[] = [], lamp = (x: number, y: number, s: number, k: number, q = r() < .72 ? WARM : OTHER[Math.floor(r() * OTHER.length)]) => { at.push(x, y, s * (.94 + .12 * r()), r()); c.push(q[0] * k, q[1] * k, q[2] * k); };
    /** from post to post, each one hanging through a little. gap: from lamp to lamp; s: how large its disc is */
    const string = (posts: number[], y: number, sag: number, gap: number, s: number, k: number) => { for (let i = 1; i < posts.length; i++) { const a = posts[i - 1], w = posts[i] - a, n = Math.round(w / gap); for (let j = 0; j < n; j++) { const t = (j + .5) / n; lamp(a + w * t, y + (i % 2 ? .018 : -.012) - sag * 4 * t * (1 - t) + (r() - .5) * .006, s, k * (.75 + .5 * r())); } } };
    string([-1.36, -.78, -.21, .36, .92, 1.5], .205, .060, .047, .0185, .75); string([-1.1, -.52, .11, .70, 1.3], .315, .088, .066, .0275, .9); string([-1.44, -.86, -.13, .57, 1.2], .455, .125, .088, .0385, 1.05);
    // and small oil lamps on the pond: the nearer, the lower and the larger
    const put: [number, number, number][] = []; for (let i = 0; i < 900 && put.length < 40; i++) { const x = (r() - .5) * 2.5, y = -.03 - .20 * r() ** 1.3, s = .015 + .085 * -y; if (put.some(([u, v, w]) => Math.hypot(u - x, v - y) < (w + s) * 1.15)) continue; put.push([x, y, s]); lamp(x, y, s, .72 + .3 * r(), [1, .42, .085]); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aAt", new InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("aC", new InstancedBufferAttribute(new Float32Array(c), 3)); g.instanceCount = at.length / 4;
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor, uniforms: { ...garden.u, ...garden.b, ...this.u },
      vertexShader: `precision highp float;in vec3 position,aC;in vec4 aAt;uniform vec3 uX,uY,uZ;uniform vec2 uTan,uTurn;uniform float uOpen,uTime,uOn,uFlash;out vec2 v;out vec3 vC;out float vOn;
void main(){vec3 d=vec3(aAt.xy,-1.);float z=max(.05,-dot(d,uZ));vec2 t=vec2(dot(d,uX),dot(d,uY))/z;v=position.xy;float w=.88+.12*sin(uTime*(1.1+aAt.w*2.3)+aAt.w*40.);vOn=smoothstep(aAt.w*.8,aAt.w*.8+.2,uOn);w*=vOn;vC=aC*w*(1.+uFlash*(.6+1.2*fract(aAt.w*7.)));gl_Position=vec4((t+position.xy*aAt.z-uTurn)/(uTan*uOpen),.99999,1.);}`,
      fragmentShader: `${HEAD}in vec2 v;in vec3 vC;in float vOn;out vec4 o;void main(){float l=length(v),e=fwidth(l),a=1.-smoothstep(1.-e*2.,1.,l);if(a*vOn<=0.)discard;o=vec4(vC*a*(.60+.26*smoothstep(.45,.93,l)),a*vOn);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 101; this.mesh.visible = false;
  }
}

/* Rain at night: what one sees of it is the light in it. Every drop draws a fine line of light while the shutter is open; near ones
   are long and soft, far ones fine and quick. */
export class Shower {
  readonly mesh: Mesh; readonly u = { /** how far all of it has fallen */ uRun: { value: 0 }, uMuch: { value: 0 }, uAspect: { value: 1 } };
  constructor(garden: Garden, many = 190) {
    const r = random(8), at = new Float32Array(many * 4); for (let i = 0; i < many; i++) at.set([r() * 2 - 1, r(), r() ** 2.2, r()], i * 4); const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aAt", new InstancedBufferAttribute(at, 4)); g.instanceCount = many;
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor, uniforms: { ...garden.u, ...this.u },
      vertexShader: `precision highp float;in vec3 position;in vec4 aAt;uniform float uRun,uMuch,uAspect;out vec2 v;flat out vec2 vK;
void main(){float n=aAt.z,l=mix(.035,.20,n),w=mix(.0022,.0075,n),y=1.25-2.5*fract(aAt.y+uRun*mix(.55,1.25,n)*(.9+.2*aAt.w)),x=aAt.x*1.15;v=position.xy;vK=vec2(mix(1.35,.46,n)*(.5+.8*aAt.w)*uMuch,aAt.w);gl_Position=vec4(x+(position.x*w-.02*position.y*l)/uAspect,y+position.y*l,.9999,1.);}`,
      fragmentShader: `${HEAD}in vec2 v;flat in vec2 vK;out vec4 o;void main(){float a=exp(-v.x*v.x*3.2)*smoothstep(1.,.2,abs(v.x))*smoothstep(-1.,-.82,v.y)*pow(1.-sat(v.y*.5+.5),1.4)*vK.x;o=vec4(mix(vec3(1.,.66,.34),vec3(.75,.85,1.),step(.7,vK.y))*a,sat(a*1.6));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 102; this.mesh.visible = false;
  }
}
