import { BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector3, type Data3DTexture, type Texture } from "three";
import { tex } from "../engine/tex";
import { solid, type Uniforms } from "../space/view";
import SIGNS from "./signs.json";

/* The town around our roof. Lanes, houses with people at home, lamps, and signs that all talk about the same girl. */
export const DOWN = -10.4;
const BW = 58, BD = 33, LANE = 6.4;
const dice = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** the haze of a warm night; everything far away ends in it */
export const HAZE = /* glsl */ `
uniform float uHaze; vec3 hazeCol(vec3 d) { float h = clamp(d.y * 2.6 + .12, 0., 1.); return mix(vec3(.098, .046, .056), vec3(.012, .013, .034), pw(h, .42)); }
vec3 haze(vec3 c, vec3 p, vec3 eye) { vec3 d = p - eye; float l = length(d); float a = 1. - exp(-(l * .0016 + max(0., l - 60.) * .0012) * uHaze * mix(.36, 1., (1. - smoothstep(.15, .80, abs(d.y / l))))); return mix(c, hazeCol(d / l) * 1.15, clamp(a, 0., .985)); }`;

const BOX_V = /* glsl */ `in vec3 position, normal; in vec4 at, size; uniform float uGrow; out vec3 vP, vN, vL; out vec2 vU; flat out vec4 vS; flat out vec3 vHalf;
void main() { vec3 h = vec3(size.x, size.y, size.z) * vec3(.5, 1., .5); vec3 q = position * h; float c = cos(at.w), s = sin(at.w); vL = q; vHalf = h; vec3 w = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + at.xyz; vP = w; vN = vec3(c * normal.x + s * normal.z, normal.y, -s * normal.x + c * normal.z); vU = abs(normal.x) > .5 ? vec2(-normal.x * q.z + h.z, q.y) : vec2(normal.z * q.x + h.x, q.y); vS = vec4(size.w, fract(size.w * 17.31), fract(size.w * 91.7), abs(normal.x) > .5 ? h.z * 2. : h.x * 2.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const BOX_F = /* glsl */ `in vec3 vP, vN, vL; in vec2 vU; flat in vec4 vS; flat in vec3 vHalf; uniform sampler2D tFlats; uniform float T, uK; ${HAZE}
vec3 wallCol(float s) { float k = floor(s * 8.); return k < 1. ? vec3(.62, .46, .24) : k < 2. ? vec3(.55, .30, .22) : k < 3. ? vec3(.30, .46, .42) : k < 4. ? vec3(.34, .42, .56) : k < 5. ? vec3(.60, .54, .42) : k < 6. ? vec3(.55, .28, .36) : k < 7. ? vec3(.50, .50, .46) : vec3(.62, .36, .16); }
void main() {
  vec3 V = normalize(cameraPosition - vP); float dist = distance(cameraPosition, vP), s = vS.x, y = vP.y - (${DOWN.toFixed(1)}); vec3 c;
  // the light of the lane below climbs up the walls
  vec3 lane = vec3(1., .44, .15) * (exp(-y * .34) * .85 + .030) + vec3(.012, .015, .034);
  if (vN.y > .5) { float n = noise(vP.xz * .7), rim = step(min(vHalf.x - abs(vL.x), vHalf.z - abs(vL.z)), .22); c = vec3(.30, .27, .25) * (.6 + .5 * n) * (vec3(.030, .026, .040) + .020 * rim + vec3(1., .5, .2) * .05 * step(.62, vS.y) * exp(-length(vL.xz - (vS.yz - .5) * vHalf.xz) * .8)); }
  else if (vS.w < 2.9) c = (s > .5 ? vec3(.02) : wallCol(vS.y)) * lane * .5;
  else {
    float fl = 3.05, n = max(1., floor(vS.w / 2.7)), w = vS.w / n; vec2 g = vec2(vU.x / w, vU.y / fl), id = floor(g), f = fract(g); vec3 r = rnd(ivec3(id, int(s * 4096.) + int(round(vN.x * 3. + vN.z * 7.)) * 31)); float top = step(vHalf.y - .9, vL.y);
    c = wallCol(vS.y) * (.72 + .4 * fbm(vP.xy * .6 + vP.z * .6)) * lane; float slab = (1. - smoothstep(.02, .04, abs(f.y - .02))) ; c *= 1. - .35 * slab;
    vec2 q = (f - vec2(.5, .56)) * vec2(w, fl), hw = vec2(mix(.48, .70, r.z), mix(.55, .72, r.y)); vec2 a = abs(q) - hw; float px = dist * .0012 + .004, in_ = (1. - smoothstep(-px, px, max(a.x, a.y))) * (1. - top) * step(1., id.y + step(.4, r.x)); float fr = (1. - smoothstep(-px, px, abs(max(a.x, a.y) + .03) - .03)) * (1. - top);
    float lit = step(.46, fract(r.x * 7.7 + s)); vec3 glass = vec3(.010, .012, .020);
    if (lit > .5) {
      // look into the room: a picture of a real room, seen through the wall
      vec3 T_ = vec3(vN.z, 0., -vN.x), rd = -V; float dz = max(-dot(rd, vN), .08); vec2 slope = vec2(dot(rd, T_), rd.y) / dz; vec2 room = vec2(3.3, 2.9), at_ = q + vec2(0., .10) + slope * 1.1 * step(dist, 90.); at_ = at_ * 3. / (3. + 1.1); vec2 u = clamp(at_ / room + .5, .02, .98); float k = floor(r.y * 12.); vec2 cell = vec2(mod(k, 4.), floor(k / 4.)); vec3 in3 = texture(tFlats, vec2((cell.x + u.x) / 4., 1. - (cell.y + 1. - u.y) / 3.)).rgb;
      vec3 warm = r.z < .75 ? vec3(1., .66, .34) : vec3(.72, .90, 1.); glass = mix(in3 * in3 * warm * 2.4, warm * .42, smoothstep(40., 130., dist)) * (.45 + .8 * r.x); float cur = step(.55, r.z) * smoothstep(.0, .06, abs(q.x) - hw.x * (.35 + .4 * r.y)); glass = mix(glass, warm * vec3(.9, .5, .42) * .30, cur);
      if (fract(r.x * 31.) > .93) glass = mix(glass, vec3(.25, .42, 1.) * (.5 + .4 * noise(vec2(T * 5., r.x * 90.))), .7);
    }
    c = mix(c, wallCol(vS.z) * lane * 1.25, fr * .8); c = mix(c, glass, in_); if (abs(q.x) < hw.x && q.y < -hw.y && q.y > -hw.y - .5) c += glass * .05;
  }
  o = vec4(haze(c, vP, cameraPosition) * uK, 0.);
}`;

const GROUND_V = /* glsl */ `in vec3 position; out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const GROUND_F = /* glsl */ `in vec3 vP; uniform float T, uK; ${HAZE}
void main() {
  vec2 p = vP.xz; float dist = distance(cameraPosition, vP); vec2 b = vec2(${BW.toFixed(1)}, ${BD.toFixed(1)}), g = (p + b * .5) / b, id = floor(g), f = (fract(g) - .5) * b; vec2 e = b * .5 - abs(f); float big = step(4.5, mod(id.y + 2., 5.) + fract(sin(id.y) * 3.)) ; float lane = max((1. - smoothstep(${(LANE / 2 - .4).toFixed(2)}, ${(LANE / 2 + .4).toFixed(2)}, e.x)), (1. - smoothstep(${(LANE / 2 - .4).toFixed(2)}, ${(LANE / 2 + .4).toFixed(2)}, e.y)));
  vec2 along = e.y < e.x ? vec2(p.x, e.y) : vec2(p.y, e.x); float l = (fract(along.x / 14.) - .5) * 14.; float pool = exp(-(l * l * .030 + along.y * along.y * .06)); vec3 c = vec3(.09, .075, .07) * (.7 + .5 * noise(p * .9)) * vec3(1., .45, .16) * (.06 + 1.1 * pool) * lane; c += vec3(1., .62, .30) * exp(-(l * l * 2.2 + along.y * along.y * 1.8)) * lane * 2.4;
  // far away only the lamps are left
  float far = smoothstep(260., 520., length(p)); if (far > 0.) { vec3 s = vec3(0.); for (int k = 0; k < 3; k++) { float z = k == 0 ? 21. : k == 1 ? 47. : 120.; vec2 q = p / z, i = floor(q), r = fract(q) - .5; vec3 h = rnd(ivec3(i, k * 7)); vec2 o_ = (h.xy - .5) * .7; float w = dist * .0011 / z + .012; float d = length((r - o_) * vec2(1., 1.)); s += mix(vec3(1., .46, .16), vec3(.9, .85, .8), step(.72, h.z)) * step(.35, h.y) * exp(-d * d / (w * w)) * (.9 + .5 * sin(T * 3. + h.x * 40.)) * min(1., .02 / w) * 5.; } c = mix(c, s * (.6 + 1.2 * noise(p * .0021)), far); }
  o = vec4(haze(c, vP, cameraPosition) * uK, 0.);
}`;

