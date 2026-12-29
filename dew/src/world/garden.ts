import { GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, RepeatWrapping, Vector2, Vector3, Vector4, type PerspectiveCamera, type Texture } from "three";
import { file } from "../engine/assets";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import { tex } from "../engine/tex";

/* The garden around the drop: a pond, trees, mist, at every hour of the day. It is light from all sides, made by studio/garden.py.
   Every material that stands in it shares these numbers. */
export type Hour = "leaf-night" | "leaf-dawn" | "leaf-rise" | "leaf-day" | "leaf-gold" | "leaf-lights" | "pond-rise" | "pond-day";
type Light = { sh: number[][]; sun: [number, number, number] };
/** colour and strength of the sun (or the moon) on things, and of its disc behind the leaves */
const SUN: Record<Hour, [number, number, number]> = { "leaf-night": [.30, .42, .62], "leaf-dawn": [.34, .19, .15], "leaf-rise": [4.2, 2.7, 1.35], "leaf-day": [3.0, 2.7, 2.2], "leaf-gold": [4.2, 2.35, 1.0], "leaf-lights": [.18, .22, .30], "pond-rise": [5.2, 3.3, 1.65], "pond-day": [3.6, 3.3, 2.7] };

/** the light that comes from the front, over the shoulder of whoever looks: it makes water shine */
const KEY: Record<Hour, [number, number, number]> = { "leaf-night": [.92, 1.26, 1.86], "leaf-dawn": [2.2, 1.5, 1.45], "leaf-rise": [6.6, 5.2, 3.6], "leaf-day": [6.8, 6.4, 5.6], "leaf-gold": [6.6, 4.4, 2.4], "leaf-lights": [2.1, 1.25, .56], "pond-rise": [5.6, 4.4, 3.0], "pond-day": [6.0, 5.6, 4.9] };

export class Garden {
  readonly u = {
    uSharp0: { value: null as Texture | null }, uSharp1: { value: null as Texture | null }, uSoft0: { value: null as Texture | null }, uSoft1: { value: null as Texture | null }, uHour: { value: 0 },
    uSun: { value: new Vector3(0, .1, -1) }, uSunC: { value: new Vector3() }, uKey: { value: new Vector3(-.64, .62, .46).normalize() }, uKeyC: { value: new Vector3() }, uCaustic: { value: null as Texture | null }, uAbove: { value: new Vector4(.05, .12, .02, 0) }, uBelow: { value: new Vector4(.05, .12, .07, 0) }, uFill: { value: Array.from({ length: 9 }, () => new Vector3()) }, uEye: { value: new Vector3() }, uTime: { value: 0 }, uFocus: { value: new Vector4(1, 0, 1, 1) },
  };
  /** what lies behind everything. open: how much more of it one sees than the lens would show; turn: looked at more from the left or from below; disc: size and strength of the sun behind the leaves */
  readonly back: Mesh; readonly b = { uOpen: { value: 1.6 }, uTurn: { value: new Vector2() }, uTan: { value: new Vector2() }, uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() }, uDisc: { value: new Vector4(.05, 1, 0, 0) }, uDim: { value: 1 } };
  private hours = new Map<Hour, { sharp: Texture; soft: Texture; light: Light }>(); private light: Promise<Record<string, Light>> | null = null; private waiting = new Map<Hour, Promise<void>>();
  constructor() {
    this.back = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: true, depthWrite: false, uniforms: { ...this.u, ...this.b }, vertexShader: `in vec3 position;uniform vec3 uX,uY,uZ;uniform vec2 uTan,uTurn;uniform float uOpen;out vec3 vD;void main(){vec2 t=position.xy*uTan*uOpen+uTurn;vD=uX*t.x+uY*t.y-uZ;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}in vec3 vD;out vec4 o;uniform vec4 uDisc;uniform float uDim;void main(){vec3 d=normalize(vD),c=soft(d);float a=acos(clamp(dot(d,uSun),-1.,1.));
  // the sun through a wide open lens: a soft disc with a slightly brighter rim
  float r=uDisc.x,e=r*.05,s=smoothstep(r+e,r-e,a)*(1.+.5*smoothstep(r*.72,r*.98,a));c+=uSunC*uDisc.y*(s+exp(-a*a/(r*r*7.))*.10+exp(-a/(r*4.))*.035);o=vec4(c*uDim,1.);}` }));
    this.back.frustumCulled = false; this.back.renderOrder = 100;
  }
  /** brings the pictures of an hour. small: only the soft one (a drop shows it as well, then) */
  hour(h: Hour): Promise<void> {
    let p = this.waiting.get(h); if (!p) this.waiting.set(h, (p = (async () => {
      this.light ??= file("/garden/light.json").then(async (b) => JSON.parse(await b.text())); const [sharp, soft, l] = await Promise.all([tex(`/garden/${h}.webp`, { mips: true }), tex(`/garden/${h}-b.webp`), this.light]); for (const t of [sharp, soft]) t.wrapS = RepeatWrapping; this.hours.set(h, { sharp, soft, light: l[h] });
    })())); return p;
  }
  /** how a drop bends the light onto what it lies on */
  async water() { this.u.uCaustic.value ??= await tex("/art/caustic.webp"); }
  has(h: Hour) { return this.hours.has(h); }
  textures() { return [...this.hours.values()].flatMap((h) => [h.sharp, h.soft]); }
  private last = "";
  /** somewhere between two hours. sun, key: more or less of the light from behind and from the front */
  at(a: Hour, b: Hour = a, k = 0, sun = 1, front = 1) {
    const A = this.hours.get(a) ?? this.hours.values().next().value, B = this.hours.get(b) ?? A; if (!A || !B) return; const { u } = this; u.uSharp0.value = A.sharp; u.uSharp1.value = B.sharp; u.uSoft0.value = A.soft; u.uSoft1.value = B.soft; u.uHour.value = k; const key = `${a}${b}${k.toFixed(4)}${sun.toFixed(3)}${front.toFixed(3)}`; if (key === this.last) return; this.last = key;
    const mix = (x: number, y: number) => x + (y - x) * k; A.light.sh.forEach((c, i) => u.uFill.value[i].set(mix(c[0], B.light.sh[i][0]), mix(c[1], B.light.sh[i][1]), mix(c[2], B.light.sh[i][2]))); for (const [to, from] of [[u.uSunC.value, SUN], [u.uKeyC.value, KEY]] as const) to.set(mix(from[a][0], from[b][0]), mix(from[a][1], from[b][1]), mix(from[a][2], from[b][2]));
    u.uSunC.value.multiplyScalar(sun); u.uKeyC.value.multiplyScalar(front); u.uSun.value.set(mix(A.light.sun[0], B.light.sun[0]), mix(A.light.sun[1], B.light.sun[1]), mix(A.light.sun[2], B.light.sun[2])).normalize();
  }
  /** before every picture */
  see(cam: PerspectiveCamera, time: number) { const e = cam.matrixWorld.elements, t = Math.tan((cam.fov * Math.PI) / 360); this.u.uEye.value.setFromMatrixPosition(cam.matrixWorld); this.u.uTime.value = time; this.b.uTan.value.set(t * cam.aspect, t); this.b.uX.value.set(e[0], e[1], e[2]); this.b.uY.value.set(e[4], e[5], e[6]); this.b.uZ.value.set(e[8], e[9], e[10]); }
}
