import * as THREE from "three";

/**
 * Human figures. A pose is a short list of numbers (where the hips, hands and feet are);
 * `solve` turns it into bone matrices, and the graphics card bends one shared mesh for every player.
 * In body space x points to the figure's left, y up and z forward.
 */

const BONES = 22;
/** Texels per figure: three per bone, then shirt, shorts, skin and trim. */
export const ROW = BONES * 3 + 4;
const enum B { Pelvis, S1, S2, S3, Neck, Head, ClavL, UpL, LoL, HandL, ClavR, UpR, LoR, HandR, ThL, CaL, FtL, BaL, ThR, CaR, FtR, BaR }

/** Slots of a pose. Hands are measured from the shoulder in the chest's frame and feet from the ground under the body, both with x pointing outwards. */
export const P = {
  px: 0, py: 1, pz: 2, pp: 3, pw: 4, pr: 5, sb: 6, st: 7, ss: 8, hp: 9, hy: 10,
  lx: 11, ly: 12, lz: 13, le: 14, rx: 15, ry: 16, rz: 17, re: 18,
  ax: 19, ay: 20, az: 21, ap: 22, ak: 23, bx: 24, by: 25, bz: 26, bp: 27, bk: 28,
  tx: 29, ty: 30, tz: 31, up: 32, two: 33,
} as const;
export const POSE = 34;
/** Slots held in radians; clips are written in degrees. */
export const ANGLES = new Set<number>([P.pp, P.pw, P.pr, P.sb, P.st, P.ss, P.hp, P.hy, P.ap, P.bp]);

type V3 = [number, number, number];
export type Body = { geometry: THREE.BufferGeometry; bind: Float64Array; q: Float64Array; off: Float64Array; hip: number; /** How much of the upper arm the sleeve covers. */ sleeve: number; /** The trunk seen from above: half its width, how far forward its middle lies, half its depth. */ trunk: V3 };

const cache = new Map<string, Promise<Body>>();
export function loadBody(sex: "m" | "f", detail: "mid" | "low"): Promise<Body> {
  const url = `/models/athlete-${sex}-${detail}.bin`;
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => parseBody(b, sex));
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}
export function parseBody(buf: ArrayBuffer, sex: "m" | "f"): Body {
  const n = new DataView(buf).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let at = 4 + n;
  const take = <T,>(make: (b: ArrayBuffer, o: number, l: number) => T, len: number, bytes: number) => { const a = make(buf, at, len); at += Math.ceil((len * bytes) / 4) * 4; return a; };
  const pos = take((b, o, l) => new Int16Array(b, o, l), h.v * 3, 2), nor = take((b, o, l) => new Int8Array(b, o, l), h.v * 3, 1);
  const info = take((b, o, l) => new Uint8Array(b, o, l), h.v * 2, 1), joint = take((b, o, l) => new Uint8Array(b, o, l), h.v * 4, 1);
  const weight = take((b, o, l) => new Uint8Array(b, o, l), h.v * 4, 1), tri = take((b, o, l) => new Uint16Array(b, o, l), h.t * 3, 2);
  const g = new THREE.BufferGeometry(), f = Float32Array.from(pos, (x) => (x / 32767) * h.scale);
  g.setAttribute("position", new THREE.BufferAttribute(f, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(nor, (x) => x / 127), 3));
  // The region, the shade it lies in, and how far shorts draw in when they are the top of long trousers.
  g.setAttribute("aInfo", new THREE.BufferAttribute(Float32Array.from({ length: h.v * 3 }, (_, i) => { const a = info[((i / 3) | 0) * 2]; return i % 3 === 0 ? a & 7 : i % 3 === 1 ? info[((i / 3) | 0) * 2 + 1] / 255 : (a >> 3) * 0.0025; }), 3));
  g.setAttribute("aJoint", new THREE.BufferAttribute(Float32Array.from(joint), 4));
  g.setAttribute("aWeight", new THREE.BufferAttribute(weight, 4, true));
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  const flat = (a: number[][]) => Float64Array.from(a.flat());
  return { geometry: g, bind: flat(h.bind), q: flat(h.q), off: flat(h.off), hip: h.off[0][1], sleeve: sex === "m" ? 0.7 : 0.6, trunk: sex === "m" ? [0.186, 0.059, 0.127] : [0.16, 0.041, 0.118] };
}

