import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DstColorFactor, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Object3D, OneFactor, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, ZeroFactor, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { tex } from "../engine/tex";
import { photo } from "../photos";
import set from "./niches.json";
import { PRINT } from "./mosaic";

/* Eight niches in a wall, each with something in it. They are photographs of a model, taken once for every place where her flame can
   be. How the light changes between them is kept as nine small pictures; for any place in between they are mixed again. So the
   shadows really go where they belong when she moves her finger. */
type Item = { top: number; most: number[]; ways: number[]; flame: number[]; spots: { kind: string; at: number[][] }[] };
const S = set as unknown as { names: string[]; gx: number[]; gz: number[]; front: number; box: [number, number, number, number]; arch: [number, number, number]; back: [number, number, number, number, number]; list: Item[] };
export const NICHE = { a: S.arch[0], spring: S.arch[1], tip: S.arch[2], half: S.back[0], deep: S.back[1], dome: S.back[2], wall: S.back[3], tilt: S.back[4] }, NAMES = S.names;
/** one niche in the wall: its middle, how high its floor is, how large it is */
export type Cell = { x: number; foot: number; s: number };
const [X0, X1, Z0, Z1] = S.box, ACROSS = 4, DOWN = 2, UP = 1 / Math.cos(NICHE.tilt), BACK = -.030;
/** a point in the picture of a niche (0..1 from the left, 0..1 from below), in the wall */
export const spot = (c: Cell, u: number, v: number): [number, number] => [c.x + (X0 + (X1 - X0) * u) * c.s, c.foot + (Z0 + (Z1 - Z0) * v) * UP * c.s];
const VERT = /* glsl */ `${HEAD}in vec2 position;in vec4 iCell;in float iWho;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uBox;out vec3 vP;out vec2 vAt;out float vZ;flat out int vI;flat out vec2 vTile;
void main(){vI=gl_InstanceID;vec2 e=mix(uBox.xz,uBox.yw,position);vAt=e;vTile=vec2(mod(iWho,4.),floor(iWho/4.+.001));vP=vec3(iCell.x+e.x*iCell.z,iCell.y+e.y*${UP.toFixed(5)}*iCell.z,${BACK.toFixed(3)});vec4 v=viewMatrix*vec4(vP,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`;
/** what the two mirrors on their stands look at: the town behind her at this hour, and its picture in a pool */
const VIEW = /* glsl */ `uniform vec4 uOpen;
float dome(float x,float c,float r,float foot){float d=abs(x-c);return d<r?foot+sqrt(r*r-d*d)*1.12+.10*exp(-d*60.)*r*4.:0.;}
vec3 view(vec2 g){
  float y=g.y*.92+.20,x=g.x*1.12,up=abs(y+.03)-.03,wet=smoothstep(.01,-.01,y+.03);x+=wet*.012*sin(up*90.);float day_=dot(uOpen.rgb,vec3(.3,.5,.2)),dark=1./(1.+9.*day_);
  vec3 sky=uOpen.rgb*mix(vec3(1.55,1.10,.78),vec3(.50,.72,1.12),smoothstep(.0,.95,up))+vec3(.9,.42,.16)*.05*exp(-up*4.);vec2 st=floor(vec2(x,up)*26.);sky+=dark*dark*.5*step(.93,hash(st))*smoothstep(.16,.02,length(fract(vec2(x,up)*26.)-.5))*smoothstep(.25,.6,up);
  float a=max(max(dome(x,-.06,.27,.15),max(dome(x,-.55,.13,.12),dome(x,.46,.15,.12))),max(.12,max(dome(x,-.86,.09,.20),dome(x,.84,.11,.16))));a=max(a,max(step(abs(x+.36),.022)*(.44-abs(x+.36)*2.),step(abs(x-.26),.022)*(.40-abs(x-.26)*2.)));
  vec3 wall=uOpen.rgb*mix(vec3(.24,.13,.09),vec3(.62,.44,.34),smoothstep(.0,.42,up))+vec3(1.,.42,.12)*dark*.10*exp(-up*12.);vec2 w=vec2(fract(x*13.)-.5,(up-.075)*13.);wall+=vec3(1.,.60,.24)*(.35+1.1*dark)*smoothstep(.20,.13,max(abs(w.x)*1.3,abs(w.y)*.62))*step(up,.13);w=vec2(fract(x*21.+.3)-.5,(up-.018)*21.);wall+=vec3(1.,.55,.18)*(.6+1.6*dark)*smoothstep(.32,.05,length(w));
  vec3 c=mix(sky,wall,smoothstep(.006,-.006,up-a));c*=mix(1.,.52,wet);return c;
}`;
const FRAG = /* glsl */ `${HEAD}${CANDLE}${FOCUS}${VIEW}in vec3 vP;in vec2 vAt;in float vZ;flat in int vI;flat in vec2 vTile;out vec4 o;uniform vec3 cameraPosition;
uniform sampler2D uAll,uWay1,uWay2,uWay3,uRest;uniform vec4 uBox,uMost[8],uW1[8],uW2[8],uW3[8];uniform vec2 uLean;uniform vec4 uKeep;
// how far behind the wall something is at this place of the picture (roughly)
float behind(vec2 p){float x=p.x/${NICHE.half.toFixed(3)},h=(p.y-${NICHE.spring.toFixed(3)})/${NICHE.dome.toFixed(3)},d=${NICHE.wall.toFixed(3)}+${NICHE.deep.toFixed(3)}*sqrt(max(0.,1.-x*x))*(h>0.?sqrt(max(0.,1.-h*h)):1.);return min(d,max(0.,p.y+.01)/.19);}
void main(){
  vec2 p=vAt-uLean*behind(vAt),q=clamp((p-uBox.xz)/(uBox.yw-uBox.xz),.004,.996);vec2 uv=(vTile+vec2(q.x,1.-q.y))/vec2(${ACROSS}.,${DOWN}.);uv.y=1.-uv.y;vec4 most=uMost[vI],w1=uW1[vI],w2=uW2[vI],w3=uW3[vI];
  vec3 s=pow(texture(uAll,uv).rgb,vec3(2.2))*most.x,r=texture(uRest,uv).rgb;float glass=smoothstep(.84,.96,min(r.x,min(r.y,r.z)));r*=r;float f=max(0.,w1.x+dot(w1.yzw,texture(uWay1,uv).rgb)+dot(w2.xyz,texture(uWay2,uv).rgb)+dot(w3.xyz,texture(uWay3,uv).rgb));
  vec3 c=WARM*(f*uKeep.x+uRoom.w*burning()*uKeep.z*(.4+.6*r.x*most.y))+WARM*vec3(1.,.95,.86)*(r.z*most.w*w2.w*uKeep.y);
  if(uDay.x+uDay.y>.001){c+=mix(vec3(1.,.92,.82),vec3(.40,.62,1.30),uBeam.w)*uDay.x*r.x*most.y*uKeep.w;if(uDay.y>.001)c+=SUN*uDay.y*5.6*r.y*most.z*sunny(vP)+spots(vP,vec3(0.,0.,1.))*.35;}
  c*=s;
  if(glass>.01){bool round_=vTile.y<.5;vec2 g=round_?(p-vec2(0.,.603))/.142:(p-vec2(.054,.376))/.150;float e=round_?smoothstep(.84,.98,length(g)):0.;vec2 to=(vP.xy-cameraPosition.xy)*vec2(.10,.06);
    vec3 m=view(g*(1.-.30*e)*(round_?.92:.80)+to)*vec3(.95,.95,.90)*(1.+.5*e);float cz=cameraPosition.z,s=cz/(cz+uFire[0].z);vec2 q=(vP.xy-mix(cameraPosition.xy,uFire[0].xy,s))/(.20*s);m+=little(q)*uFire[0].w*16.+WARM*uFire[0].w*.10*exp(-dot(q,q)*.9);
    m*=1.-.45*smoothstep(.93,1.02,round_?length(g):0.);c=mix(c,m,glass);}
  o=vec4(c,blur(vZ));
}`;
/** a photo in one of the small frames: it only takes light away, so it lies in the same shadows as its frame */
const PIC = /* glsl */ `${HEAD}${PRINT}in vec2 v;flat in vec4 vCut;flat in float vKind;out vec4 o;uniform sampler2D uPhoto;void main(){vec2 q=v*2.-1.;float a=vKind>1.5?1.:vKind>.5?smoothstep(1.03,.97,length(q)):1.;if(vKind>1.5){float x=abs(q.x),y=v.y;float t=sqrt(max(0.,1.-x*x));a=y<.60?1.:smoothstep(.02,-.02,y-(.58+.42*t));}if(a<.01)discard;vec3 c=print(texture(uPhoto,vec2(vCut.x+vCut.z*v.x,1.-vCut.y-vCut.w*(1.-v.y))).rgb);o=vec4(mix(vec3(1.),c*1.25,a),1.);}`;

