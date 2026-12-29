import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, HalfFloatType, LinearFilter, Matrix4, Mesh, NoColorSpace, Object3D, PerspectiveCamera, Quaternion, RawShaderMaterial, Scene, Shape, ShapeUtils, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture } from "three";
import type { Stage } from "../engine/stage";
import { CANDLE, DEEP, FOCUS, HEAD } from "../engine/glsl";
import { random } from "../lib/random";
import { along, arch, inside, type Point } from "./arch";
import { Cut, Drawing, type Piece } from "./ornament";
import { Probe } from "../engine/probe";
import { tremble } from "./flame";
import { Lamps } from "./lamps";
import { Mosaic } from "./mosaic";
import { empty, Pieces, type Set3 } from "./pieces";
import { lacquer } from "./lacquer";

/* The hall: one wall with a great arch, two long walls, a ceiling that bends down to them, a floor of black stone. In metres. */
export const HALL = { w: 2.3, h: 3.05, top: 4.0, bend: .95, d: 6.4, /** the opening */ a: .94, foot: .34, spring: 1.66, tip: 2.62, deep: .24 };
const H = HALL;
export const OPENING = arch(H.a, H.foot, H.spring, H.tip);
/** what all things in one room have in common: the flames, the room itself, the focus */
export const candlelight = () => ({ ...lacquer, uFire: { value: [new Vector4(0, 1.3, 3.4, 1), new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0)] }, uRoom: { value: new Vector4(H.w, H.top, H.d, .05) }, uSway: { value: new Vector4(0, 0, 1, 0) }, uFocus: { value: new Vector4(4.2, .5, 1, 1) }, uDeep: { value: new Vector4(0, 99, 0, 0) }, uDay: { value: new Vector4(0, 0, 0, 0) }, uBeam: { value: new Vector4(1, .66, .33, 0) }, uOpen: { value: new Vector4(0, 0, 0, 0) } });
export type Light = ReturnType<typeof candlelight>;
/** the lamps in front of the wall */
const LAMPS = Array.from({ length: 9 }, (_, i) => ({ x: (i - 4) * .40, y: 0, z: .30 + .05 * Math.abs(i - 4) * .5, size: .058, turn: (i - 4) * -.06 }));

export type Face = (x: number, y: number) => { p: Vector3; n: Vector3; u: Vector3 };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), QU = Math.PI / 2; export const LONG = H.bend * QU;
export const FRONT: Face = (x, y) => ({ p: V(x, y, 0), n: V(0, 0, 1), u: V(1, 0, 0) });
export const COVE: Face = (x, s) => { const f = (s / LONG) * QU; return { p: V(x, H.h + H.bend * Math.sin(f), H.bend * (1 - Math.cos(f))), n: V(0, -Math.sin(f), Math.cos(f)), u: V(1, 0, 0) }; };
export const ROOF: Face = (x, z) => ({ p: V(x, H.top, z), n: V(0, -1, 0), u: V(1, 0, 0) });
const LEFT: Face = (x, y) => ({ p: V(-H.w, y, -x), n: V(1, 0, 0), u: V(0, 0, -1) }), RIGHT: Face = (x, y) => ({ p: V(H.w, y, x), n: V(-1, 0, 0), u: V(0, 0, 1) });
const COVEL: Face = (x, s) => { const f = (s / LONG) * QU; return { p: V(-H.w + H.bend * (1 - Math.cos(f)), H.h + H.bend * Math.sin(f), -x), n: V(Math.cos(f), -Math.sin(f), 0), u: V(0, 0, -1) }; };
const COVER: Face = (x, s) => { const f = (s / LONG) * QU; return { p: V(H.w - H.bend * (1 - Math.cos(f)), H.h + H.bend * Math.sin(f), x), n: V(-Math.cos(f), -Math.sin(f), 0), u: V(0, 0, 1) }; };

