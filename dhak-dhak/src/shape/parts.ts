import { Geo, go, still, type M, type V3 } from "./kit";

/** one piece that can move by itself */
export type Part = { /** what it is, for the choreography */ tag: string; n: number; rest: M; /** its middle when everything is in place */ mid: V3; size: number; /** wheels turn; how fast compared with the big one */ spin: number; phase: number };

/** all pieces of a machine in one mesh. Every piece is made around its own middle and then put in its place by `rest` */
export class Box {
  g = new Geo(); parts: Part[] = []; private count: Record<string, number> = {};
  /** build() works in the piece's own space */
  part(tag: string, rest: M, build: (g: Geo) => void, o: { spin?: number; phase?: number; kind?: number } = {}) {
    const g = this.g, id = this.parts.length, from = g.P.length; g.part = id; const was = g.kind; g.kind = o.kind ?? was; build(g); g.kind = was;
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = from; i < g.P.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], g.P[i + k]); b[k] = Math.max(b[k], g.P[i + k]); }
    const n = this.count[tag] ?? 0; this.count[tag] = n + 1;
    const p: Part = { tag, n, rest, mid: go(rest, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), size: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2, spin: o.spin ?? 0, phase: o.phase ?? 0 };
    this.parts.push(p); return p;
  }
  find(tag: string, n = 0) { return this.parts.findIndex((p) => p.tag === tag && p.n === n); }
}
export { still };
