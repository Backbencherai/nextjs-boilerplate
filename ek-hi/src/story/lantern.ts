import { AdditiveBlending, BufferAttribute, BufferGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Quaternion, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { random } from "../bunch/pack";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";

/* Paper lanterns that fly. The large ones carry a photo on each side, and a small flame shines through it. */
export class Lantern {
  readonly mesh: Mesh; readonly at = new Vector3(); readonly q = new Quaternion(); private m = new Matrix4(); readonly u;
  /** w and h: the paper with the photo, in metres */
  constructor(readonly w: number, readonly h: number, tex: Texture, seed: number) {
    const P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [], add = (c: number[][], n: number[], t: number[][]) => { const o = P.length / 3; c.forEach((v, i) => { P.push(...v); N.push(...n); T.push(...t[i]); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, a = w / 2, b = h / 2, f = .034;
    const turn = (v: number[], k: number) => { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
    // kind of a place: 0 paper with a photo, 1 wood, 2 the paper roof, 3 gold tassels
    for (let k = 0; k < 4; k++) {
      add([[-a, -b, a], [a, -b, a], [a, b, a], [-a, b, a]].map((v) => turn(v, k)), turn([0, 0, 1], k), [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]);
      const bar = (x0: number, y0: number, x1: number, y1: number, z: number) => { add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map((v) => turn(v, k)), turn([0, 0, 1], k), Array(4).fill([0, 0, 1])); add([[x0, y0, z - .05], [x0, y0, z], [x0, y1, z], [x0, y1, z - .05]].map((v) => turn(v, k)), turn([-1, 0, 0], k), Array(4).fill([0, 0, 1])); add([[x1, y0, z], [x1, y0, z - .05], [x1, y1, z - .05], [x1, y1, z]].map((v) => turn(v, k)), turn([1, 0, 0], k), Array(4).fill([0, 0, 1])); };
      const z = a + .016; bar(-a - f / 2, -b - f, a + f / 2, -b, z); bar(-a - f / 2, b, a + f / 2, b + f, z); bar(-a - f / 2, -b, -a + f / 2, b, z); bar(a - f / 2, -b, a + f / 2, b, z);
      // the roof, and a small one below that leaves a hole for the flame
      const r = h * .16; add([[-a - .06, b + f, a + .06], [a + .06, b + f, a + .06], [a * .34, b + r, a * .34], [-a * .34, b + r, a * .34]].map((v) => turn(v, k)), turn([0, .8, .6], k), [[0, 0, 2], [1, 0, 2], [.7, 1, 2], [.3, 1, 2]]); add([[-a * .34, b + r, a * .34], [a * .34, b + r, a * .34], [a * .3, b + r * 1.35, a * .3], [-a * .3, b + r * 1.35, a * .3]].map((v) => turn(v, k)), turn([0, .1, 1], k), Array(4).fill([0, 0, 1])); add([[-a * .55, -b - h * .10, a * .55], [a * .55, -b - h * .10, a * .55], [a, -b - f, a], [-a, -b - f, a]].map((v) => turn(v, k)), turn([0, -.7, .7], k), [[.3, 0, 2], [.7, 0, 2], [1, 1, 2], [0, 1, 2]]);
      // long tails of paper
      for (let q = 0; q < 4; q++) { const x = (-.75 + q * .5) * a, l = h * (.42 + .10 * ((q + k) % 3)), t = w * .062; for (let j = 0; j < 6; j++) { const y0 = -b - h * .10 - l * (j / 6), y1 = -b - h * .10 - l * ((j + 1) / 6); add([[x - t, y1, a * .56], [x + t, y1, a * .56], [x + t, y0, a * .56], [x - t, y0, a * .56]].map((v) => turn(v, k)), turn([0, 0, 1], k), [[0, (j + 1) / 6, 3 + (q + k) % 3], [1, (j + 1) / 6, 3 + (q + k) % 3], [1, j / 6, 3 + (q + k) % 3], [0, j / 6, 3 + (q + k) % 3]]); } }
    }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); g.setAttribute("aT", new BufferAttribute(new Float32Array(T), 3)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 5);
    this.u = { uTex: { value: tex }, uM: { value: this.m }, uSeed: { value: seed }, uLit: { value: 1 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}in vec3 position,normal,aT;uniform mat4 projectionMatrix,viewMatrix,uM;uniform vec3 cameraPosition;uniform float uTime,uSeed;out vec3 vN,vV,vT;void main(){vec3 p=position;if(aT.z>2.5){float l=aT.y*aT.y;p+=normal*(sin(uTime*1.9+uSeed*9.+aT.y*4.+p.x*3.)*.09+.05)*l;p.x+=sin(uTime*1.3+uSeed*5.+aT.y*3.+p.z*4.)*.05*l;}vec4 w=uM*vec4(p,1.);vN=mat3(uM)*normal;vV=cameraPosition-w.xyz;vT=aT;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV,vT;out vec4 o;uniform sampler2D uTex;uniform float uTime,uSeed,uLit;
void main(){vec3 N=normalize(vN);if(dot(N,vV)<0.)N=-N;float f=uLit*(.94+.06*sin(uTime*8.+uSeed*30.)*sin(uTime*3.1+uSeed*7.));vec3 c;
  if(vT.z<.5&&!gl_FrontFacing){vec2 q=vT.xy-vec2(.5,.12);c=mix(vec3(.62,.24,.07),vec3(1.,.80,.42),exp(-dot(q*vec2(1.2,1.),q*vec2(1.2,1.))*2.2))*f;}
  else if(vT.z<.5){vec2 q=vT.xy;vec3 p=texture(uTex,q).rgb;float g=exp(-dot((q-vec2(.5,.18))*vec2(1.,.8),(q-vec2(.5,.18))*vec2(1.,.8))*1.6);
    // the photo as it is, only a little warmer where the flame is
    c=p*mix(vec3(.80,.78,.80),vec3(1.06,1.0,.92),g)*f;c+=vec3(1.,.55,.18)*.045*g*f;}
  else{vec3 lit=around(N)+uSunC*sat(dot(N,uSunDir));vec3 gold=vec3(.95,.62,.20)*(env(reflect(-normalize(vV),N))*1.1+lit*.5+vec3(1.,.62,.32)*.55*f);
    if(vT.z<1.5)c=film(gold);
    else if(vT.z<2.5){float y=vT.y,x=(vT.x-.5)*mix(1.,.40,y)+.5;float w=fwidth(y)+.01;float line=smoothstep(w,0.,abs(y-.10)-.035)+smoothstep(w,0.,abs(y-.90)-.03);float cell=fract(x*9.)-.5;float scal=smoothstep(.03,-.03,length(vec2(cell,(y-.18)*1.9))-.42)*step(.16,y);float dot_=smoothstep(.17,.10,length(vec2(fract(x*9.+.5)-.5,(y-.62)*2.6)));
      vec3 p=mix(vec3(.88,.10,.26),vec3(1.,.42,.06),y);p=mix(p,vec3(1.,.62,.10),scal*.75);c=film(mix(p*(lit*.55+vec3(1.,.55,.26)*(.75+1.6*(1.-y))*f),gold*1.1,sat(line+dot_)));}
    else{vec3 p=vT.z<3.5?vec3(.90,.09,.28):vT.z<4.5?vec3(1.,.52,.07):vec3(.05,.50,.46);if(vT.y>.93&&abs(vT.x-.5)<(vT.y-.93)*7.)discard;c=film(p*(lit*.8+vec3(1.,.55,.26)*(1.25*exp(-vT.y*2.2)+.12)*f));c=mix(c,film(gold),step(.42,abs(vT.x-.5))*.8);}}
  o=vec4(c,1.);}` })); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  place() { this.m.compose(this.at, this.q, ONE); }
}
const ONE = new Vector3(1, 1, 1);

/** the small ones, hundreds of them, far away */
export class Swarm {
  readonly group = new Group(); readonly u = { uUp: { value: 0 }, uHow: { value: 0 } };
  constructor(n = 240) {
    const g = new InstancedBufferGeometry(), rnd = random(31), S = new Float32Array(n * 4); for (let i = 0; i < n; i++) S.set([rnd(), rnd(), rnd(), rnd()], i * 4); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aS", new InstancedBufferAttribute(S, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 90);
    const VERT = (k: number) => `${HEAD}in vec2 position;in vec4 aS;uniform mat4 projectionMatrix,viewMatrix;uniform float uRise,uHow,uTime;out vec2 q;out float vF;void main(){if(aS.w>uHow){q=vec2(0.);vF=0.;gl_Position=vec4(2.);return;}float a=(aS.x*2.-1.)*2.4,R=17.+52.*aS.y;vec3 p=vec3(sin(a)*R,fract(aS.z+uRise*(.6+.5*aS.w))*64.-24.,-cos(a)*R);p.x+=sin(uTime*.3+aS.z*30.)*.8;float top=p.y+24.;vF=smoothstep(0.,6.,top)*smoothstep(64.,52.,top)*(.86+.14*sin(uTime*6.+aS.x*80.));q=position;vec4 c=viewMatrix*vec4(p,1.);c.xy+=position*vec2(.42,.56)*${k.toFixed(1)};gl_Position=projectionMatrix*c;}`;
    const make = (k: number, add: boolean, frag: string) => { const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, ...(add ? { blending: AdditiveBlending } : {}), uniforms: { uTime: U.uTime, uRise: this.u.uUp, uHow: this.u.uHow }, vertexShader: VERT(k), fragmentShader: `${HEAD}in vec2 q;in float vF;out vec4 o;void main(){${frag}}` })); m.frustumCulled = false; m.renderOrder = -12; this.group.add(m); };
    make(4.6, true, "float d=dot(q,q);if(d>1.)discard;o=vec4(vec3(1.,.46,.14)*pow(1.-d,3.)*.36*vF,1.);"); make(1, false, "float w=mix(.62,.92,q.y*.5+.5)-smoothstep(.75,1.,q.y)*.35;float a=smoothstep(w,w-.10,abs(q.x))*smoothstep(1.,.90,abs(q.y));if(a<.02)discard;float f=exp(-dot(q-vec2(0.,-.75),q-vec2(0.,-.75))*.75);vec3 c=mix(vec3(.80,.24,.06),vec3(1.,.83,.46),f);c=mix(c,vec3(1.,.97,.86),smoothstep(.72,1.,f));o=vec4(c*(.75+.35*vF),a*vF);");
  }
  set(how: number, rise: number) { this.group.visible = how > .001; this.u.uHow.value = how; this.u.uUp.value = rise; }
}
