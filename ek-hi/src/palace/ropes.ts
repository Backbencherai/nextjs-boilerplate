import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Sphere, Vector3 } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";

/* The brass ring all strings are tied to, and the ropes that hold the palace. They hang loose until the balloons pull. */
const N = 10, SEG = 22, AROUND = 7;
export class Ropes {
  readonly mesh: Mesh; readonly u; readonly ring = new Vector3();
  constructor(info: { P0: number; ring: number }) {
    const y = info.P0 + .66, ends: Vector3[] = []; for (const x of [-1, 1]) { for (const z of [-1, 1]) ends.push(new Vector3(x * 2.40, y, z * 1.60), new Vector3(x * 2.40, y, z * 1.04)); ends.push(new Vector3(x * 2.44, info.P0 + .46, 0)); }
    const P: number[] = [], K: number[] = [], I: number[] = []; let o = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j <= SEG; j++) for (let k = 0; k <= AROUND; k++) { P.push(j / SEG, (k / AROUND) * Math.PI * 2, i); K.push(0); if (j < SEG && k < AROUND) { const a = o + j * (AROUND + 1) + k; I.push(a, a + 1, a + AROUND + 1, a + 1, a + AROUND + 2, a + AROUND + 1); } if (j === SEG && k === AROUND) o += (SEG + 1) * (AROUND + 1); }
    // the ring: a thick one, and a knot of rope below it
    const A = 40, B = 12; for (const kind of [1, 2]) { for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { P.push((i / A) * Math.PI * 2, (j / B) * Math.PI * 2, 0); K.push(kind); if (i < A && j < B) { const a = o + i * (B + 1) + j; I.push(a, a + 1, a + B + 1, a + 1, a + B + 2, a + B + 1); } } o += (A + 1) * (B + 1); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("aK", new BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 20); this.ring.set(0, info.ring, 0);
    this.u = { uEnds: { value: ends }, uRing: { value: this.ring }, /** 1 hangs through, 0 tight */ uSlack: { value: 0 }, /** how much of each rope is there, from its foot */ uLong: { value: 1 }, uFoggy: { value: 0 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec3 position;in float aK;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uEnds[${N}],uRing;uniform float uSlack,uLong,uTime;out vec3 vN,vV;out vec2 vT;flat out float vK;
vec3 way(int i,float t){vec3 a=uEnds[i],b=uRing+normalize(vec3(a.x,0.,a.z))*.15-vec3(0.,.05,0.);float f=float(i);vec3 p=mix(a,b,t);p.y-=(uSlack*(2.2+.5*sin(f*3.))+.03)*4.*t*(1.-t);p.xz+=normalize(a.xz)*uSlack*1.5*sin(t*PI)*(.8+.3*cos(f*5.));p+=vec3(sin(uTime*2.3+f),0.,cos(uTime*2.+f*2.))*.02*uSlack;return p;}
void main(){vec3 p,n;vT=vec2(0.);if(aK<.5){int i=int(position.z+.5);float t=position.x*uLong;p=way(i,t);vec3 d=normalize(way(i,t+.01)-p),s=normalize(cross(d,vec3(0.,0.,1.)+.001)),u=cross(s,d);n=s*cos(position.y)+u*sin(position.y);p+=n*.021;vT=vec2(t*distance(uEnds[i],uRing),position.y);}
  else{float R=aK<1.5?.165:.12,r=aK<1.5?.030:.052;vec3 e=vec3(cos(position.x),0.,sin(position.x));if(aK<1.5)e=vec3(cos(position.x),sin(position.x),0.);vec3 f=aK<1.5?vec3(0.,0.,1.):vec3(0.,1.,0.);n=e*cos(position.y)+f*sin(position.y);p=uRing+(aK<1.5?vec3(0.,.13,0.):vec3(0.,-.06,0.))+e*R*(aK<1.5?1.:.55)+n*r;vT=vec2(position.x*.3,position.y);}
  vK=aK;vN=n;vV=cameraPosition-p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV;in vec2 vT;flat in float vK;out vec4 o;uniform vec3 uLow;uniform float uFoggy;
void main(){vec3 N=normalize(vN),V=normalize(vV),R=reflect(-V,N);float s=sat(dot(N,uSunDir));vec3 c;if(vK>.5&&vK<1.5){float h=pow(sat(dot(R,uSunDir)),60.);c=vec3(.95,.62,.22)*(env(R)*1.25+around(N)*.25)+vec3(1.,.86,.5)*uSunC*(h*1.6+s*.2);}
  else{float tw=vT.x*34.+vT.y*1.0;float w=.5+.5*sin(tw*2.);c=vec3(.62,.47,.29)*(.62+.5*w)*(around(N)*.95+uSunC*(s*.8+.10)+uFlash+uLampC*.10);}
  c=film(c);o=vec4(mix(c,uLow,uFoggy*sat(length(vV)/60.)),1.);}` })); this.mesh.frustumCulled = false;
  }
}
