import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, RepeatWrapping, UnsignedByteType } from "three";

/* Golden frames, carved by hand (well, by formula): lotus petals between two rows of beads.
   The big shape is real geometry, the carving is a small picture of slopes made right here. */

const SMOOTH = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** height of the carving. u runs along the frame (one tile), v across it: 0 inside, 1 outside */
function carving(u: number, v: number) {
  let h = 0;
  const bead = (v0: number, r: number, n: number, k: number) => {
    const x = ((u * n) % 1) - 0.5, y = (v - v0) / r, d = Math.hypot(x * 2.05, y);
    if (d < 1) h = Math.max(h, k * Math.sqrt(1 - d * d));
  };
  bead(0.085, 0.045, 10, 0.5);
  bead(0.925, 0.05, 8, 0.6);
  const petal = (off: number, n: number, v0: number, v1: number, k: number) => {
    const x = Math.abs((((u * n + off) % 1) + 1) % 1 - 0.5) * 2, t = (v - v0) / (v1 - v0);
    if (t < 0 || t > 1) return;
    // a pointed petal: wide in the middle, a tip on the outside
    const w = 0.94 * Math.pow(1 - t, 0.52) * Math.pow(Math.min(1, t * 5 + 0.55), 0.6);
    if (x > w) return;
    const e = x / Math.max(w, 1e-3);
    const dome = Math.sqrt(Math.max(0, 1 - e * e)) * 0.62, rim = SMOOTH(0.70, 0.86, e) * (1 - SMOOTH(0.92, 1, e)) * 0.34, rib = Math.exp(-x * x * 160) * 0.22 * (1 - t);
    h = Math.max(h, k * (0.18 + dome + rim + rib) * SMOOTH(0, 0.06, t));
  };
  petal(0.5, 3, 0.24, 0.86, 0.72);
  petal(0, 3, 0.20, 0.72, 1.0);
  petal(0.25, 6, 0.17, 0.40, 0.8);
  return h;
}

let slopes: DataTexture | null = null;
export function carvingMap() {
  if (slopes) return slopes;
  const W = 384, H = 256, hgt = new Float32Array(W * H), px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) hgt[y * W + x] = carving((x + 0.5) / W, (y + 0.5) / H);
  const at = (x: number, y: number) => hgt[Math.min(H - 1, Math.max(0, y)) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 9, dy = (at(x, y + 1) - at(x, y - 1)) * 9;
    const l = 1 / Math.hypot(dx, dy, 1), k = (y * W + x) * 4;
    // hollows hold less light
    let near = 0;
    for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) near += Math.max(0, at(x + a, y + b) - at(x, y));
    px[k] = (-dx * l * 0.5 + 0.5) * 255; px[k + 1] = (-dy * l * 0.5 + 0.5) * 255; px[k + 2] = at(x, y) * 200; px[k + 3] = 255 * Math.max(0.12, 1 - near * 0.30);
  }
  slopes = new DataTexture(px, W, H, RGBAFormat, UnsignedByteType);
  slopes.colorSpace = NoColorSpace;
  slopes.wrapS = slopes.wrapT = RepeatWrapping;
  slopes.generateMipmaps = true;
  slopes.minFilter = LinearMipmapLinearFilter; slopes.magFilter = LinearFilter;
  slopes.anisotropy = 4;
  slopes.needsUpdate = true;
  return slopes;
}

/** outline of a frame, from the picture outwards: [distance, height, place in the carving (or -1 for plain gold)] */
const PROFILE: [number, number, number][] = [
  [0, 0.010, -1], [0.05, 0.030, -1], [0.11, 0.050, 0], [0.24, 0.058, 0.16], [0.42, 0.080, 0.34], [0.62, 0.104, 0.56], [0.80, 0.104, 0.78], [0.86, 0.098, 0.86], [0.97, 0.094, 1], [1, 0.080, -1], [1, -0.02, -1],
];

/** a frame of width f around a picture of w by h */
export function frame(w: number, h: number, f: number, depth = 1) {
  const P: number[] = [], N: number[] = [], T: number[] = [], U: number[] = [], C: number[] = [], F: number[] = [];
  const tile = f * 1.75;
  const n = PROFILE.length;
  for (let side = 0; side < 4; side++) {
    // direction along the side and outwards
    const [ax, ay, ox, oy] = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]][side];
    const half = side % 2 ? h / 2 : w / 2, off = side % 2 ? w / 2 : h / 2;
    const count = Math.max(1, Math.round((half * 2 + f) / tile));
    for (let i = 0; i < n - 1; i++) {
      const [d0, z0, c0] = PROFILE[i], [d1, z1, c1] = PROFILE[i + 1];
      const e0 = d0 * f, e1 = d1 * f, h0 = z0 * depth * f * 5.2, h1 = z1 * depth * f * 5.2;
      const l = Math.hypot(e1 - e0, h1 - h0) || 1, no = -(h1 - h0) / l, nz = (e1 - e0) / l;
      const flat = c0 < 0 || c1 < 0;
      const k = P.length / 3;
      for (const [s, e, z, c] of [[-1, e0, h0, c0], [1, e0, h0, c0], [1, e1, h1, c1], [-1, e1, h1, c1]]) {
        const a = s * (half + e), o = off + e;
        P.push(ax * a + ox * o, ay * a + oy * o, z);
        N.push(ox * no, oy * no, nz); T.push(ax, ay, 0);
        U.push((a / (half * 2 + f)) * count + 0.5 * (count % 2 ? 0 : 1), flat ? 0 : c); C.push(flat ? 0 : 1);
      }
      F.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3));
  g.setAttribute("along", new BufferAttribute(new Float32Array(T), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2));
  g.setAttribute("carved", new BufferAttribute(new Float32Array(C), 1));
  g.setIndex(F);
  return g;
}
