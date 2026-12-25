import { BufferAttribute, BufferGeometry, DataTexture, FloatType, NearestFilter, RGBAFormat, Sphere, Vector3 } from "three";
import type { M, V3 } from "../shape/kit";
import type { Part } from "../shape/parts";
import type { Model } from "../shape/pack";

/** where every part of a machine is right now. One small picture, four dots per part: three rows of its movement, then
    (light of its own, size, how much of the baked shadow counts, a number of its own) */
export class Rig {
  readonly parts: Part[]; readonly n: number; readonly data: Float32Array; readonly tex: DataTexture; readonly geo: BufferGeometry;
  constructor(b: Model) {
    this.parts = b.parts; this.n = b.parts.length; this.data = new Float32Array(this.n * 16); this.tex = new DataTexture(this.data, 4, this.n, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.generateMipmaps = false;
    this.geo = shape(b); this.parts.forEach((p, i) => { this.set(i, p.rest); this.more(i, 0, 1, 1, (i * .618034) % 1); });
  }
  set(i: number, m: M) { const d = this.data, o = i * 16; d[o] = m[0]; d[o + 1] = m[3]; d[o + 2] = m[6]; d[o + 3] = m[9]; d[o + 4] = m[1]; d[o + 5] = m[4]; d[o + 6] = m[7]; d[o + 7] = m[10]; d[o + 8] = m[2]; d[o + 9] = m[5]; d[o + 10] = m[8]; d[o + 11] = m[11]; }
  more(i: number, glow: number, size = 1, dark = 1, seed = this.data[i * 16 + 15]) { const d = this.data, o = i * 16 + 12; d[o] = glow; d[o + 1] = size; d[o + 2] = dark; d[o + 3] = seed; }
  /** a point of a part, where it is now */
  at(i: number, p: V3 = [0, 0, 0]): V3 { const d = this.data, o = i * 16; return [d[o] * p[0] + d[o + 1] * p[1] + d[o + 2] * p[2] + d[o + 3], d[o + 4] * p[0] + d[o + 5] * p[1] + d[o + 6] * p[2] + d[o + 7], d[o + 8] * p[0] + d[o + 9] * p[1] + d[o + 10] * p[2] + d[o + 11]]; }
  done() { this.tex.needsUpdate = true; }
  dispose() { this.tex.dispose(); this.geo.dispose(); }
}

function shape(m: Model) {
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(m.P, 3)); g.setAttribute("aN", new BufferAttribute(m.N, 4, true)); g.setAttribute("aX", new BufferAttribute(m.X, 4)); g.setAttribute("aG", new BufferAttribute(m.G, 2)); g.setAttribute("aU", new BufferAttribute(m.U, 2)); g.setIndex(new BufferAttribute(m.F, 1)); g.boundingSphere = new Sphere(new Vector3(), 1e4); return g;
}