/** the drawing goes onto a surface: from here on every piece has its place in the hall */
export function onto(list: Piece[], f: Face, to: Set3, seed = 1, lift = .0015) {
  const rnd = random(seed), m = new Matrix4(), q = new Quaternion(), v = new Vector3(), a = new Vector3(), b = new Vector3();
  for (const p of list) { const { p: at, n, u } = f(p.x, p.y); v.crossVectors(n, u); const c = Math.cos(p.a), s = Math.sin(p.a); a.copy(u).multiplyScalar(c).addScaledVector(v, s); b.copy(u).multiplyScalar(-s).addScaledVector(v, c); m.makeBasis(a, b, n); q.setFromRotationMatrix(m);
    to.at.push(at.x + n.x * lift, at.y + n.y * lift, at.z + n.z * lift); to.turn.push(q.x, q.y, q.z, q.w); to.form.push(p.w, p.h, p.cut, p.tint); to.luck.push(rnd(), rnd(), rnd(), rnd()); }
}

/** the bands beside and above the arch */ export const BAND = .13, BESIDE = H.a + .245, ABOVE = H.tip + .20;
const out = (o: number) => arch(H.a, H.foot, H.spring, H.tip, 9, .05, o);
export const EDGE = out(.012);
/** everything that belongs to the great arch. half: how wide the wall is */
export function dress(one: Drawing, half: number) {
  const F = BAND, X = BESIDE, tipY = ABOVE;
  for (const p of along(out(.028), .026)) one.put(Cut.Round, p.x, p.y, .0095, undefined, 0, 0);
  along(out(.074), .062).forEach((p, i) => one.put(Cut.Drop, p.x, p.y, .0215, .034, p.a, i % 2 ? 0 : 0)); along(out(.074), .062, .031).forEach((p) => one.put(Cut.Kite, p.x - Math.sin(p.a) * .021, p.y + Math.cos(p.a) * .021, .0075, .0105, p.a, 1));
  for (const p of along(out(.122), .026)) one.put(Cut.Round, p.x, p.y, .0085, undefined, 0, 0);
  for (const s of [-1, 1]) { one.band(s * (X + F / 2), .10, H.h - .30, F, QU, 1); one.rose(s * (H.a - .085), H.tip - .115, .185, 16, 1); one.scroll(s * (H.a - .43), H.tip + .035, .115, s, s > 0 ? .2 : Math.PI - .2, 1.25, 2); one.scroll(s * (H.a + .015), H.tip - .43, .105, -s, s > 0 ? 1.9 : Math.PI - 1.9, 1.2, 2); }
  one.band(-X - F, tipY, 2 * (X + F), F, 0, 1); one.frieze(-half, tipY + F * .55 + .01, half * 2, .115);
}
function drawings() {
  const all: Set3 & { front: number; cove: number } = { ...empty(), front: 0, cove: 0 }, F = BAND, X = BESIDE, tipY = ABOVE;
  // the wall with the arch
  const one = new Drawing(3, (x, y, r) => !inside(EDGE, x, y) && !(Math.abs(x) < H.a + .01 && y < H.foot + .3) && Math.abs(x) < H.w - r); dress(one, H.w);
  for (const s of [-1, 1]) one.band(s < 0 ? -H.w : H.a + .03, .60, H.w - H.a - .03, .085, 0, 2);
  for (const s of [-1, 1]) one.diaper(s > 0 ? X + F + .02 : -H.w + .02, .70, s > 0 ? H.w - .02 : -X - F - .02, tipY - .08, .30, .46);
  one.dust(-X, .62, X, tipY - .06, 2600); one.dust(-H.w, .66, -X - F, tipY, 700); one.dust(X + F, .66, H.w, tipY, 700); onto(one.list, FRONT, all, 11); all.front = all.at.length / 3;
  // where the wall bends into the ceiling
  const gone = (s: number) => H.bend * (1 - Math.cos((s / LONG) * QU)), two = new Drawing(5, (x, y, r) => y > r && y < LONG - r && Math.abs(x) < H.w - gone(y) - r), long = new Drawing(5, (x, y, r) => y > r && y < LONG - r && x > gone(y) + r && x < H.d - r);
  for (const [d, a, b] of [[two, -H.w, H.w], [long, 0, H.d]] as const) { d.band(a, .055, b - a, .085, 0, 3); d.band(a, LONG - .055, b - a, .085, 0, 1); d.diaper(a, .12, b, LONG - .12, .345, .53); } two.dust(-H.w, .1, H.w, LONG - .1, 700);
  onto(two.list, COVE, all, 12); all.cove = all.at.length / 3; onto(long.list, COVER, all, 13); onto(long.list.map((p) => ({ ...p, x: -p.x, a: -p.a, w: p.cut === Cut.Mango ? -p.w : p.w })), COVEL, all, 14);
  // the ceiling
  const e = H.w - H.bend, roof = new Drawing(7, (x, y, r) => Math.abs(x) < e - r && y > H.bend + r && y < H.d - r); roof.lattice(-e, H.bend, e, H.d, .62); onto(roof.list, ROOF, all, 15);
  // the long walls: fields between bands
  const side = new Drawing(9, (x, _y, r) => x > r && x < H.d - r); for (let i = 0; i < 4; i++) { const x = .12 + i * 1.62; side.band(x, .66, tipY - .74, F, QU, 1); side.diaper(x + .16, .74, x + 1.52, tipY - .08, .30, .46); }
  side.band(0, .60, H.d, .085, 0, 2); side.band(0, tipY, H.d, F, 0, 1); side.frieze(0, tipY + F * .55 + .01, H.d, .115); onto(side.list, RIGHT, all, 16); onto(side.list.map((p) => ({ ...p, x: -p.x, a: -p.a, w: p.cut === Cut.Mango ? -p.w : p.w })), LEFT, all, 17);
  // the inside of the arch, seen from the front as a line of light
  const rim = random(4), pts = along(OPENING, .034); for (const z of [-.05, -.115, -.18]) for (const p of pts) { const n = V(Math.sin(p.a), -Math.cos(p.a), 0), u = V(Math.cos(p.a), Math.sin(p.a), 0), v = new Vector3().crossVectors(n, u), q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(u, v, n)); all.at.push(p.x + n.x * .002, p.y + n.y * .002, z); all.turn.push(q.x, q.y, q.z, q.w); all.form.push(z === -.115 ? .014 : .009, z === -.115 ? .022 : .009, z === -.115 ? Cut.Kite : Cut.Round, z === -.115 ? 4 : 0); all.luck.push(rim(), rim(), rim(), rim()); }
  return all;
}

