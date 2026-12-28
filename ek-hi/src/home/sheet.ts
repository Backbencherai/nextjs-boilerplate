import { clamp } from "../story/track";
import { DYE, type Dye } from "../world/cloth";
import { TILE } from "../world/table";
import { Lines } from "./lines";

/* The salt she draws on. A row of tiles gets up behind her finger, and when the finger is gone, somebody pushes the first one. */
export const MOST = 1500;
/** how they stand there, one after the other, and what lies on their backs together */
export const COLOURS: { name: string; c: Dye[]; g: string[] }[] = [
  { name: "Garba", c: ["red", "yellow", "green", "ivory", "pink", "blue"], g: ["#f7b52a", "#f0506e", "#c4122f", "#6e3a93"] }, { name: "Roses", c: ["pink", "ivory", "red", "ivory", "pink", "deep"], g: ["#ffd3dc", "#f0608c", "#d3123f", "#7d0c2c"] },
  { name: "Sea", c: ["green", "ivory", "blue", "ivory", "green", "blue"], g: ["#e9f6dc", "#38b6a6", "#0c6f86", "#1c2250"] }, { name: "Gold", c: ["yellow", "ivory", "rust", "ivory", "yellow", "red"], g: ["#fff3c9", "#fbc34a", "#ee8a14", "#b3331b"] }];
/** the smooth colours of all of them together */
export function ground(k: number) { const c = document.createElement("canvas"), g = c.getContext("2d")!, q = COLOURS[k].g; c.width = c.height = 128; const G = g.createLinearGradient(8, 0, 120, 128); q.forEach((v, i) => G.addColorStop(i / (q.length - 1), v)); g.fillStyle = G; g.fillRect(0, 0, 128, 128); return c; }
export const dye = (k: number, i: number) => DYE[COLOURS[k].c[i % 6]];
/** half a tile is so thick, in tiles */
export const HALF = TILE.t / TILE.d / 2;
/** under a finger they are nearly down already when one sees them */
const SOON = .26;
export type Told = "tile" | "push" | "lies" | "stand" | "full" | "swept";
export abstract class Sheet {
  readonly lines = new Lines(MOST); hue = 0; T = 0; wave = -1; /** when somebody pushes the first one */ at0 = Infinity; private up = false; private from = 0; private both = false; private slow = false; /** all of it has to be seen: it was written, or it came with a link */ whole = false; /** it was here before her */ demo = false; private ready = 0; private said = false;
  told: (w: Told) => void = () => {};
  /** where on the salt, in tiles */ protected abstract spot(x: number, y: number): [number, number] | null;
  /** something has changed: who stands, or who falls when */ protected abstract fresh(): void;
  /** all of them go */ protected abstract sweep(): void;
  get count() { return this.lines.spots.length; } get lies() { return this.wave >= this.lines.last && this.count > 0; } get falls() { return this.wave >= 0 && !this.lies; }
  /** is everybody still, whatever stands or lies there? */ get still() { return this.at0 === Infinity && !this.up && !this.falls; }
  down(x: number, y: number) { const p = this.spot(x, y); if (!p) return; if (this.demo) { this.clear(); this.demo = false; } this.at0 = Infinity; this.slow = false; this.lines.begin(p[0], p[1]); }
  move(x: number, y: number) { const p = this.lines.drawing && this.spot(x, y); if (!p) return; if (this.wave >= 0) this.up = true; const n = this.lines.go(p[0], p[1], () => this.T - SOON); if (n) { this.fresh(); this.told("tile"); } if (this.lines.full && !this.said) { this.said = true; this.told("full"); } }
  /** tapped: the finger did not move. Then the tile below it is pushed, or a new one stands there */
  leave(x: number, y: number, tapped: boolean) {
    if (!this.lines.drawing) return; const n = this.count; this.lines.end(() => this.T - SOON); if (this.count !== n) this.told("tile"); if (tapped) { const p = this.spot(x, y); if (!p) return; const i = this.lines.near(p[0], p[1], 2.6); if (i >= 0) { this.push(i); return; } this.lines.dot(p[0], p[1], () => this.T - SOON); this.told("tile"); if (this.wave >= 0) this.up = true; } this.from = 0; this.both = false; this.fresh(); if (this.count) this.at0 = this.T + (tapped ? 1.5 : 1.05);
  }
  /** this one gets a push */
  push(i = 0) { if (!this.count) return; this.from = i; this.both = i > 0; if (this.wave >= 0) this.up = true; this.at0 = this.T + (this.wave >= 0 ? .45 : .06); }
  clear() { if (this.count) { this.sweep(); this.told("swept"); } this.lines.spots = []; this.lines.paths = []; this.lines.last = 0; this.wave = -1; this.up = false; this.at0 = Infinity; this.from = 0; this.both = false; this.whole = false; this.said = false; this.fresh(); }
  /** somebody else draws: a word, a heart, or what came with a link. same: exactly these steps */
  play(paths: number[][], o: { whole?: boolean; demo?: boolean; same?: boolean; wait?: number } = {}) {
    this.clear(); this.whole = !!o.whole; this.demo = !!o.demo; const n = paths.reduce((a, p) => a + p.length / 2, 0), step = Math.min(.022, 2.6 / n), t0 = this.T + .25 + (o.wait ?? 0); let i = 0; const set = () => t0 + i++ * step; for (const p of paths) if (o.same) this.lines.same(p, set); else this.lines.add(p, set); this.slow = true; this.fresh(); this.ready = t0 + i * step + .5; this.at0 = this.ready + .55;
  }
  /** once more: they get up, and somebody pushes again */
  again() { if (this.count && this.still) { this.push(); this.at0 = this.T + (this.lies ? 1.1 : .06); } }
  /** still being put down */
  get coming() { return this.slow && this.T < this.ready; }
  protected tick(dt: number) {
    this.T += dt; const L = this.lines, was = this.wave;
    if (this.up) { this.wave -= dt * Math.max(60, L.last / .5); if (this.wave < 0) { this.wave = -1; this.up = false; this.told("stand"); } }
    else if (this.wave < 0 && this.T >= this.at0 && !L.drawing) { L.order(this.from, this.both); this.at0 = Infinity; this.wave = 0; this.fresh(); this.told("push"); } else if (this.wave >= 0 && this.wave < L.last) { this.wave = Math.min(L.last, this.wave + dt * Math.max(36, L.last / 3)); if (this.wave >= L.last) this.told("lies"); } return this.wave > was;
  }
  protected span() { return clamp(this.count / 400); }
}