/* ---- small matrix kit, free of allocation ---- */
type M = Float64Array;
const m3 = () => new Float64Array(9);
const set = (m: M, a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => { m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f; m[6] = g; m[7] = h; m[8] = i; return m; };
const t9 = m3();
const mul = (o: M, a: M, b: M) => {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t9[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  o.set(t9);
  return o;
};
const e1 = m3();
/** Turn by yaw (left), then pitch (forward), then roll (right). */
const euler = (o: M, yaw: number, pitch: number, roll: number) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
  return set(o, cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx);
};
const ap = (o: V3, m: M, x: number, y: number, z: number, px = 0, py = 0, pz = 0) => {
  o[0] = m[0] * x + m[1] * y + m[2] * z + px; o[1] = m[3] * x + m[4] * y + m[5] * z + py; o[2] = m[6] * x + m[7] * y + m[8] * z + pz;
  return o;
};
const cross = (o: V3, a: V3, b: V3) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const unit = (o: V3) => { const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Rotation whose columns are x, y = -dir, z = x × y: a limb hanging along dir. */
const limb = (o: M, x: V3, dir: V3) => {
  const y0 = -dir[0], y1 = -dir[1], y2 = -dir[2];
  return set(o, x[0], y0, x[1] * y2 - x[2] * y1, x[1], y1, x[2] * y0 - x[0] * y2, x[2], y2, x[0] * y1 - x[1] * y0);
};

const R = Array.from({ length: BONES }, m3), W: V3[] = Array.from({ length: BONES }, () => [0, 0, 0]);
const root = m3(), look = m3(), tmp = m3();
const d: V3 = [0, 0, 0], pole: V3 = [0, 0, 0], hx: V3 = [0, 0, 0], bend: V3 = [0, 0, 0], u1: V3 = [0, 0, 0], u2: V3 = [0, 0, 0], tgt: V3 = [0, 0, 0], tool: V3 = [0, 0, 0], ball: V3 = [0, 0, 0];

/** A point in world metres the hands must meet: how firmly each one does, and how far beyond the right hand it lies (the length of a racket). */
export type Reach = { x: number; y: number; z: number; r: number; l: number; len: number };
export type Place = { x: number; z: number; yaw: number; k: number };

/** Two bones from `a` towards a target. Leaves the upper direction in u1, the lower in u2 and the hinge in hx. */
function twoBone(a: V3, L1: number, L2: number, sign: number) {
  d[0] = tgt[0] - a[0]; d[1] = tgt[1] - a[1]; d[2] = tgt[2] - a[2];
  const D = clamp(Math.hypot(d[0], d[1], d[2]), Math.abs(L1 - L2) + 0.03, (L1 + L2) * 0.9985);
  unit(d);
  const c = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), s = Math.sqrt(1 - c * c);
  const k = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2];
  bend[0] = pole[0] - d[0] * k; bend[1] = pole[1] - d[1] * k; bend[2] = pole[2] - d[2] * k;
  unit(bend);
  for (let i = 0; i < 3; i++) u1[i] = d[i] * c + bend[i] * s;
  for (let i = 0; i < 3; i++) u2[i] = (d[i] * D - u1[i] * L1) / L2;
  unit(u2);
  // Knees and elbows hinge opposite ways.
  if (sign > 0) cross(hx, bend, d); else cross(hx, d, bend);
  unit(hx);
}