const SIGN_V = /* glsl */ `in vec3 position; in vec2 uv; in float power; out vec2 vU; out vec3 vP; out float vPow; void main() { vU = uv; vP = position; vPow = power; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const SIGN_F = /* glsl */ `in vec2 vU; in vec3 vP; in float vPow; uniform sampler2D tSigns; uniform float T, uK; ${HAZE} void main() { vec4 t = texture(tSigns, vU); float id = floor(vPow), pw = fract(vPow) * 10.; if (!gl_FrontFacing) { if (pw > 1.8) discard; o = vec4(haze(vec3(.016, .013, .016), vP, cameraPosition) * uK * t.a, t.a); return; } float bz = 1. - .35 * step(.985, noise(vec2(T * 11., id * 7.))); vec3 c = haze(t.rgb * pw * bz, vP, cameraPosition); o = vec4(c * uK * t.a, t.a); }`;

type SignId = keyof typeof SIGNS;
/* Signs one sees from the roof. For every sign: where it stands in the picture (right, up, both measured from the middle of the view), how tall it is there, how far away.
   They keep clear of the cloth, of the paper lanterns and of each other, so nothing is ever cut off. */
const SEAT = { x: -.9, y: 1.9, z: 5.0, a: 1.66 };
type Front = { /** left and right end of the house, how far away it is */ from: number; till: number; far: number; signs: [SignId, number, number, number][]; /** the first sign stands on the roof */ onTop?: boolean };
const FRONTS: Front[] = [
  { from: -.150, till: .150, far: 71, onTop: true, signs: [["ilove", 0, .315, .084]] },
  { from: .292, till: .412, far: 23, signs: [["dewuuv", .326, .072, .205]] },
  { from: .440, till: .800, far: 37, onTop: true, signs: [["music", .548, .150, .084], ["ledrow", .548, .080, .0150], ["optic", .548, .020, .050], ["bank", .728, .062, .030]] },
  { from: -.540, till: -.292, far: 25, signs: [["hotel", -.338, .072, .200], ["chainame", -.486, .095, .130]] },
  { from: -.800, till: -.552, far: 35, signs: [["sweets", -.670, .140, .050], ["ledrow2", -.670, .088, .0150], ["astro", -.670, .032, .068]] },
];
/* the others: which sign, where its middle is, how big, which way it looks (0 = towards +z) */
const PUT: [SignId, number, number, number, number, number][] = [["travels", 21.5, 4.4, -4, 1.9, -1.45], ["clinic", 22.5, 3.2, 12, 1.9, -1.9], ["studio", -20.5, 3.8, -2, 2.0, 1.50], ["garba", -21, 3.6, 13, 2.3, 1.95], ["bakery", -8, 3.0, 33.4, 2.0, .06], ["mobile", 9, 2.4, 33.4, 1.9, -.05], ["dewuuv", -17, 5.2, 34, 2.2, .1]];
type Seen = { id: SignId; x: number; y: number; z: number; w: number; h: number; a: number };
/** every front as a wall that looks at our roof, with its signs on it */
const fronts = () => FRONTS.map((f) => {
  const fx = -Math.cos(SEAT.a), fz = -Math.sin(SEAT.a), mid = (f.from + f.till) / 2, cx = (fx - fz * mid) * f.far, cz = (fz + fx * mid) * f.far, a = Math.atan2(-cx, -cz) * .72, nx = Math.sin(a), nz = Math.cos(a), hit = (r: number) => { const x = fx - fz * r, z = fz + fx * r, t = (cx * nx + cz * nz) / (x * nx + z * nz); return [SEAT.x + x * t, SEAT.z + z * t, t] as const; };
  const signs = f.signs.map(([id, r, u, h]): Seen => { const [x, z, t] = hit(r), s = SIGNS[id]; return { id, x, y: SEAT.y + u * t, z, h: h * t, w: (h * t * s.w) / s.h, a }; }), [x0, z0] = hit(f.from), [x1, z1] = hit(f.till), first = signs[0], top = f.onTop ? first.y - first.h * .62 : Math.max(...signs.map((q) => q.y + q.h / 2)) + .7;
  return { signs, a, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.hypot(x1 - x0, z1 - z0), top };
});

export class City {
  readonly group = new Group(); readonly u: Uniforms; readonly ready: Promise<void>;
  constructor(noise: Data3DTexture, time: { value: number }, k: { value: number }) {
    void noise; this.u = { T: time, uK: k, uHaze: { value: 1 }, tFlats: { value: null }, tSigns: { value: null } }; const r = dice(4242), walls = fronts(), signs_ = walls.flatMap((f) => f.signs), at: number[] = [], size: number[] = [], box = (x: number, y: number, z: number, w: number, h: number, d: number, a: number, s: number) => { at.push(x, y, z, a); size.push(w, h, d, s); };
    /** how high something may be so that every sign can still be seen from the roof */
    const free = (x: number, z: number, w: number, d: number, H: number) => { for (const q of signs_) for (let k = -2; k <= 2; k++) { const tx = q.x + Math.cos(q.a) * q.w * .27 * k, tz = q.z - Math.sin(q.a) * q.w * .27 * k; for (let t = .1; t < 1.02; t += .02) if (Math.abs(SEAT.x + (tx - SEAT.x) * t - x) < w / 2 + .4 && Math.abs(SEAT.z + (tz - SEAT.z) * t - z) < d / 2 + .4) H = Math.min(H, SEAT.y + (q.y - q.h * .62 - SEAT.y) * t - DOWN - .2); } return H; };
    for (let j = -11; j <= 11; j++) for (let i = -7; i <= 7; i++) for (const row of [-1, 1]) {
      const cx = i * BW, cz = j * BD; let x = cx - BW / 2 + LANE / 2 + .3; const end = cx + BW / 2 - LANE / 2 - .3;
      while (x < end - 4) {
        const w = Math.min(end - x, 6 + r() * 4.2), d = (BD - LANE) / 2 - .4 - r() * .9, mx = x + w / 2, mz = cz + row * ((BD - LANE) / 4 + .1) , R = Math.hypot(mx, mz + 6); x += w + .25 + (r() < .2 ? 1.6 : 0);
        if (R > 372) continue; if (Math.abs(mx) < w / 2 + 6.6 && mz + d / 2 > -7.4 && mz - d / 2 < 7) continue;       // that is where we live
        const low = R < 34 ? 5.6 + r() * 3.1 : R < 62 ? 6.2 + r() * 6 : 7 + r() * r() * 26, H = Math.max(6, Math.round(low / 3.05) * 3.05 + .95) * (R < 34 ? .96 : 1), s = r(), F = free(mx, mz, w, d, H + 2.4) , G = F < H + 2.4 ? Math.max(3.4, Math.floor((F - .95) / 3.05) * 3.05 + .95) : H, open_ = G < H; box(mx, DOWN, mz, w, Math.min(G, H), d, 0, s); if (open_) continue;
        if (r() < .75) box(mx + (r() - .5) * (w - 3), DOWN + H, mz + (r() - .5) * (d - 3.4), 2.4, 2.3, 2.8, 0, r() * .49); if (r() < .7) box(mx + (r() - .5) * (w - 1.6), DOWN + H, mz + (r() - .5) * (d - 1.6), 1.15, 1.5, 1.15, r() * 1.5, .5 + r() * .49);
      }
    }
    // our own house below the roof, and the houses that carry the signs
    box(0, DOWN, -.2, 11.7, -DOWN - .04, 13.3, 0, .565);
    walls.forEach((f, i) => { const d = 6 + (i % 3); box(f.x - Math.sin(f.a) * (d / 2 + .16), DOWN, f.z - Math.cos(f.a) * (d / 2 + .16), f.w, f.top - DOWN, d, f.a, [.07, .19, .44, .31, .02][i]); });
    // low houses around ours, below the way down
    for (const [x, z, w, d, h, c] of [[-3.4, 11.4, 6.4, 6.6, 6.2, .31], [3.7, 11.2, 7, 6.2, 5.4, .71], [-9.6, 1.2, 5.6, 8.6, 6.9, .18], [9.4, .6, 5.2, 9, 6.2, .87], [-9.3, 11, 4.6, 7, 6.4, .44], [10.4, 11.3, 5, 6.4, 6.9, .12]]) box(x, DOWN, z, w, h, d, 0, c);
    const g = new InstancedBufferGeometry(), P: number[] = [], N: number[] = [], ix: number[] = [], face = (n: number[], q: number[][]) => { const k = P.length / 3; q.forEach((v) => (P.push(...v), N.push(...n))); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    face([0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]); face([0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]); face([1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]); face([-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]); face([0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]);
    g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); g.setIndex(ix); g.setAttribute("at", new InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("size", new InstancedBufferAttribute(new Float32Array(size), 4)); g.instanceCount = at.length / 4;
    const houses = new Mesh(g, solid(BOX_V, BOX_F, this.u)); houses.frustumCulled = false; houses.renderOrder = -4; this.group.add(houses);
    const q = new BufferGeometry(), S = 9000; q.setAttribute("position", new BufferAttribute(new Float32Array([-S, DOWN, S, S, DOWN, S, S, DOWN, -S, -S, DOWN, -S]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const ground = new Mesh(q, solid(GROUND_V, GROUND_F, this.u)); ground.frustumCulled = false; ground.renderOrder = -3; this.group.add(ground);
    const sp: number[] = [], su: number[] = [], pw: number[] = [], si: number[] = [], POWER: Record<string, number> = { box: .085, paint: .055, neon: .22, led: .16 };
    const all: [SignId, number, number, number, number, number][] = [...signs_.map((q): [SignId, number, number, number, number, number] => [q.id, q.x, q.y, q.z, q.h / SIGNS[q.id].h, q.a]), ...PUT]; all.forEach(([id, x, y, z, k_, a], n) => { const s = SIGNS[id] as { w: number; h: number; kind: string; at: number[] }, w = (s.w * k_) / 2, h = (s.h * k_) / 2, c = Math.cos(a), sn = Math.sin(a), b = n * 4, [ax, ay, aw, ah] = s.at.map((v) => v / 2048); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { sp.push(x + i * w * c, y + j * h, z - i * w * sn); su.push(ax + (i + 1) / 2 * aw, 1 - ay - ah + ((j + 1) / 2) * ah); pw.push(n + POWER[s.kind]); } si.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const sg = new BufferGeometry(); sg.setAttribute("position", new BufferAttribute(new Float32Array(sp), 3)); sg.setAttribute("uv", new BufferAttribute(new Float32Array(su), 2)); sg.setAttribute("power", new BufferAttribute(new Float32Array(pw), 1)); sg.setIndex(si); const signs = new Mesh(sg, solid(SIGN_V, SIGN_F, this.u, { blend: "over", depthWrite: false, side: 2 })); signs.frustumCulled = false; signs.renderOrder = -2; this.group.add(signs);
    this.ready = Promise.all([tex("/roof/flats.webp", { color: false }), tex("/roof/signs.webp", { sharp: 4 })]).then(([f, s]: Texture[]) => { f.flipY = false; this.u.tFlats.value = f; this.u.tSigns.value = s; });
  }
}
void Color; void Vector2; void Vector3;
