import { DataTexture, FloatType, GLSL3, LinearFilter, Mesh, NearestFilter, PlaneGeometry, RawShaderMaterial, RGBAFormat, Vector2, Vector3, Vector4, type PerspectiveCamera, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { sizeOf, tex } from "../engine/tex";

/* Above the clouds, the sun behind us. From the ground the earth cuts a rainbow in half; from here it is what it always was:
   a whole circle. */
/** the colours of a rainbow from 36 to 56 degrees round the shadow of whoever looks: every colour of the light leaves the drops at its own angle */
export function rainbow(n = 256) {
  const out = new Float32Array(n * 4), A = (i: number) => 36 + (i / (n - 1)) * 20, g = (x: number, m: number, a: number, b: number) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2), deg = 180 / Math.PI;
  for (let l = 385; l <= 700; l += 3) {
    const k = 1.3225 + 3350 / (l * l) + 6.0e6 / l ** 4 * .2, X = 1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), Y = .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), Z = 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8), c = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
    const i1 = Math.acos(Math.sqrt((k * k - 1) / 3)), t1 = (4 * Math.asin(Math.sin(i1) / k) - 2 * i1) * deg, i2 = Math.acos(Math.sqrt((k * k - 1) / 8)), t2 = (Math.PI + 2 * i2 - 6 * Math.asin(Math.sin(i2) / k)) * deg;
    for (let i = 0; i < n; i++) { const d = 41.4 + (t1 - 41.6) * 2.1 - A(i), e = A(i) - 51.6 - (t2 - 51.6) * 1.35, w = Math.exp(-((d / .62) ** 2)) + (d > 0 ? .17 / Math.sqrt(d + .5) * Math.exp(-d / 5.5) : 0), v = (Math.exp(-((e / .55) ** 2)) + (e > 0 ? .12 / Math.sqrt(e + .6) * Math.exp(-e / 3) : 0)) * .30; for (let j = 0; j < 3; j++) out[i * 4 + j] += c[j] * (w + v); }
  }
  // stronger than nature by a little, and never below nothing
  let most = 0; for (let i = 0; i < n; i++) { const m = (out[i * 4] + out[i * 4 + 1] + out[i * 4 + 2]) / 3, low = Math.min(out[i * 4], out[i * 4 + 1], out[i * 4 + 2], 0); for (let j = 0; j < 3; j++) { out[i * 4 + j] = Math.max(0, m + (out[i * 4 + j] - low - (m - low)) * 1.12); most = Math.max(most, out[i * 4 + j]); } out[i * 4 + 3] = 1; } for (let i = 0; i < n * 4; i++) if (i % 4 < 3) out[i] /= most; return out;
}
/** the fog between the pond and the sky: the same in both pictures, so that one can become the other inside it */
export const FOGS = /* glsl */ `uniform vec3 uFogC;uniform vec4 uFog;uniform float uTime;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*mat2(1.62,1.18,-1.18,1.62)+3.7;a*=.5;}return s;}
vec3 fogged(vec3 c,vec2 s){if(uFog.x<=0.)return c;vec2 p=s*1.15+vec2(sin(uTime*.12)*.12,uFog.y);float f=fbm(p*vec2(1.2,.62)+fbm(p*vec2(1.6,.8)-uFog.y*.5)*.9),g=fbm(p*vec2(3.1,1.25)+vec2(4.,uFog.y*.8));float t=smoothstep(1.05-uFog.x*1.25,1.50-uFog.x*1.05,f*.95+g*.30+.18);t=max(t,smoothstep(.82,1.,uFog.x));return mix(c,uFogC*(.20+.92*f+.30*g)*(.92+.25*s.y)+vec3(1.,.66,.34)*exp(-length(s-vec2(.10,.42))*1.9)*(.55+.9*f),t);}
`;
export class Above {
  readonly mesh: Mesh; readonly u = { uSky: { value: null as Texture | null }, uBow: { value: null as DataTexture | null }, uTan: { value: new Vector2() }, /** where the middle of the picture sits on the screen */ uOff: { value: new Vector2() }, uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() }, uTime: { value: 0 }, /** the middle of the ring */ uRing: { value: new Vector3(0, -.5, -1).normalize() }, /** its radius, how strong it is, how much of its lower half there is, a light that runs round it */ uLook: { value: new Vector4(.30, 1, 1, -1) },
    /** fog: how much, and how far it has run past us. how bright the clouds are */ uFog: { value: new Vector4(0, 0, 1, 0) }, uPhoto: { value: null as Texture | null }, uCrop: { value: new Vector4(.5, .5, .4, .3) }, uPic: { value: new Vector2(0, 1) }, uFogC: { value: new Vector3(1.55, 1.12, .74) } };
  constructor() {
    this.mesh = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: "in vec3 position;uniform vec3 uX,uY,uZ;uniform vec2 uTan,uOff;out vec3 vD;out vec2 vS;void main(){vec2 t=(position.xy-uOff)*uTan;vD=uX*t.x+uY*t.y-uZ;vS=position.xy*uTan/uTan.y;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `${HEAD}in vec3 vD;in vec2 vS;out vec4 o;uniform sampler2D uSky,uBow,uPhoto;uniform vec3 uRing;uniform vec4 uLook,uCrop;uniform vec2 uPic;${FOGS}vec3 bow(float a){float x=(a/uLook.x*41.9-36.)/20.;if(x<0.||x>1.)return vec3(0.);return texture(uBow,vec2(x,.5)).rgb*smoothstep(0.,.10,x)*smoothstep(1.,.93,x);}
void main(){vec3 d=normalize(vD);float yaw=degrees(atan(d.x,-d.z)),el=degrees(asin(clamp(d.y,-1.,1.)));vec2 q=vec2((yaw+75.)/150.,1.-(28.-el)/100.);vec3 s=texture(uSky,clamp(q,vec2(.002),vec2(.998))).rgb;s*=s;vec3 c=s/(1.004-s)*uFog.z;
  float a=acos(clamp(dot(d,uRing),-1.,1.)),k=uLook.y;
  // where the ring is it has just rained: a dark grey veil behind it, brighter inside than outside
  if(k>0.){float veil=k*smoothstep(uLook.x*2.1,uLook.x*.7,a);c=mix(c,c*vec3(.50,.55,.68),veil*.62);vec3 U=normalize(cross(vec3(0.,1.,0.),-uRing)),W=cross(-uRing,U);vec2 p=vec2(dot(d,U),dot(d,W))/dot(d,uRing)/tan(uLook.x);float l=length(p),low=mix(smoothstep(-.02,.10,p.y+.02*sin(p.x*9.)),1.,uLook.z);
    c+=vec3(.13,.13,.15)*k*smoothstep(1.02,.80,l)*low;
    if(uPic.x>0.){// the photo stands in the mist inside the ring; its edge is air
      float e=fbm(p*2.6+uTime*.05)-.5,m=smoothstep(0.,1.,uPic.x*1.25-.25*fbm(p*3.+4.))*smoothstep(.97,.74,l+e*.10);vec2 z=p*1.20;vec3 f=texture(uPhoto,vec2(uCrop.x+z.x*uCrop.z,1.-(uCrop.y-z.y*uCrop.w))).rgb;f=f*f*(.6+.4*f)*1.05*uPic.y;c=mix(c,f,m);c+=vec3(.10,.085,.07)*m*smoothstep(.35,.75,fbm(p*1.6-uTime*.04))*.40*smoothstep(.35,.9,l);}
    float run=uLook.w<0.?0.:exp(-sq(atan(sin(atan(p.x,p.y)-uLook.w*6.2832),cos(atan(p.x,p.y)-uLook.w*6.2832))*1.7));c+=bow(a)*k*low*(1.05+run*2.6)*(.86+.28*fbm(p*3.));}
  // fog that streams past while we rise
  o=vec4(fogged(c,vS),0.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 100;
    const t = new DataTexture(rainbow(), 256, 1, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; void LinearFilter; this.u.uBow.value = t;
  }
  async load() { this.u.uSky.value ??= await tex("/sky/above.webp", { sharp: 4 }); }
  pic(t: Texture, c: [number, number, number]) { const i = sizeOf(t); this.u.uPhoto.value = t; this.u.uCrop.value.set(c[0], c[1], c[2], (c[2] * i.width) / i.height); }
  see(cam: PerspectiveCamera, time: number) { const e = cam.matrixWorld.elements, q = cam.projectionMatrix.elements, t = Math.tan((cam.fov * Math.PI) / 360); this.u.uTan.value.set(t * cam.aspect, t); this.u.uOff.value.set(-q[8], -q[9]); this.u.uX.value.set(e[0], e[1], e[2]); this.u.uY.value.set(e[4], e[5], e[6]); this.u.uZ.value.set(e[8], e[9], e[10]); this.u.uTime.value = time; }
}