const ramp = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const low: V3 = [0, 0, 0], skull: V3 = [0, 0, 0], q3: V3 = [0, 0, 0], out3: V3 = [0, 0, 0], dE: V3 = [0, 0, 0], dH: V3 = [0, 0, 0];
/** How a point of an arm, `r` thick, has to move to lie outside the trunk and the head: written to `out3`, in the chest's frame. */
function clear(c: M, at: V3, [w, mid, deep]: V3, px: number, py: number, pz: number, r: number) {
  const a = px - at[0], b = py - at[1], e = pz - at[2];
  const x = c[0] * a + c[3] * b + c[6] * e, y = c[1] * a + c[4] * b + c[7] * e, z = c[2] * a + c[5] * b + c[8] * e;
  out3[0] = out3[1] = out3[2] = 0;
  const fade = ramp((y + 0.34) / 0.08) * (1 - ramp((y - 0.19) / 0.08));
  if (fade > 0) {
    // Below the ribs the trunk follows the hips.
    const f = y < 0 ? y / low[1] : 0, A = w + r, D = deep + r, X = x - low[0] * f, Z = z - mid - low[2] * f, g = Math.hypot(X / A, Z / D);
    if (g < 1) {
      const nx = X / (A * A), nz = Z / (D * D) + 1e-4, n = Math.hypot(nx, nz), far = ((1 - g) * Math.max(g, 1e-3)) / n;
      out3[0] = (nx / n) * Math.min(far, D) * fade; out3[2] = (nz / n) * Math.min(far, D) * fade;
    }
  }
  const hx0 = x - skull[0], hy0 = y - skull[1], hz0 = z - skull[2], h = Math.hypot(hx0, hy0, hz0), R0 = 0.108 + r;
  if (h < R0) { const k = (R0 - h) / Math.max(h, 1e-3); out3[0] += hx0 * k; out3[1] += hy0 * k; out3[2] += hz0 * k; }
  return out3[0] !== 0 || out3[1] !== 0 || out3[2] !== 0;
}
/** Points checked along an arm: 0 to 1 is the upper arm, 1 to 2 the forearm, and a little beyond for the hand. */
const spots: [number, number][] = [[0.7, 0.03], [1, 0.035], [1.2, 0.036], [1.4, 0.036], [1.6, 0.036], [1.8, 0.036], [2, 0.036], [2.25, 0.036]];

