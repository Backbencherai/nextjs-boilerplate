// Test helpers: grid A* over the shared static colliders, and a fake-clock room.
import { PLAYER_RADIUS, WORLD } from "../shared/constants";
import { isFreeSpot } from "../shared/map";
import { Room, RoomOptions } from "../server/room";

const CELL = 0.5;
const W = Math.round((WORLD.maxX - WORLD.minX) / CELL);
const H = Math.round((WORLD.maxZ - WORLD.minZ) / CELL);
let freeGrid: Uint8Array | null = null;

function grid() {
  if (freeGrid) return freeGrid;
  freeGrid = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = WORLD.minX + (i + 0.5) * CELL, z = WORLD.minZ + (j + 0.5) * CELL;
    freeGrid[j * W + i] = isFreeSpot(x, z, PLAYER_RADIUS + 0.05) ? 1 : 0;
  }
  return freeGrid;
}

const toCell = (x: number, z: number) => [Math.floor((x - WORLD.minX) / CELL), Math.floor((z - WORLD.minZ) / CELL)];
const toWorld = (i: number, j: number) => [WORLD.minX + (i + 0.5) * CELL, WORLD.minZ + (j + 0.5) * CELL];

/** A* path in world coordinates, or null if unreachable. `blocked` can forbid extra cells. */
export function findPath(ax: number, az: number, bx: number, bz: number, blocked?: (x: number, z: number) => boolean): [number, number][] | null {
  const g = grid();
  const [si, sj] = toCell(ax, az), [ti, tj] = toCell(bx, bz);
  const free = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= W || j >= H || !g[j * W + i]) return false;
    if (blocked) { const [x, z] = toWorld(i, j); if (blocked(x, z)) return false; }
    return true;
  };
  const start = sj * W + si, goal = tj * W + ti;
  const gs = new Float32Array(W * H).fill(Infinity);
  const came = new Int32Array(W * H).fill(-1);
  const open: number[] = [start];
  const f = new Float32Array(W * H).fill(Infinity);
  gs[start] = 0; f[start] = Math.hypot(ti - si, tj - sj);
  const closed = new Uint8Array(W * H);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open[bi]; open.splice(bi, 1);
    if (cur === goal) {
      const out: [number, number][] = [];
      for (let c = cur; c !== -1; c = came[c]) { const [x, z] = toWorld(c % W, Math.floor(c / W)); out.push([x, z]); }
      out.reverse(); out[out.length - 1] = [bx, bz];
      return out;
    }
    closed[cur] = 1;
    const ci = cur % W, cj = Math.floor(cur / W);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (!free(ni, nj) || (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj)))) continue;
      const n = nj * W + ni;
      if (closed[n]) continue;
      const ng = gs[cur] + (di && dj ? Math.SQRT2 : 1);
      if (ng < gs[n]) {
        gs[n] = ng; came[n] = cur; f[n] = ng + Math.hypot(ti - ni, tj - nj);
        if (!open.includes(n)) open.push(n);
      }
    }
  }
  return null;
}

export function pathLength(p: [number, number][]) {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return L;
}

export function clockRoom(opts: RoomOptions = {}) {
  let t = 1_000_000;
  const room = new Room("testroom01", { now: () => t, seed: 7, guardians: false, markedEvents: false, ...opts });
  const advance = (ms: number) => { const end = t + ms; while (t < end) { t += 50; room.step(t); } };
  return { room, advance, now: () => t };
}