export class Niches {
  readonly group = new Object3D(); cells: Cell[] = []; private mesh!: Mesh; private frames = new Object3D(); private photos: Texture[] = [];
  /** how strong the small lamp of each niche burns */ readonly on = S.names.map(() => 0);
  readonly u = { uAll: { value: null as Texture | null }, uWay1: { value: null as Texture | null }, uWay2: { value: null as Texture | null }, uWay3: { value: null as Texture | null }, uRest: { value: null as Texture | null }, uBox: { value: new Vector4(X0, X1, Z0, Z1) }, uMost: { value: S.list.map((l) => new Vector4(l.top, ...(l.most as [number, number, number]))) }, uW1: { value: S.list.map(() => new Vector4()) }, uW2: { value: S.list.map(() => new Vector4()) }, uW3: { value: S.list.map(() => new Vector4()) }, uLean: { value: new Vector2() }, /** her flame, the lamps, what the room gives back, the sky */ uKeep: { value: new Vector4(1, 2.2, .5, 1.1) } };
  constructor(readonly light: { uFire: { value: Vector4[] } } & Record<string, IUniform>) {}
  async load(ids: string[]) {
    const [a, b, c, d, e] = await Promise.all([tex("/art/niche-a.webp", { mips: true, sharp: 4 }), ...["b", "c", "d", "e"].map((l) => tex(`/art/niche-${l}.jpg`, { mips: true, sharp: 4 }))]); this.u.uAll.value = a; this.u.uWay1.value = b; this.u.uWay2.value = c; this.u.uRest.value = d; this.u.uWay3.value = e;
    this.photos = await Promise.all(ids.map((id) => tex(`/photos/${id}.webp`, { mips: true, wide: 260 }))); this.ids = ids;
  }
  private ids: string[] = [];
  /** the wall has got another shape. which: for every cell the number of the thing in it */
  place(cells: Cell[]) {
    this.cells = cells; for (const o of [...this.group.children]) this.group.remove(o); this.mesh?.geometry.dispose(); const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = cells.length; g.setAttribute("iCell", new InstancedBufferAttribute(Float32Array.from(cells.flatMap((c) => [c.x, c.foot, c.s, 0])), 4)); g.setAttribute("iWho", new InstancedBufferAttribute(Float32Array.from(cells.map((_, i) => i)), 1));
    const m = (this.mesh = new Mesh(g, this.mesh?.material ?? new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.light, ...this.u } as never }))); g.boundingSphere = new Sphere(new Vector3(), 50); m.frustumCulled = false; this.group.add(m, this.frames);
    // our photos in the small frames
    for (const o of [...this.frames.children]) { this.frames.remove(o); (o as Mesh).geometry.dispose(); ((o as Mesh).material as RawShaderMaterial).dispose(); } const at = S.names.indexOf("prints"), cell = cells[at], list = S.list[at].spots;
    list.forEach((f, i) => { const t = this.photos[i % Math.max(1, this.photos.length)]; if (!t || !cell) return; const P = f.at.map(([x, y]) => spot(cell, x, y)), g2 = new BufferGeometry(), w = f.kind === "rect" ? .215 / .285 : f.kind === "oval" ? .150 / .195 : .105 / .130, id = this.ids[i % this.ids.length], c = photo(id), size = t.userData as { width: number; height: number }, r = size.width / size.height;
      // as much of the photo as fits, with both faces in it
      const [mx, my, R] = c.round ?? [.5, .45, .42], cw = Math.min(1, f.kind === "arch" ? R * 1.86 : 1, (1 * w) / r), ch = (cw * r) / w, k = Math.min(1, 1 / ch), W = cw * k, H2 = ch * k, x0 = Math.min(1 - W, Math.max(0, mx - W / 2)), y0 = Math.min(1 - H2, Math.max(0, my - H2 * .5)); void R;
      g2.setAttribute("position", new BufferAttribute(new Float32Array(P.flatMap(([x, y]) => [x, y, BACK + .002])), 3)); g2.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g2.setIndex([0, 1, 2, 0, 2, 3]);
      const q = new Mesh(g2, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { uPhoto: { value: t }, uCut: { value: new Vector4(x0, y0, W, H2) }, uKind: { value: f.kind === "oval" ? 1 : f.kind === "arch" ? 2 : 0 } }, vertexShader: "precision highp float;in vec3 position;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uCut;uniform float uKind;out vec2 v;flat out vec4 vCut;flat out float vKind;void main(){v=uv;vCut=uCut;vKind=uKind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: PIC, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor })); q.frustumCulled = false; q.renderOrder = 3; this.frames.add(q); });
  }
  /** where the small lamp in a niche burns, and how large its flame is */
  flame(i: number): [number, number, number, number] { const c = this.cells[i], f = S.list[i].flame, [x, y] = spot(c, f[0], f[1]); return [x, y, BACK + .012, c.s * (NAMES[i] === "lantern" ? .10 : .125)]; }
  /** her flame has moved */
  tick() {
    const f = this.light.uFire.value[0], { gx, gz, front } = S, NX = gx.length, find = (l: number[], v: number): [number, number] => { if (v <= l[0]) return [0, 0]; for (let i = 0; i < l.length - 1; i++) if (v < l[i + 1]) return [i, (v - l[i]) / (l[i + 1] - l[i])]; return [l.length - 2, 1]; };
    this.cells.forEach((c, n) => {
      const x = (f.x - c.x) / c.s, y = (f.y - c.foot) / c.s, [i, a] = find(gx, x), [j, b] = find(gz, y), w = S.list[n].ways, W = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; const A = a * a * (3 - 2 * a) * .5 + a * .5, B = b * b * (3 - 2 * b) * .5 + b * .5;
      for (const [u, v, k] of [[i, j, (1 - A) * (1 - B)], [i + 1, j, A * (1 - B)], [i, j + 1, (1 - A) * B], [i + 1, j + 1, A * B]] as const) { if (k === 0) continue; const o = (v * NX + u) * 10; for (let q = 0; q < 10; q++) W[q] += w[o + q] * k; }
      // the light gets weaker with the distance
      const dx = f.x - c.x, dy = f.y - (c.foot + .42 * c.s), d2 = dx * dx + dy * dy + f.z * f.z, k = (1.35 * f.w) / (d2 + .12); void front; this.u.uW1.value[n].set(W[0] * k, W[1] * k, W[2] * k, W[3] * k); this.u.uW2.value[n].set(W[4] * k, W[5] * k, W[6] * k, this.on[n]); this.u.uW3.value[n].set(W[7] * k, W[8] * k, W[9] * k, 0);
    });
  }
}