/** Writes one figure's bones into `out` at `o`. `tools` receives the right hand's grip: position, then the tool's direction. */
export function solve(body: Body, p: Float32Array, at: Place, out: Float32Array, o: number, reach?: Reach | null, grip?: Float32Array, go = 0) {
  const { off, q, bind } = body, k = at.k;
  euler(root, at.yaw, 0, 0);
  const child = (b: number, par: number) => ap(W[b], R[par], off[b * 3], off[b * 3 + 1], off[b * 3 + 2], W[par][0], W[par][1], W[par][2]);
  const len = (b: number) => Math.hypot(off[b * 3], off[b * 3 + 1], off[b * 3 + 2]);
  const thigh = len(B.CaL), calf = len(B.FtL);

  // Feet first: the hips never rise higher than planted legs can reach.
  let hip = body.hip + p[P.py];
  euler(tmp, p[P.pw], p[P.pp], p[P.pr]);
  const toe = [-off[B.BaL * 3 + 1], off[B.BaL * 3 + 2]];
  for (const [s, i, T] of [[1, P.ax, B.ThL], [-1, P.bx, B.ThR]] as const) {
    if (p[i + 1] > 0.05) continue;
    const pitch = p[i + 3], ay = p[i + 1] + Math.cos(pitch) * toe[0] + Math.sin(pitch) * toe[1], az = p[i + 2] + toe[1] - Math.cos(pitch) * toe[1] + Math.sin(pitch) * toe[0];
    ap(u1, tmp, off[T * 3], off[T * 3 + 1], off[T * 3 + 2]);
    const h2 = (s * p[i] - p[P.px] - u1[0]) ** 2 + (az - p[P.pz] - u1[2]) ** 2, L = (thigh + calf) * 0.995;
    if (h2 < L * L) hip = Math.min(hip, ay + Math.sqrt(L * L - h2) - u1[1]);
  }
  const lift = p[P.up];
  ap(W[B.Pelvis], root, p[P.px], hip + lift, p[P.pz]);
  mul(R[B.Pelvis], root, tmp);
  for (const [b, f] of [[B.S1, 0.3], [B.S2, 0.3], [B.S3, 0.4]] as const) {
    child(b, b - 1);
    mul(R[b], R[b - 1], euler(e1, p[P.st] * f, p[P.sb] * f, p[P.ss] * f));
  }
  // The head aims where it looks; the neck shares the turn.
  mul(look, root, euler(e1, p[P.hy], p[P.hp], 0));
  const c = R[B.S3];
  for (let r = 0; r < 3; r++) for (let j = 0; j < 3; j++) tmp[r * 3 + j] = c[r] * look[j] + c[3 + r] * look[3 + j] + c[6 + r] * look[6 + j];
  const an = Math.acos(clamp((tmp[0] + tmp[4] + tmp[8] - 1) / 2, -1, 1));
  hx[0] = tmp[7] - tmp[5]; hx[1] = tmp[2] - tmp[6]; hx[2] = tmp[3] - tmp[1];
  unit(hx);
  const turn = (m: M, a: number) => {
    const C = Math.cos(a), S = Math.sin(a), T = 1 - C, [x, y, z] = hx;
    return set(m, C + x * x * T, x * y * T - z * S, x * z * T + y * S, y * x * T + z * S, C + y * y * T, y * z * T - x * S, z * x * T - y * S, z * y * T + x * S, C + z * z * T);
  };
  const cap = Math.min(an, 1.35);
  child(B.Neck, B.S3); mul(R[B.Neck], c, turn(e1, cap * 0.45));
  child(B.Head, B.Neck); mul(R[B.Head], c, turn(e1, cap));

  // Where the hips and the head lie, seen from the chest: arms go round them.
  const lie = (v: V3, b: number, x: number, y: number, z: number) => {
    const m = R[b], X = W[b][0] + m[0] * x + m[1] * y + m[2] * z - W[B.S3][0], Y = W[b][1] + m[3] * x + m[4] * y + m[5] * z - W[B.S3][1], Z = W[b][2] + m[6] * x + m[7] * y + m[8] * z - W[B.S3][2];
    v[0] = c[0] * X + c[3] * Y + c[6] * Z; v[1] = c[1] * X + c[4] * Y + c[7] * Z; v[2] = c[2] * X + c[5] * Y + c[8] * Z;
  };
  lie(low, B.Pelvis, 0, 0, 0); low[2] -= bind[B.Pelvis * 3 + 2] - bind[B.S3 * 3 + 2];
  lie(skull, B.Head, 0, 0.09, 0.02);

  // The tool's direction, needed before the hand that swings it.
  ap(tool, root, -p[P.tx], p[P.ty], p[P.tz]);
  unit(tool);
  for (const [s, i, C, U, L, H] of [[-1, P.rx, B.ClavR, B.UpR, B.LoR, B.HandR], [1, P.lx, B.ClavL, B.UpL, B.LoL, B.HandL]] as const) {
    child(C, B.S3);
    // The shoulder follows the hand: forwards, up, and round when it reaches across the body.
    mul(R[C], c, euler(e1, -s * (clamp(p[i + 2] / 0.5, -0.5, 1) * 0.16 + clamp(-p[i] / 0.3, 0, 1) * 0.3), 0, s * clamp((p[i + 1] + 0.12) / 0.6, 0, 1) * 0.4));
    child(U, C);
    ap(tgt, c, s * p[i], p[i + 1], p[i + 2], W[U][0], W[U][1], W[U][2]);
    const firm = reach ? (s > 0 ? reach.l : reach.r) : 0;
    if (reach && firm > 0) {
      // Bring the hand to where the ball will be met, undoing the figure's place in the world.
      const l = (s > 0 ? 0.1 : reach.len) / k, gap = s * 0.1 * Math.min(reach.l, reach.r);
      ball[0] = (reach.x - at.x) / k - tool[0] * l; ball[1] = reach.y / k - tool[1] * l; ball[2] = (reach.z - at.z) / k - tool[2] * l;
      ap(d, root, gap, 0, 0);
      ball[0] += d[0]; ball[2] += d[2];
      for (let j = 0; j < 3; j++) tgt[j] += (ball[j] - tgt[j]) * firm;
    }
    // Two hands on one handle: the other holds it a little further up, and lets go gently.
    const both = ramp(Math.abs(p[P.two]) / 0.1), held = s > 0 ? both : 0;
    if (held > 0) for (let j = 0; j < 3; j++) tgt[j] += (W[B.HandR][j] - tool[j] * p[P.two] - tgt[j]) * held;
    const e = p[i + 3];
    ap(pole, c, s * (0.35 + 0.65 * e), -0.55 + 0.9 * e, -0.75 + 0.65 * e);
    const L1 = len(L), L2 = len(H), sh = W[U];
    twoBone(sh, L1, L2, -1);
    for (let n = 0; n < 5; n++) {
      dE.fill(0); dH.fill(0);
      let most = 0;
      const push = (u: number) => {
        const v = Math.hypot(out3[0], out3[1], out3[2]);
        if (v < 0.002) return;
        most = Math.max(most, v);
        // The elbow and the hand share the move by how close each is to the point; a hand on a handle stays put.
        const b = clamp(u - 1, 0, 1.2), a = u < 1 ? u : Math.max(0, 1 - b), free = b * (1 - held), k = 1 / Math.max(a * a + b * free, 0.12);
        for (let j = 0; j < 3; j++) {
          const w = c[j * 3] * out3[0] + c[j * 3 + 1] * out3[1] + c[j * 3 + 2] * out3[2];
          if (Math.abs(w * a * k) > Math.abs(dE[j])) dE[j] = w * a * k;
          if (Math.abs(w * free * k) > Math.abs(dH[j])) dH[j] = w * free * k;
        }
      };
      const ex = sh[0] + u1[0] * L1, ey = sh[1] + u1[1] * L1, ez = sh[2] + u1[2] * L1;
      for (const [u, r] of spots) {
        const a = Math.min(u, 1) * L1, b = Math.max(0, u - 1) * L2;
        if (clear(c, W[B.S3], body.trunk, sh[0] + u1[0] * a + u2[0] * b, sh[1] + u1[1] * a + u2[1] * b, sh[2] + u1[2] * a + u2[2] * b, r)) push(u);
      }
      // The first hand also leaves room for the second, further up the handle.
      if (s < 0 && both > 0.5 && clear(c, W[B.S3], body.trunk, tgt[0] - tool[0] * p[P.two], tgt[1] - tool[1] * p[P.two], tgt[2] - tool[2] * p[P.two], 0.045)) push(2);
      if (most === 0) break;
      for (let j = 0; j < 3; j++) { q3[j] = sh[j] + u1[j] * L1 + u2[j] * L2 + dH[j]; tgt[j] = q3[j]; }
      pole[0] = ex + dE[0] - sh[0]; pole[1] = ey + dE[1] - sh[1]; pole[2] = ez + dE[2] - sh[2];
      twoBone(sh, L1, L2, -1);
    }
    limb(R[U], hx, u1); child(L, U);
    limb(R[L], hx, u2); child(H, L);
    R[H].set(R[L]);
    if (s < 0 && grip) {
      // The wrist gives a little towards the tool.
      ap(d, R[L], 0, -0.55, 0.83);
      cross(hx, d, tool);
      const a = Math.min(0.9, Math.acos(clamp(d[0] * tool[0] + d[1] * tool[1] + d[2] * tool[2], -1, 1)));
      unit(hx);
      mul(R[H], turn(e1, a), R[L]);
    }
  }
  if (grip) {
    ap(d, R[B.HandR], 0, -0.085, 0.02, W[B.HandR][0], W[B.HandR][1], W[B.HandR][2]);
    grip[go] = at.x + d[0] * k; grip[go + 1] = d[1] * k; grip[go + 2] = at.z + d[2] * k;
    grip[go + 3] = tool[0]; grip[go + 4] = tool[1]; grip[go + 5] = tool[2];
  }

  for (const [s, i, T, K, F, A] of [[1, P.ax, B.ThL, B.CaL, B.FtL, B.BaL], [-1, P.bx, B.ThR, B.CaR, B.FtR, B.BaR]] as const) {
    child(T, B.Pelvis);
    const pitch = p[i + 3], knee = p[i + 4];
    mul(R[F], root, euler(e1, s * (0.14 + knee * 0.5), pitch, 0));
    // The pose gives the ball of the foot; the ankle follows from the foot's pitch.
    ap(tgt, root, s * p[i], p[i + 1] + lift, p[i + 2] + toe[1]);
    ap(d, R[F], 0, toe[0], -toe[1]);
    for (let j = 0; j < 3; j++) tgt[j] += d[j];
    ap(pole, R[B.Pelvis], s * (0.12 + knee * 1.2), 0, 1 - knee * 0.55);
    twoBone(W[T], thigh, calf, 1);
    limb(R[T], hx, u1); child(K, T);
    limb(R[K], hx, u2); child(F, K); child(A, F);
    // Toes stay flat while the heel lifts.
    mul(R[A], R[F], euler(e1, 0, -Math.max(0, pitch) * 0.85 * clamp(1 - p[i + 1] / 0.06, 0, 1), 0));
  }

  for (let b = 0; b < BONES; b++) {
    const r = R[b], w = W[b], b9 = b * 9, b3 = b * 3;
    for (let i = 0; i < 3; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2];
      const a0 = (x * q[b9] + y * q[b9 + 3] + z * q[b9 + 6]) * k, a1 = (x * q[b9 + 1] + y * q[b9 + 4] + z * q[b9 + 7]) * k, a2 = (x * q[b9 + 2] + y * q[b9 + 5] + z * q[b9 + 8]) * k;
      const j = o + (b * 3 + i) * 4;
      out[j] = a0; out[j + 1] = a1; out[j + 2] = a2;
      out[j + 3] = w[i] * k + (i === 0 ? at.x : i === 2 ? at.z : 0) - a0 * bind[b3] - a1 * bind[b3 + 1] - a2 * bind[b3 + 2];
    }
  }
}