/** surfaces that carry the mirrors: gilded plaster with a relief */
export const VERT = /* glsl */ `${HEAD}${DEEP}in vec3 position,normal,tangent;in vec3 uv;uniform mat4 projectionMatrix,viewMatrix;out vec3 vP,vN,vX;out vec3 vUv;out float vZ;void main(){vP=position;vN=normal;vX=tangent;vUv=uv;vec4 v=viewMatrix*vec4(position-vec3(0.,0.,uDeep.x),1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const HEADS = /* glsl */ `${HEAD}${DEEP}${CANDLE}${FOCUS}
in vec3 vP,vN,vX,vUv;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uRelief,uGrain;uniform vec4 uCome;
float arrived(){return 1.-smoothstep(uCome.w-.55,uCome.w-.05,distance(vP,uCome.xyz));}
`;
export const WALL = /* glsl */ `${HEADS}uniform vec3 uLac,uVault;uniform float uDull; // by day at home: how much more the colour counts than the gold
void main(){if(vP.z>uDeep.y)discard;vec3 N=normalize(vN),X=normalize(vX),Y=cross(N,X),v=normalize(vP-EYE);if(dot(N,v)>0.)N=-N;
  vec4 r=texture(uRelief,vUv.xy/.52);vec2 n2=(r.xy-.5)*2.;vec4 g=texture(uGrain,vUv.xy*3.1);vec3 n=normalize(N*1.05-X*(n2.x*1.15+(g.r-.5)*.10)+Y*(n2.y*1.15+(g.g-.5)*.10));float deep=r.b;
  // gold leaf on what stands out; in the depth old lacquer, wine red on the walls and blue like the night above
  float leaf=vUv.z>1.5&&vUv.z<2.5||vUv.z>3.5?1.:smoothstep(.34,.58,deep+(g.b-.5)*.20);vec3 lac=vUv.z>2.5&&vUv.z<3.5?uVault:uLac;
  vec3 au=metal(vP,v,n,vec3(1.,.69,.30),.38,(.35+.65*deep)*(1.-.62*uDull)),pl=(lit(vP,n,.12)+WARM*uRoom.w*burning()*.6+day(vP,n,N)*(1.+1.9*uDull))*lac*(.35+.65*deep)*(.8+.4*g.a)+metal(vP,v,normalize(N+(n-N)*.35),vec3(.045),.24,.5);
  if(vUv.z>3.5){ // dark enamel, quite smooth
    vec3 m=normalize(N+vec3((g.r-.5)*.02,(g.g-.5)*.02,0.));au=(lit(vP,m,.1)+WARM*uRoom.w*burning()*.6+day(vP,m,N))*(uLac*.15+vec3(.005,.009,.012))+metal(vP,v,m,vec3(.045),.16,.8);leaf=1.;}
  o=vec4(aged((mix(pl,au*(.75+.5*g.b),leaf*.94)+spots(vP,N)*(vUv.z>3.5?0.:.5+.5*deep))*arrived()),blur(vZ));
}`;
/** black stone, polished, with a thin inlay */
const FLOOR = /* glsl */ `${HEADS}uniform sampler2D uUnder;uniform vec2 uRes;
void main(){if(vP.z>uDeep.y)discard;vec3 v=normalize(vP-EYE);vec4 g=texture(uGrain,vUv.xy*.8);float vein=smoothstep(.10,.0,abs(texture(uGrain,vUv.xy*.23+g.xy*.10).g-.5))*.6;vec3 n=normalize(vec3((g.r-.5)*.010,1.,(g.g-.5)*.010));float f=.05+.95*pow(1.-max(0.,dot(-v,n)),5.);
  vec3 m=textureLod(uUnder,gl_FragCoord.xy/uRes+(g.rg-.5)*.010,0.).rgb;vec2 t=abs(fract(vUv.xy/.62)-.5)*.62;float line=smoothstep(.0055,.0035,min(.31-t.x,.31-t.y));
  vec3 c=aged((lit(vP,n,0.)+day(vP,n,vec3(0.,1.,0.)))*mix(vec3(.018,.016,.016),vec3(.10,.085,.07),vein))+m*(f+.13);c=mix(c,aged(metal(vP,v,n,vec3(1.,.70,.31),.30,.6)),line*.8);o=vec4(c*arrived(),blur(vZ));
}`;
export class Skin {
  private p: number[] = []; private n: number[] = []; private x: number[] = []; private u: number[] = []; private i: number[] = [];
  /** a sheet: every corner comes from f */
  sheet(f: (s: number, t: number) => { p: Vector3; n: Vector3; u: Vector3; uv: [number, number] }, ns: number, nt: number, kind = 0) { const o = this.p.length / 3; for (let t = 0; t <= nt; t++) for (let s = 0; s <= ns; s++) { const e = f(s / ns, t / nt); this.add(e.p, e.n, e.u, e.uv, kind); } for (let t = 0; t < nt; t++) for (let s = 0; s < ns; s++) { const a = o + t * (ns + 1) + s, b = a + 1, c = a + ns + 1, d = c + 1; this.i.push(a, b, d, a, d, c); } }
  add(p: Vector3, n: Vector3, u: Vector3, uv: [number, number], kind = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.x.push(u.x, u.y, u.z); this.u.push(uv[0], uv[1], kind); return this.p.length / 3 - 1; }
  face(f: Face, x0: number, y0: number, x1: number, y1: number, nx = 1, ny = 1, kind = 0) { this.sheet((s, t) => { const x = x0 + (x1 - x0) * s, y = y0 + (y1 - y0) * t; return { ...f(x, y), uv: [x, y] }; }, nx, ny, kind); }
  /** a wall with a hole */
  holed(x0: number, y0: number, x1: number, y1: number, ...holes: Point[][]) { const s = new Shape([new Vector2(x0, y0), new Vector2(x1, y0), new Vector2(x1, y1), new Vector2(x0, y1)]), h = holes.map((l) => l.map(([x, y]) => new Vector2(x, y))); const pts = s.getPoints(), tri = ShapeUtils.triangulateShape(pts, h), o = this.p.length / 3; for (const q of [...pts, ...h.flat()]) this.add(V(q.x, q.y, 0), V(0, 0, 1), V(1, 0, 0), [q.x, q.y]); for (const t of tri) this.i.push(o + t[0], o + t[1], o + t[2]); }
  /** the depth of an opening */
  deep(line: Point[], deep: number, z = 0) { const n = line.length; this.sheet((a, t) => { const i = Math.round(a * (n - 1)), p = line[i], q = line[Math.max(0, i - 1)], r = line[Math.min(n - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1; return { p: V(p[0], p[1], z - t * deep), n: V(dy / l, -dx / l, 0), u: V(dx / l, dy / l, 0), uv: [i * .011, t * deep] }; }, n - 1, 1); }
  /** a round bar along a line, half in the wall */
  bar(line: Point[], r: number, z = 0) { const n = line.length, K = 7; this.sheet((s, t) => { const i = Math.round(s * (n - 1)), p = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, f = t * Math.PI, c = Math.cos(f), q = Math.sin(f), nx = -dy / l, ny = dx / l; return { p: V(p[0] + nx * c * r, p[1] + ny * c * r, z + q * r), n: V(nx * c, ny * c, q), u: V(dx / l, dy / l, 0), uv: [i * .011, t * r * 3] }; }, n - 1, K, 2); }
  mesh(m: RawShaderMaterial) { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute("tangent", new BufferAttribute(new Float32Array(this.x), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(this.u), 3)); g.setIndex(this.i); const q = new Mesh(g, m); q.frustumCulled = false; return q; }
}
export class Hall {
  readonly group = new Object3D(); readonly pieces: Pieces; readonly floor: Mesh; readonly walls: Mesh;
  readonly u: Record<string, IUniform>; readonly f: Record<string, IUniform>;
  readonly mirror: Mosaic; readonly lamps: Lamps; /** so many of the mirrors are on the wall with the arch; so many with the bend above it */ readonly front: number; readonly cove: number; readonly probe = new Probe(256); private under?: WebGLRenderTarget; private readonly low = new PerspectiveCamera();
  constructor(readonly light: Light, maps: { relief: Texture; grain: Texture }) {
    const all = drawings(); this.front = all.front; this.cove = all.cove; this.pieces = new Pieces(all, { ...light, ...this.probe.u } as Record<string, IUniform>); const come = this.pieces.u.uCome;
    this.u = { ...light, uCome: come, uRelief: { value: maps.relief }, uGrain: { value: maps.grain } } as Record<string, IUniform>; this.f = { ...this.u, uUnder: { value: null }, uRes: { value: new Vector2(1, 1) } };
    const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: WALL, uniforms: this.u, side: DoubleSide }), s = new Skin(), w = H.w;
    s.holed(-w, 0, w, H.h, OPENING); s.face(COVE, -w, 0, w, LONG, 1, 14, 3); s.face(ROOF, -w, H.bend, w, H.d, 1, 1, 3); s.face(LEFT, -H.d, 0, 0, H.h); s.face(RIGHT, 0, 0, H.d, H.h); s.face(COVEL, -H.d, 0, 0, LONG, 1, 14, 3); s.face(COVER, 0, 0, H.d, LONG, 1, 14, 3);
    // the depth of the arch, its sill, and gold bars along its edge
    s.deep(OPENING, H.deep);
    s.sheet((a, t) => ({ p: V((a * 2 - 1) * H.a, H.foot, -t * H.deep), n: V(0, 1, 0), u: V(1, 0, 0), uv: [a * 2 * H.a, t * H.deep] }), 1, 1); s.bar(OPENING, .011); s.bar(OPENING, .008, -H.deep + .004); s.bar([[-w, H.foot], [w, H.foot]], .014); s.bar([[-w, H.h - .004], [w, H.h - .004]], .02); for (const y of [.555, .645]) for (const q of [-1, 1]) s.bar(q < 0 ? [[-w, y], [-H.a - .022, y]] : [[H.a + .022, y], [w, y]], .009);
    this.walls = s.mesh(m); const f = new Skin(); f.sheet((a, t) => ({ p: V((a * 2 - 1) * w, 0, t * H.d), n: V(0, 1, 0), u: V(1, 0, 0), uv: [(a * 2 - 1) * w, t * H.d] }), 1, 1, 1); this.floor = f.mesh(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FLOOR, uniforms: this.f, side: DoubleSide })); this.mirror = new Mosaic(OPENING, -H.deep + .003, .058, { ...light, ...this.probe.u } as Record<string, IUniform>); this.lamps = new Lamps(LAMPS, light as unknown as Record<string, IUniform>); this.group.add(this.walls, this.pieces.mesh, this.mirror.mesh, this.floor, this.lamps.group);
  }
  /** how far the hall has come out of the dark, from the middle of the arch */
  come(r: number, soft = .5, far = .35, x = 0, y = 1.42) { for (const p of [this.pieces, this.mirror.pieces]) { p.u.uCome.value.set(x, y, p === this.pieces ? 0 : -H.deep, r); p.u.uWay.value.x = soft; p.u.uWay.value.y = far; } }
  /** the light of the lamps on the floor: they burn in three groups */
  tick(t: number, wind = 0) { this.lamps.tick(t, wind); const f = this.light.uFire.value, n = LAMPS.length; for (let g = 0; g < 3; g++) { let w = 0, x = 0; LAMPS.forEach((l, i) => { if (Math.min(2, Math.floor((i / n) * 3)) !== g) return; const k = this.lamps.on[i]; w += k; x += k * l.x; }); f[g + 1].set(w ? x / w : 0, .26, LAMPS[0].z + .02, w * .20 * tremble(t, g * 5 + 1)); } }
  /** the mirrors get to know their hall */
  see(gl: Stage["gl"], scene: Scene, at = new Vector3(0, 1.6, 2.4)) { const f = this.light.uFire.value, w = f.reduce((a, b) => a + b.w, 0); this.floor.visible = false; this.probe.take(gl, scene, at, w); this.floor.visible = true; }
  /** what the floor shows: the same hall once more, upside down */
  below(stage: Stage, scene: Scene, cam: PerspectiveCamera, floors: Mesh[] = [this.floor], back = 0) {
    const w = Math.max(2, stage.width >> 1), h = Math.max(2, stage.height >> 1), l = this.low; if (!this.under || this.under.width !== w || this.under.height !== h) { this.under?.dispose(); this.under = new WebGLRenderTarget(w, h, { type: HalfFloatType, colorSpace: NoColorSpace, minFilter: LinearFilter, magFilter: LinearFilter }); this.f.uUnder.value = this.under.texture; } (this.f.uRes.value as Vector2).set(stage.width, stage.height);
    // only as much of it as there is floor to see
    const far = new Vector3(0, 0, -back).project(cam), top = Math.min(1, Math.max(0, far.y * .5 + .5) + .02); if (top <= .021) return;
    l.matrixAutoUpdate = l.matrixWorldAutoUpdate = false; l.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld); l.matrixWorldInverse.copy(l.matrixWorld).invert(); l.projectionMatrix.copy(cam.projectionMatrix); l.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    const was = stage.gl.getRenderTarget(); const seen = floors.map((f) => f.visible); floors.forEach((f) => (f.visible = false)); this.under.scissorTest = true; this.under.scissor.set(0, 0, w, Math.ceil(h * top)); stage.gl.setRenderTarget(this.under); stage.gl.clear(); const pic = this.mirror.u.uPic.value, w0 = pic.w; pic.w *= .42; stage.gl.render(scene, l); pic.w = w0; floors.forEach((f, i) => (f.visible = seen[i])); stage.gl.setRenderTarget(was);
  }
}
