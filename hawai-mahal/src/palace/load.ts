import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from "three";
import { inflateSync } from "fflate";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import { file } from "../engine/assets";

/* The palace as studio/pack.py has written it: every wall, dome, balcony and flower in two lists of corners. */
export type Piece = { mid: Vector3; size: number; low: number; high: number; mat: string; part: number; n: number; soft: boolean };
export type Shapes = { hard: BufferGeometry; soft: BufferGeometry; pieces: Piece[]; at: Record<string, [number, number, number]>; parts: string[]; mats: string[]; paint: Record<string, string>; top: Record<"sky" | "day" | "set" | "rise" | "lamp", number>; info: { G0: number; F0: number; P0: number; T0: number; TOP: number; front: number; ff: number; ring: number } };
type Part = { count: number; tris: number; pieces: number; first: number; lo: number[]; span: number[]; stride: number; V: [number, number, number]; I: [number, number, number]; Q: [number, number, number] };

export async function shapes(path: string): Promise<Shapes> {
  await MeshoptDecoder.ready; const buf = new Uint8Array(await (await file(path)).arrayBuffer()), n = new DataView(buf.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))) as Omit<Shapes, "hard" | "soft" | "pieces"> & { hard: Part; soft: Part }, at = 4 + n, take = ([o, l, r]: [number, number, number]) => inflateSync(buf.subarray(at + o, at + o + l), { out: new Uint8Array(r) });
  const pieces: Piece[] = [];
  const make = (h: Part, soft: boolean) => {
    const v = new Uint8Array(h.count * h.stride), ib = new Uint8Array(h.tris * 12); MeshoptDecoder.decodeVertexBuffer(v, h.count, h.stride, take(h.V)); MeshoptDecoder.decodeIndexBuffer(ib, h.tris * 3, 4, take(h.I)); const part = take(h.Q), d = new DataView(v.buffer), N = h.count, I = new Uint32Array(ib.buffer);
    const pale = head.mats.indexOf("stone"), dark = ["rock", "rock3"].map((m) => head.mats.indexOf(m)), P = new Uint16Array(N * 4), Q = new Int8Array(N * 4), L = soft ? new Uint8Array(N * 4) : new Uint16Array(N * 2), K = soft ? new Uint8Array(N * 4) : null, lo = Array.from({ length: h.pieces }, () => [9e9, 9e9, 9e9]), hi = lo.map(() => [-9e9, -9e9, -9e9]), mat = new Uint8Array(h.pieces), many = new Uint32Array(h.pieces);
    for (let i = 0; i < N; i++) {
      const o = i * h.stride, g = d.getUint16(o + 6, true); for (let k = 0; k < 3; k++) { const q = d.getUint16(o + k * 2, true), x = h.lo[k] + (q / 65535) * h.span[k]; P[i * 4 + k] = q; Q[i * 4 + k] = d.getInt8(o + 8 + k); if (x < lo[g][k]) lo[g][k] = x; if (x > hi[g][k]) hi[g][k] = x; }
      // stones in the earth are earth, not building stone
      const m = !soft && v[o + 11] === pale && h.lo[1] + (d.getUint16(o + 2, true) / 65535) * h.span[1] < -.08 ? dark[g % 2] : v[o + 11]; P[i * 4 + 3] = g + h.first; Q[i * 4 + 3] = m; mat[g] = m; many[g]++;
      if (soft) { for (let k = 0; k < 4; k++) L[i * 4 + k] = v[o + 12 + k]; K![i * 4] = v[o + 16]; } else { L[i * 2] = d.getUint16(o + 12, true); L[i * 2 + 1] = d.getUint16(o + 14, true); }
    }
    for (let g = 0; g < h.pieces; g++) pieces.push({ mid: new Vector3((lo[g][0] + hi[g][0]) / 2, (lo[g][1] + hi[g][1]) / 2, (lo[g][2] + hi[g][2]) / 2), size: Math.hypot(hi[g][0] - lo[g][0], hi[g][1] - lo[g][1], hi[g][2] - lo[g][2]), low: lo[g][1], high: hi[g][1], mat: head.mats[mat[g]], part: part[g], n: many[g], soft });
    const geo = new BufferGeometry(); geo.setAttribute("aP", new BufferAttribute(P, 4, false)); geo.setAttribute("aN", new BufferAttribute(Q, 4, false)); geo.setAttribute("aL", new BufferAttribute(L, soft ? 4 : 2, true)); if (K) geo.setAttribute("aK", new BufferAttribute(K, 4, true)); geo.setIndex(new BufferAttribute(N < 65536 ? new Uint16Array(I) : I, 1)); geo.boundingSphere = new Sphere(new Vector3(), 20); geo.userData = { lo: h.lo, span: h.span }; return geo;
  };
  const hard = make(head.hard, false), soft = make(head.soft, true); return { ...head, hard, soft, pieces };
}