/* ---- drawing ---- */
export type Look = { shirt: string; shorts: string; skin: string; trim: string; number: number; sock: number; stripe: number; /** 1 for white gloves, 2 for bright ones. */ gloves: number };

let digits: THREE.CanvasTexture | null = null;
/** 0 to 9, then the chest mark. */
function numberAtlas() {
  if (digits) return digits;
  const c = document.createElement("canvas");
  c.width = 768; c.height = 80;
  const g = c.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  g.fillStyle = "#000"; g.fillRect(0, 0, 768, 80);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 76px ${font}`;
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 56 + 28, 44, 52);
  g.font = `800 58px ${font}`;
  g.fillText("SII", 664, 44, 190);
  digits = new THREE.CanvasTexture(c);
  digits.anisotropy = 4;
  return digits;
}

const skinning = `
#define LAST ${BONES * 3 + 1}
uniform highp sampler2D uBones; attribute vec4 aJoint; attribute vec4 aWeight; attribute vec3 aInfo; uniform vec2 uLeg; const float uFlare=.34;
varying vec3 vRest; varying vec2 vInfo; varying vec4 vShirt; varying vec4 vShorts; varying vec4 vSkin; varying vec4 vTrim; varying vec2 vArm;
vec2 arm(float j){return vec2(abs(j-7.5)<.6||abs(j-11.5)<.6,abs(j-9.)<.5||abs(j-13.)<.5);}
mat4 bone(float j){int x=int(j+.5)*3;vec4 a=texelFetch(uBones,ivec2(x,gl_InstanceID),0),b=texelFetch(uBones,ivec2(x+1,gl_InstanceID),0),c=texelFetch(uBones,ivec2(x+2,gl_InstanceID),0);
return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
// Long trousers hang loose: the leg fills out and the shorts draw in until they meet it. The shirt worn with them is longer.
vec3 dressed(vec3 p){if(texelFetch(uBones,ivec2(LAST,gl_InstanceID),0).a>.9){if(abs(aInfo.x-1.)<.5){float low=smoothstep(.95,.8,p.y);p.y-=.055*low;p.xz+=normal.xz*.012*low;}else if(abs(aInfo.x-6.)<.5)p+=normal*mix(.03,.015,smoothstep(.12,.5,p.y))*smoothstep(.715,.655,p.y);else if(aInfo.z>0.){vec2 r=vec2(p.x-sign(p.x)*uLeg.x,p.z-uLeg.y);p.xz-=r/max(length(r),1e-4)*aInfo.z;}}return p;}
// Drawn in, the cloth no longer flares, so it stops catching the light from above.
vec3 facing(vec3 n){return aInfo.z>0.&&texelFetch(uBones,ivec2(LAST,gl_InstanceID),0).a>.9?normalize(n-vec3(0.,uFlare*smoothstep(0.,.03,aInfo.z),0.)):n;}
mat4 pose(){return bone(aJoint.x)*aWeight.x+bone(aJoint.y)*aWeight.y+bone(aJoint.z)*aWeight.z+bone(aJoint.w)*aWeight.w;}
`;
const paint = `
uniform sampler2D uDigits; uniform vec4 uArm; uniform vec3 uFit; uniform vec4 uHair; uniform vec2 uEar; varying vec3 vRest; varying vec2 vInfo; varying vec4 vShirt; varying vec4 vShorts; varying vec4 vSkin; varying vec4 vTrim; varying vec2 vArm;
// A seam: 0 on one side, 1 on the other, and one pixel wide however close or far the camera is.
float seam(float at,float x){float w=max(fwidth(x),1e-5);return smoothstep(at-w,at+w,x);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// The slopes are passed in, because inside a branch the graphics chip may not work them out.
float digit(vec2 u,float d,vec2 gx,vec2 gy){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;return textureGrad(uDigits,vec2((d+u.x)*56./768.,u.y),gx,gy).r;}
`;
const colour = `
int region=int(vInfo.x+.5);vec3 rest=vRest;vec2 rx=dFdx(vRest.xy),ry=dFdy(vRest.xy);
// Whole numbers arrive a hair off after blending across a triangle.
float number=floor(vShirt.a+.5),kind=floor(vSkin.a+.5);vec3 dye=vSkin.rgb;float gloss=.52;
float ax=abs(rest.x);
if(region==1){dye=vShirt.rgb;gloss=.78;
 float along=(ax-uArm.x)*uArm.z+(rest.y-uArm.y)*uArm.w;
 // Side and sleeve are one panel, set in along a clean line from the shoulder to the hem.
 float panel=seam(mix(.152,uArm.x-.012,smoothstep(uArm.y-.17,uArm.y+.03,rest.y)),ax),cuff=step(.5,vArm.x)*seam(uFit.z,along),collar=seam(-.016,(rest.y-uFit.x)*.9085+(rest.z-uFit.y)*.4179);
 if(vTrim.a>.5)dye=mix(dye,vTrim.rgb,panel);
 if(vTrim.a>1.5){float k=abs(fract(rest.x*13.+.25)-.5);dye=mix(dye,vTrim.rgb,(1.-seam(.25,k))*(1.-panel)*.92);}
 dye=mix(dye,vTrim.a>.5?vShirt.rgb:vTrim.rgb,cuff);dye=mix(dye,vTrim.rgb,collar);
 if(rest.z<0.){vec2 u=vec2(-rest.x/.115,(rest.y-1.17)/.23),q=vec2(-56./768./.115,1./.23),gx=rx*q,gy=ry*q;float tens=floor(number/10.);
  float ink=number>9.5?max(digit(vec2(u.x+1.,u.y),tens,gx,gy),digit(u,number-tens*10.,gx,gy)):digit(vec2(u.x+.5,u.y),number,gx,gy);dye=mix(dye,vTrim.rgb,ink);}
 else{vec2 u=vec2((rest.x+.075)/.15,(rest.y-uArm.y+.085)/.062);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 q=vec2(192./768./.15,1./.062);dye=mix(dye,vTrim.rgb,textureGrad(uDigits,vec2((568.+u.x*192.)/768.,u.y),rx*q,ry*q).r);}}
}else if(region==2){dye=vShorts.rgb;gloss=.8;dye=mix(dye,vTrim.rgb,seam(.176,ax)*step(.5,vTrim.a)*step(vShorts.a,.9));}
else if(region==3){dye=rest.y<.006?vec3(.86):vShorts.a>.9?vec3(.84):mix(vTrim.rgb,vec3(.92),.35);gloss=.42;if(rest.y>.02&&rest.y<.05&&vShorts.a<.9)dye=mix(dye,vShirt.rgb,.75);}
else if(region==4||region==7){dye=vec3(.014,.011,.010);gloss=region==4?.62:.9;}
else if(region==5){dye=vec3(.72);gloss=.15;}
else if(region==6&&vShorts.a>.9){dye=vShorts.rgb;gloss=.85;}
else if(region==6&&rest.y<vShorts.a){dye=mix(vShirt.rgb,vec3(.9),step(vShorts.a,.33));gloss=.85;if(vShorts.a>.33&&rest.y>vShorts.a-.035)dye=vTrim.rgb;}
// Short hair runs on below the cap of long hair, down to a soft line that goes around the ear.
if(region==0&&rest.y>uEar.y-.07){float z=rest.z-.05,line=((uHair.x*z+uHair.y)*z+uHair.z)*z+uHair.w;
 float inside=min(rest.y-line+.002,(length((rest.zy-uEar)/vec2(.0178,.0295))-1.)*.02)+(n3(rest*vec3(650.,240.,650.))-.5)*.004,cover=smoothstep(-.0018,.0024,inside);
 dye=mix(dye,vec3(.014,.011,.010),cover);gloss=mix(gloss,.8,cover);}
float glove=floor(kind*.5+.01);if(region==0&&glove>.5&&vArm.y>.5){dye=glove>1.5?vec3(.58,.86,.045):vec3(.86,.87,.84);gloss=.72;}
if(region==0&&mod(kind,2.)>.5&&rest.y>1.5&&rest.y<1.605&&rest.z>.035)dye*=mix(1.,.62,smoothstep(1.52,1.55,rest.y)*smoothstep(1.605,1.585,rest.y));
// Trousers hide the shade that shorts would throw on the leg.
diffuseColor.rgb=dye*mix(.35,1.,vShorts.a>.9&&(region==6||region==2)?.96:vInfo.y);
`;

/** Many figures drawn in one go. Fill `data` through `solve`, then call `flush`. */
export class Squad {
  readonly data: Float32Array;
  readonly mesh: THREE.Mesh;
  private tex: THREE.DataTexture;
  constructor(readonly body: Body, readonly count: number, folds: boolean) {
    this.data = new Float32Array(ROW * count * 4);
    this.tex = new THREE.DataTexture(this.data, ROW, count, THREE.RGBAFormat, THREE.FloatType);
    const g = new THREE.InstancedBufferGeometry();
    for (const [k, a] of Object.entries(body.geometry.attributes)) g.setAttribute(k, new THREE.BufferAttribute((a as THREE.BufferAttribute).array, a.itemSize, a.normalized));
    g.setIndex(new THREE.BufferAttribute(body.geometry.index!.array, 1));
    g.instanceCount = count;
    // Where this body's shoulder, neckline and cuff lie, for the seams of the shirt.
    const { bind: b, sleeve } = body, dx = b[24] - b[21], dy = b[25] - b[22], len = Math.hypot(dx, dy, b[26] - b[23]);
    const uniforms = {
      uBones: { value: this.tex }, uDigits: { value: numberAtlas() },
      uArm: { value: new THREE.Vector4(b[21], b[22], dx / len, dy / len) }, uFit: { value: new THREE.Vector3(b[13] + (sleeve > 0.65 ? 0.004 : -0.004), b[14], sleeve * len - 0.019) },
      // The hairline as a curve from the nape to the forehead, and the middle of the ear.
      uHair: { value: sleeve > 0.65 ? new THREE.Vector4(22.65, -2.097, 0.4757, 1.5442) : new THREE.Vector4(6.53, -0.832, 0.6543, 1.5125) }, uEar: { value: sleeve > 0.65 ? new THREE.Vector2(0.0438, 1.5195) : new THREE.Vector2(0.0405, 1.4845) },
      uLeg: { value: sleeve > 0.65 ? new THREE.Vector2(0.112, 0.03) : new THREE.Vector2(0.108, 0.042) },
    };
    const bendVertex = (s: string) => s.replace("#include <common>", `#include <common>${skinning}`);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.6 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      const last = BONES * 3;
      sh.vertexShader = bendVertex(sh.vertexShader)
        .replace("#include <beginnormal_vertex>", "mat4 sk=pose();vec3 objectNormal=normalize(mat3(sk)*facing(normal));")
        .replace("#include <begin_vertex>", `vec3 worn=dressed(position);vec3 transformed=(sk*vec4(worn,1.)).xyz;vRest=position;vInfo=aInfo.xy;vArm=arm(aJoint.x)*aWeight.x+arm(aJoint.y)*aWeight.y+arm(aJoint.z)*aWeight.z+arm(aJoint.w)*aWeight.w;vShirt=texelFetch(uBones,ivec2(${last},gl_InstanceID),0);vShorts=texelFetch(uBones,ivec2(${last + 1},gl_InstanceID),0);vSkin=texelFetch(uBones,ivec2(${last + 2},gl_InstanceID),0);vTrim=texelFetch(uBones,ivec2(${last + 3},gl_InstanceID),0);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>${paint}`)
        .replace("#include <color_fragment>", colour)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=gloss;");
      if (folds) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if(region==1||region==2){vec3 q=vRest*vec3(15.,6.5,15.);float f=n3(q+n3(q*.6)*1.7)*.0085+n3(vRest*vec3(34.,15.,34.))*.0018;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
        vec3 g=sign(dt)*(dFdx(f)*r1+dFdy(f)*r2);normal=normalize(abs(dt)*normal-g);}`);
    };
    mat.customProgramCacheKey = () => `athlete${folds}`;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = bendVertex(sh.vertexShader).replace("#include <begin_vertex>", "mat4 sk=pose();vec3 transformed=(sk*vec4(dressed(position),1.)).xyz;");
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  dress(i: number, l: Look) {
    const o = (i * ROW + BONES * 3) * 4, c = new THREE.Color();
    const put = (n: number, col: string, a: number) => { c.set(col); this.data.set([c.r, c.g, c.b, a], o + n * 4); };
    put(0, l.shirt, l.number); put(1, l.shorts, l.sock); put(2, l.skin, (l.number % 3 === 0 ? 1 : 0) + l.gloves * 2); put(3, l.trim, l.stripe);
  }
  flush() { this.tex.needsUpdate = true; }
  dispose() {
    this.tex.dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.customDepthMaterial?.dispose();
  }
}
