import { AdditiveBlending, BufferAttribute, BufferGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { random } from "../bunch/pack";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { rgb } from "../bunch/colours";

/* The last night of garba, seen from the sky: rings of dancers that turn against each other on a floor of cloud, and
   between the rings lamps. From above it is one large pattern, and the palace floats over its middle. */
export const RINGS = 9; const RAD = (j: number) => 4.2 + j * 2.35, FLOOR = -13;
export class Garba {
  readonly group = new Group(); readonly u; static readonly y = FLOOR;
  constructor(grain: Texture, sea: Texture) {
    const rnd = random(17), u = this.u = { ...U, uGrain: { value: grain }, uSea: { value: sea }, /** 0 dark, 1 all lamps are lit; it starts in the middle */ uOn: { value: 1 }, /** how far they have danced */ uStep: { value: 0 }, uFoot: { value: FLOOR } };
    // the floor: cloud in the light of the moon, and of the lamps
    const f = new BufferGeometry(); f.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3)); f.setIndex([0, 1, 2, 0, 2, 3]); const floor = new Mesh(f, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, side: 2, uniforms: u, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform float uFoot;out vec2 p;void main(){p=position.xz*130.;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,uFoot-.9,p.y,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec2 p;out vec4 o;uniform sampler2D uGrain;uniform float uOn,uTime,uStep;uniform vec3 uLow;
uniform sampler2D uSea;
// the sea of clouds out of the painted night, laid down flat; two layers melt into each other so that no edge shows
vec3 piece(vec2 q){return textureLod(uSea,vec2(.545+.43*q.x,.030+.265*q.y),0.).rgb;}
vec3 clouds(vec2 q){vec2 f=fract(q),g=fract(q+.5);vec2 w=smoothstep(.0,.30,min(f,1.-f)),e=1.-w;vec3 c=piece(f)*w.x*w.y+piece(vec2(g.x,f.y))*e.x*w.y+piece(vec2(f.x,g.y))*w.x*e.y+piece(g)*e.x*e.y;return c/max(.001,w.x*w.y+e.x*w.y+w.x*e.y+e.x*e.y);}
void main(){float r=length(p);vec2 q=p+(texture(uGrain,p*.008+uTime*.0004,1.).rg-.5)*3.+vec2(uTime*.12,0.);vec3 c=clouds(vec2(q.x/88.,-q.y/40.));float h=dot(c,vec3(.45)),far=smoothstep(40.,125.,r);c=c*.95+uLow*.06;
  float on=smoothstep(0.,1.,sat(uOn*1.6-r/40.));float ring=.62+.38*cos((r-4.2)/2.35*6.2831853);float glow=exp(-pow(r/19.,2.)*1.1)*(.45+.55*ring)*on;c=mix(c,vec3(1.,.50,.19)*(.10+1.55*h)+vec3(.10,.02,.05),glow*.82)+vec3(1.,.66,.30)*exp(-r*r*.13)*on*.55;
  o=vec4(mix(c,uLow,far),smoothstep(130.,92.,r));}` })); floor.frustumCulled = false; floor.renderOrder = -40; this.group.add(floor);
    // the dancers: what one sees from above are skirts that turn
    const P: number[] = [], K: number[] = [], I: number[] = [], A = 32, prof: [number, number][] = [[.0, 1.02], [.10, .98], [.20, .66], [.62, .30], [1, .06]]; prof.forEach(([r, y], j) => { for (let i = 0; i <= A; i++) { const a = (i / A) * Math.PI * 2; P.push(Math.sin(a) * r, y, Math.cos(a) * r); K.push(r, i / A); if (j < prof.length - 1 && i < A) { const k = j * (A + 1) + i; I.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } } });
    // a head with dark hair, and two arms with sticks
    const ball = (x: number, y: number, z: number, r: number, m: number, a = 7, b = 4) => { const o = P.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = (j / b) * Math.PI, s = (i / a) * Math.PI * 2; P.push(x + Math.sin(t) * Math.sin(s) * r, y + Math.cos(t) * r, z + Math.sin(t) * Math.cos(s) * r); K.push(m, i / a); if (j < b && i < a) { const k = o + j * (a + 1) + i; I.push(k, k + a + 1, k + 1, k + 1, k + a + 1, k + a + 2); } } }; ball(0, 1.42, 0, .13, -1); ball(0, 1.15, 0, .17, -2, 7, 3);
    for (const s of [-1, 1]) { const o = P.length / 3, w = [[.17, 1.20, .08, .05, -2], [.44, 1.50, .24, .042, -2], [.46, 1.54, .25, .022, -3], [.50, 1.86, .30, .018, -3]]; w.forEach(([x, y, z, r, m], j) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; P.push(s * x + Math.cos(a) * r, y + Math.sin(a) * r * .5, z + Math.sin(a) * r); K.push(m, 0); if (j < 3) { const k = o + j * 4, n = (i + 1) % 4; I.push(k + i, k + n, k + 4 + i, k + n, k + 4 + n, k + 4 + i); } } }); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("aK", new BufferAttribute(new Float32Array(K), 2)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 60); const D: number[] = [], C: number[] = [], C2: number[] = [], cols = ["#D8123F", "#F2A20C", "#0E8F86", "#7A2BB8", "#E8431F", "#1F5FCB", "#E21C7A", "#2E9E3F", "#F7D038"].map(rgb), gold = ["#FFD676", "#FFF1D0", "#FF5C8A", "#62E0D0", "#FFB02E"].map(rgb);
    for (let j = 0; j < RINGS; j++) { const n = Math.round((2 * Math.PI * RAD(j)) / 2.02); for (let i = 0; i < n; i++) { D.push(j, i / n + (rnd() - .5) * .006, rnd(), .80 + .14 * rnd()); C.push(...cols[(i * (j % 2 ? 1 : 2) + j * 3) % cols.length]); C2.push(...gold[Math.floor(rnd() * gold.length)]); } }
    g.setAttribute("aD", new InstancedBufferAttribute(new Float32Array(D), 4)); g.setAttribute("aC", new InstancedBufferAttribute(new Float32Array(C), 3)); g.setAttribute("aE", new InstancedBufferAttribute(new Float32Array(C2), 3)); g.instanceCount = D.length / 4;
    const WAY = `float R=4.2+aD.x*2.35,way=mod(aD.x,2.)<.5?1.:-1.;float th=aD.y*6.2831853+way*uStep*(1.9/R);`;
    const dance = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: u, vertexShader: `${HEAD}
in vec3 position,aC,aE;in vec2 aK;in vec4 aD;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;uniform float uFoot,uStep,uOn;out vec3 vN,vV;out vec2 vK;flat out vec3 vC,vE;flat out float vS,vOn;
void main(){${WAY}float s=aD.z*6.28,spin=way*uStep*2.6+s;vec3 p=position;float r=aK.x>0.?aK.x:0.;float beat=abs(sin(uStep*1.57+s*.2));
  // the faster she turns, the higher the hem flies; waves run around it
  if(aK.x>=0.){float a=atan(p.x,p.z);float w=sin(a*9.+s)*.055*r*r+sin(a*4.-uStep*1.3+s)*.07*r*r;p.y+=w+r*r*(.10+.10*beat);p.xz*=1.+.05*beat;}
  float c=cos(spin),q=sin(spin);p.xz=mat2(c,q,-q,c)*p.xz;p*=aD.w;p.y+=beat*.10;vec3 m=vec3(sin(th)*R,uFoot,cos(th)*R);float a2=atan(position.x,position.z);vec3 n=aK.x>=0.?normalize(vec3(position.x*.55+cos(a2)*cos(a2*9.+s)*.5*r,.9,position.z*.55-sin(a2)*cos(a2*9.+s)*.5*r)):normalize(position-vec3(0.,1.3,0.));n.xz=mat2(c,q,-q,c)*n.xz;
  vec3 w=m+p;vN=n;vV=cameraPosition-w;vK=aK;vC=aC;vE=aE;vS=aD.z;vOn=smoothstep(0.,1.,sat(uOn*1.6-R/40.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV;in vec2 vK;flat in vec3 vC,vE;flat in float vS,vOn;out vec4 o;uniform vec3 uLow;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 b=vC;float shine=0.;
  if(vK.x<-2.5){b=vec3(.85,.62,.30);shine=1.;}else if(vK.x<-1.5)b=vC*.8;else if(vK.x<0.)b=vec3(.022,.016,.014);
  else{float r=vK.x,a=vK.y;float kali=abs(fract(a*18.)-.5)*2.;b*=.72+.45*kali;float w=fwidth(r)*1.2+.004;
    float hem=smoothstep(w,0.,abs(r-.95)-.030)+smoothstep(w,0.,abs(r-.82)-.012)+smoothstep(w,0.,abs(r-.52)-.010);float dots=smoothstep(.30,.12,length(vec2((fract(a*36.)-.5)*1.1,(r-.885)*17.)));float buti=smoothstep(.34,.14,length(vec2((fract(a*18.+.5)-.5)*1.3*r*1.6,(r-.67)*7.5)));float buti2=smoothstep(.30,.12,length(vec2((fract(a*18.)-.5)*1.2,(r-.38)*8.)));
    float m=sat(hem+dots+buti+buti2);b=mix(b,vE,m);shine=m;}
  float warm=vOn*(.55+.45*sat(N.y));vec3 c=b*(around(N)*.8+uSunC*sat(dot(N,uSunDir))*.7+vec3(1.,.60,.30)*warm*1.75);c+=shine*vE*vOn*pow(sat(dot(reflect(-normalize(vV),N),vec3(0.,1.,0.))),6.)*1.6;o=vec4(mix(film(c),uLow,smoothstep(40.,150.,length(vV))*.8),1.);}` })); dance.frustumCulled = false; dance.renderOrder = -30; this.group.add(dance);
    // the lamps between the rings
    const L = new InstancedBufferGeometry(); L.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); L.setIndex([0, 1, 2, 0, 2, 3]); const Q: number[] = []; for (let j = 0; j <= RINGS; j++) { const R = RAD(j) - 1.18, n = Math.round((2 * Math.PI * R) / .74); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; Q.push(Math.sin(a) * R, Math.cos(a) * R, rnd(), R); } } L.setAttribute("aL", new InstancedBufferAttribute(new Float32Array(Q), 4)); L.instanceCount = Q.length / 4; L.boundingSphere = new Sphere(new Vector3(), 60);
    const lamps = new Mesh(L, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...u, uPx: { value: 1 / 900 } }, vertexShader: `${HEAD}in vec2 position;in vec4 aL;uniform mat4 projectionMatrix,viewMatrix;uniform float uFoot,uTime,uOn,uPx;out vec2 q;out float v;void main(){q=position;float f=.8+.2*sin(uTime*7.+aL.z*60.);v=f*smoothstep(0.,.25,uOn*1.6-aL.w/40.-aL.z*.1);vec4 c=viewMatrix*vec4(aL.x,uFoot+.12,aL.y,1.);c.xy+=position*max(.42,-c.z*uPx*3.4);gl_Position=projectionMatrix*c;}`, fragmentShader: `${HEAD}in vec2 q;in float v;out vec4 o;void main(){float d=dot(q,q);if(d>1.)discard;o=vec4((vec3(1.,.55,.18)*(exp(-d*5.)-.0067)*.62+vec3(1.,.90,.62)*exp(-d*60.)*1.3)*v,1.);}` })); lamps.frustumCulled = false; lamps.renderOrder = -29; this.group.add(lamps); this.group.visible = false;
  }
  set(on: number, step: number) { this.group.visible = on > .001; this.u.uOn.value = on; this.u.uStep.value = step; }
}
