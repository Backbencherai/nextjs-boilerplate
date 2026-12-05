// Shared static world: colliders, occluders, terrain zones, pens, nests and guardian homes.
// Server and client build the exact same geometry from this module (deterministic, seeded).
import { SPECIES_DEF, Species, WORLD, PEN_MAX_SLOTS } from "./constants";

export type Collider =
  | { kind: "circle"; x: number; z: number; r: number; h: number; solid: boolean; sight: boolean; tag: string }
  | { kind: "box"; minX: number; maxX: number; minZ: number; maxZ: number; h: number; solid: boolean; sight: boolean; tag: string };

export interface PenDef {
  index: number;
  x: number;
  z: number;
  gateX: number;
  gateZ: number; // all gates face north (-Z), toward the field / centre aisle
  treadmill: { x: number; z: number };
  slots: { x: number; z: number }[]; // PEN_MAX_SLOTS incubator positions
  spawn: { x: number; z: number };
}

export interface NestDef { id: string; species: Species; x: number; z: number }
export interface GuardianHome { id: string; species: Species; x: number; z: number; r: number }

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- layout constants
export const POND = { x: 0, z: 10, rx: 9, rz: 6 };
export const GRAVEL = { minX: -1.6, maxX: 1.6, minZ: 15.4, maxZ: 28.5 };
export const STREAM = { minZ: -30, maxZ: -27 };
export const BRIDGE = { minX: 12, maxX: 15.5 };
export const FORD = { minX: -14, maxX: -10.5 };
export const BARN = { minX: -34, maxX: 34, minZ: 28, maxZ: 54, eave: 5.2, ridge: 9.5 };
export const PADDOCK = { minX: 8, maxX: 40, minZ: -62, maxZ: -34 };
export const PEN_HALF_W = 4;
export const PEN_HALF_D = 3;
export const GATE_HALF = 1.25;
export const PEN_XS = [-24, -12, 0, 12, 24];
export const PEN_ZS = [34, 46];

// Reed beds (sight blockers, walkable) around the pond's south and west edge.
export const REED_BEDS: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [
  { minX: -10.5, maxX: -5.5, minZ: 13.5, maxZ: 22.5 },
  { minX: 5.5, maxX: 9.5, minZ: 14.5, maxZ: 20.5 },
  { minX: -13.5, maxX: -10.5, minZ: 3, maxZ: 12 },
];

export function inEllipse(x: number, z: number, cx: number, cz: number, rx: number, rz: number) {
  const dx = (x - cx) / rx, dz = (z - cz) / rz;
  return dx * dx + dz * dz <= 1;
}

export type Terrain = "grass" | "water" | "gravel" | "reeds" | "dirt" | "floor" | "bridge" | "ford";

export function terrainAt(x: number, z: number): Terrain {
  if (x >= BARN.minX && x <= BARN.maxX && z >= BARN.minZ && z <= BARN.maxZ) return "floor";
  if (z >= STREAM.minZ && z <= STREAM.maxZ) {
    if (x >= BRIDGE.minX && x <= BRIDGE.maxX) return "bridge";
    if (x >= FORD.minX && x <= FORD.maxX) return "ford";
  }
  if (inEllipse(x, z, POND.x, POND.z, POND.rx, POND.rz)) return "water";
  if (x >= GRAVEL.minX && x <= GRAVEL.maxX && z >= GRAVEL.minZ && z <= GRAVEL.maxZ) return "gravel";
  for (const r of REED_BEDS) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return "reeds";
  return "grass";
}

// ---------------------------------------------------------------- build
function box(minX: number, maxX: number, minZ: number, maxZ: number, h: number, tag: string, solid = true, sight = true): Collider {
  return { kind: "box", minX, maxX, minZ, maxZ, h, solid, sight, tag };
}
function circle(x: number, z: number, r: number, h: number, tag: string, solid = true, sight = true): Collider {
  return { kind: "circle", x, z, r, h, solid, sight, tag };
}

export interface WorldMap {
  colliders: Collider[];
  solids: Collider[];
  sightBlockers: Collider[];
  pens: PenDef[];
  nests: NestDef[];
  guardianHomes: GuardianHome[];
  trees: { x: number; z: number; s: number }[];
  rocks: { x: number; z: number; r: number; h: number; rot: number; wet: boolean }[];
  bins: { x: number; z: number }[];
  markedSpots: { x: number; z: number }[];
  fences: { x1: number; z1: number; x2: number; z2: number }[]; // wire fence segments (solid, see-through)
  stones: { x: number; z: number; r: number }[]; // ford stepping stones (walkable decoration)
}

function buildMap(): WorldMap {
  const colliders: Collider[] = [];
  const fences: WorldMap["fences"] = [];
  const addFence = (x1: number, z1: number, x2: number, z2: number, tag = "fence") => {
    fences.push({ x1, z1, x2, z2 });
    const t = 0.12;
    colliders.push(box(Math.min(x1, x2) - t, Math.max(x1, x2) + t, Math.min(z1, z2) - t, Math.max(z1, z2) + t, 1.2, tag, true, false));
  };

  // ---- Hatchery barn walls (west / east / south). North side is open: posts + blue gate line.
  const B = BARN, wt = 0.35;
  const doorHalf = 1.6;
  // west wall with a working door at z=40
  colliders.push(box(B.minX - wt, B.minX, B.minZ, 40 - doorHalf, B.eave, "barnwall"));
  colliders.push(box(B.minX - wt, B.minX, 40 + doorHalf, B.maxZ, B.eave, "barnwall"));
  colliders.push(box(B.maxX, B.maxX + wt, B.minZ, 40 - doorHalf, B.eave, "barnwall"));
  colliders.push(box(B.maxX, B.maxX + wt, 40 + doorHalf, B.maxZ, B.eave, "barnwall"));
  // south wall with a rear door at x=0
  colliders.push(box(B.minX - wt, -doorHalf, B.maxZ, B.maxZ + wt, B.eave, "barnwall"));
  colliders.push(box(doorHalf, B.maxX + wt, B.maxZ, B.maxZ + wt, B.eave, "barnwall"));
  // north posts (thin, between pen rows' lanes)
  for (const px of [-34, -18, -6, 6, 18, 34]) colliders.push(circle(px, B.minZ + 0.2, 0.22, B.eave, "post"));

  // ---- Pens: 2 rows x 5. Fenced on three sides; north side has a gate opening.
  const pens: PenDef[] = [];
  // Seat order puts the central front pen first.
  const order: [number, number][] = [];
  for (const zi of [0, 1]) for (const xi of [2, 1, 3, 0, 4]) order.push([PEN_XS[xi], PEN_ZS[zi]]);
  order.forEach(([x, z], index) => {
    const hw = PEN_HALF_W, hd = PEN_HALF_D, t = 0.15, h = 1.15;
    colliders.push(box(x - hw - t, x - hw + t, z - hd, z + hd, h, "penwall", true, false));
    colliders.push(box(x + hw - t, x + hw + t, z - hd, z + hd, h, "penwall", true, false));
    colliders.push(box(x - hw, x + hw, z + hd - t, z + hd + t, h, "penwall", true, false));
    colliders.push(box(x - hw, x - GATE_HALF, z - hd - t, z - hd + t, h, "penwall", true, false));
    colliders.push(box(x + GATE_HALF, x + hw, z - hd - t, z - hd + t, h, "penwall", true, false));
    const slots: { x: number; z: number }[] = [];
    for (let i = 0; i < PEN_MAX_SLOTS; i++) slots.push({ x: x - 3.2 + i * 0.86, z: z + 2.0 });
    pens.push({
      index, x, z, gateX: x, gateZ: z - hd,
      treadmill: { x: x + 2.75, z: z - 0.4 },
      slots,
      spawn: { x: x + (index % 2 ? 1.5 : -1.5), z: 25.5 - Math.floor(index / 5) * 1.5 },
    });
  });

  // ---- Stream (deep, not walkable) except footbridge and stepping-stone ford.
  const S = STREAM;
  colliders.push(box(WORLD.minX, FORD.minX, S.minZ, S.maxZ, 0.2, "stream", true, false));
  colliders.push(box(FORD.maxX, BRIDGE.minX, S.minZ, S.maxZ, 0.2, "stream", true, false));
  colliders.push(box(BRIDGE.maxX, WORLD.maxX, S.minZ, S.maxZ, 0.2, "stream", true, false));
  // bridge railings
  colliders.push(box(BRIDGE.minX - 0.1, BRIDGE.minX + 0.1, S.minZ - 0.6, S.maxZ + 0.6, 1.0, "rail", true, false));
  colliders.push(box(BRIDGE.maxX - 0.1, BRIDGE.maxX + 0.1, S.minZ - 0.6, S.maxZ + 0.6, 1.0, "rail", true, false));
  const stones: WorldMap["stones"] = [];
  for (let i = 0; i < 6; i++) stones.push({ x: (FORD.minX + FORD.maxX) / 2 + (i % 2 ? 0.7 : -0.7), z: S.minZ + 0.25 + i * 0.5, r: 0.45 });

  // ---- Reeds: sight blockers you can walk through.
  for (const r of REED_BEDS) colliders.push(box(r.minX, r.maxX, r.minZ, r.maxZ, 2.0, "reeds", false, true));

  // ---- Turkey orchard: tree rows (trunks solid, canopies block sight).
  const trees: WorldMap["trees"] = [];
  const rnd = mulberry32(1337);
  for (let tx = -45; tx <= -21; tx += 6) {
    for (let tz = -26; tz <= -4; tz += 5.5) {
      const x = tx + (rnd() - 0.5) * 0.8, z = tz + (rnd() - 0.5) * 0.8;
      trees.push({ x, z, s: 0.85 + rnd() * 0.35 });
      colliders.push(circle(x, z, 0.38, 3, "trunk", true, false));
      colliders.push(circle(x, z, 1.25, 4, "canopy", false, true));
    }
  }
  // a few field-edge trees (outside routes)
  for (const [x, z] of [[-52, 20], [-56, 0], [50, 10], [54, -10], [-50, -50], [52, 40], [-54, 44], [46, 60], [-30, 64]] as [number, number][]) {
    trees.push({ x, z, s: 1.2 + rnd() * 0.4 });
    colliders.push(circle(x, z, 0.45, 3, "trunk", true, false));
    colliders.push(circle(x, z, 1.5, 4, "canopy", false, true));
  }

  // ---- Wet rocks and boulders.
  const rocks: WorldMap["rocks"] = [];
  const rockList: [number, number, number, boolean][] = [
    [-12.5, 14.5, 1.1, true], [11.8, 6.5, 0.9, true], [10.5, 14.2, 0.8, true], [-6, 2.2, 0.7, true],
    [-16, -31.6, 1.0, true], [17.5, -25.6, 0.9, true], [-20, 8, 1.6, false], [20, 2, 1.4, false],
    [-8, -20, 1.2, false], [36, 12, 1.8, false], [-44, 34, 1.5, false], [44, 30, 1.6, false],
    [4, -14, 1.0, false], [-24, -40, 1.7, false], [-4, -52, 1.3, false],
  ];
  for (const [x, z, r, wet] of rockList) {
    rocks.push({ x, z, r, h: r * 0.9, rot: rnd() * Math.PI * 2, wet });
    colliders.push(circle(x, z, r * 0.9, r * 0.9, "rock", true, r * 0.9 > 1.0));
  }

  // ---- Ostrich paddock: wire fence with gaps, solid feed bins inside.
  const P = PADDOCK;
  addFence(P.minX, P.maxZ, 14, P.maxZ); // south side, gap 14..18
  addFence(18, P.maxZ, 28, P.maxZ); // gap 28..32
  addFence(32, P.maxZ, P.maxX, P.maxZ);
  addFence(P.minX, P.minZ, P.minX, -50); // west side, gap -50..-46
  addFence(P.minX, -46, P.minX, P.maxZ);
  addFence(P.maxX, P.minZ, P.maxX, P.maxZ);
  addFence(P.minX, P.minZ, P.maxX, P.minZ);
  const bins: WorldMap["bins"] = [[14, -40], [20, -50], [30, -38], [33, -49], [24, -56], [12, -52], [27, -45.5]].map(([x, z]) => ({ x, z }));
  for (const b of bins) colliders.push(circle(b.x, b.z, 0.95, 1.9, "bin", true, true));

  // ---- Perimeter fence (wire) along the world edge.
  const m = 0.6;
  addFence(WORLD.minX + m, WORLD.minZ + m, WORLD.maxX - m, WORLD.minZ + m, "perimeter");
  addFence(WORLD.minX + m, WORLD.maxZ - m, WORLD.maxX - m, WORLD.maxZ - m, "perimeter");
  addFence(WORLD.minX + m, WORLD.minZ + m, WORLD.minX + m, WORLD.maxZ - m, "perimeter");
  addFence(WORLD.maxX - m, WORLD.minZ + m, WORLD.maxX - m, WORLD.maxZ - m, "perimeter");

  // ---- Nests.
  const nests: NestDef[] = [];
  // Goose: around the pond shore.
  const gooseAngles = [350, 15, 165, 190, 220, 255, 285, 320]; // flanks + far shore: tuned for a ~30 s first loop
  gooseAngles.forEach((a, i) => {
    const r = (a * Math.PI) / 180;
    nests.push({ id: `goose-${i}`, species: "goose", x: +(POND.x + Math.cos(r) * (POND.rx + 1.5)).toFixed(2), z: +(POND.z + Math.sin(r) * (POND.rz + 1.4)).toFixed(2) });
  });
  // Turkey: between orchard tree rows.
  [[-42, -20.5], [-36, -9.5], [-30, -15], [-24, -23.5], [-39, -1.5]].forEach(([x, z], i) => nests.push({ id: `turkey-${i}`, species: "turkey", x, z }));
  // Ostrich: open paddock grass.
  [[17, -45], [29, -52], [33, -42]].forEach(([x, z], i) => nests.push({ id: `ostrich-${i}`, species: "ostrich", x, z }));

  // ---- Guardian home ranges (two per cluster, individual).
  const guardianHomes: GuardianHome[] = [
    { id: "goose-a", species: "goose", x: -4.5, z: 9.5, r: SPECIES_DEF.goose.homeRadius },
    { id: "goose-b", species: "goose", x: 5, z: 11, r: SPECIES_DEF.goose.homeRadius },
    { id: "turkey-a", species: "turkey", x: -37, z: -12, r: SPECIES_DEF.turkey.homeRadius },
    { id: "turkey-b", species: "turkey", x: -28, z: -19, r: SPECIES_DEF.turkey.homeRadius },
    { id: "ostrich-a", species: "ostrich", x: 18, z: -48, r: SPECIES_DEF.ostrich.homeRadius },
    { id: "ostrich-b", species: "ostrich", x: 29, z: -42, r: SPECIES_DEF.ostrich.homeRadius },
  ];

  const markedSpots = [{ x: -14, z: 4 }, { x: 14, z: 0 }, { x: -20, z: -24 }, { x: -2, z: -40 }, { x: 40, z: -22 }, { x: -46, z: -36 }];

  return {
    colliders,
    solids: colliders.filter((c) => c.solid),
    sightBlockers: colliders.filter((c) => c.sight),
    pens, nests, guardianHomes, trees, rocks, bins, markedSpots, fences, stones,
  };
}

export const MAP: WorldMap = buildMap();

// ---------------------------------------------------------------- geometry queries
export function pushOutCircle(x: number, z: number, r: number, colliders: Collider[]): [number, number] {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const c of colliders) {
      if (c.kind === "circle") {
        const dx = x - c.x, dz = z - c.z;
        const rr = c.r + r;
        const d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || 1e-4;
          const nx = d2 > 1e-8 ? dx / d : 1, nz = d2 > 1e-8 ? dz / d : 0;
          x = c.x + nx * rr; z = c.z + nz * rr; moved = true;
        }
      } else {
        const cx = Math.max(c.minX, Math.min(x, c.maxX));
        const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
        const dx = x - cx, dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2);
            x = cx + (dx / d) * r; z = cz + (dz / d) * r;
          } else {
            // centre inside the box: exit via the nearest face
            const l = x - c.minX, rt = c.maxX - x, t = z - c.minZ, b = c.maxZ - z;
            const m = Math.min(l, rt, t, b);
            if (m === l) x = c.minX - r; else if (m === rt) x = c.maxX + r; else if (m === t) z = c.minZ - r; else z = c.maxZ + r;
          }
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  x = Math.max(WORLD.minX + 1, Math.min(WORLD.maxX - 1, x));
  z = Math.max(WORLD.minZ + 1, Math.min(WORLD.maxZ - 1, z));
  return [x, z];
}

export function pointInCollider(x: number, z: number, c: Collider, pad = 0): boolean {
  if (c.kind === "circle") return (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2;
  return x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad;
}

function segCircle(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, r: number) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((cx - ax) * dx + (cz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const px = ax + dx * t - cx, pz = az + dz * t - cz;
  return px * px + pz * pz < r * r;
}

function segBox(ax: number, az: number, bx: number, bz: number, c: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - c.minX) && clip(dx, c.maxX - ax) && clip(-dz, az - c.minZ) && clip(dz, c.maxZ - az) && t0 <= t1;
}

export function segmentBlocked(ax: number, az: number, bx: number, bz: number, list: Collider[], ignoreContaining = true): boolean {
  for (const c of list) {
    if (ignoreContaining && (pointInCollider(ax, az, c) )) continue;
    if (c.kind === "circle" ? segCircle(ax, az, bx, bz, c.x, c.z, c.r) : segBox(ax, az, bx, bz, c)) return true;
  }
  return false;
}

/** Guardian sight: blocked by reeds, canopies, walls, bins, big rocks (not wire fences). Target inside reeds is hidden. */
export function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  return !segmentBlocked(ax, az, bx, bz, MAP.sightBlockers, true);
}

/** Physical reach between two points: blocked by any solid collider at least 0.5 m tall. */
const reachBlockers = () => MAP.solids.filter((c) => c.h >= 0.5);
let _reach: Collider[] | null = null;
export function canReachPoint(ax: number, az: number, bx: number, bz: number): boolean {
  _reach ??= reachBlockers();
  return !segmentBlocked(ax, az, bx, bz, _reach, false);
}

export function isFreeSpot(x: number, z: number, r: number): boolean {
  if (x < WORLD.minX + 1.5 || x > WORLD.maxX - 1.5 || z < WORLD.minZ + 1.5 || z > WORLD.maxZ - 1.5) return false;
  for (const c of MAP.solids) if (pointInCollider(x, z, c, r)) return false;
  return true;
}

/** Nearest reachable ground spot to (x,z) for a dropped egg, preferring line of reach from (fromX,fromZ). */
export function findDropSpot(x: number, z: number, fromX: number, fromZ: number): { x: number; z: number } {
  const candidates: [number, number][] = [[0, 0]];
  for (let ring = 1; ring <= 8; ring++) {
    const rad = ring * 0.45;
    for (let k = 0; k < 8 + ring * 2; k++) {
      const a = (k / (8 + ring * 2)) * Math.PI * 2;
      candidates.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
  }
  for (const [ox, oz] of candidates) {
    const px = x + ox, pz = z + oz;
    if (terrainAt(px, pz) === "water" && inEllipse(px, pz, POND.x, POND.z, POND.rx - 1.5, POND.rz - 1.5)) continue;
    if (isFreeSpot(px, pz, 0.3) && canReachPoint(fromX, fromZ, px, pz)) return { x: px, z: pz };
  }
  return { x: fromX, z: fromZ };
}

export function penZoneContains(pen: PenDef, x: number, z: number): boolean {
  return x >= pen.x - PEN_HALF_W - 0.4 && x <= pen.x + PEN_HALF_W + 0.4 && z >= pen.z - PEN_HALF_D - 2.2 && z <= pen.z + PEN_HALF_D;
}

export function onTreadmill(pen: PenDef, x: number, z: number): boolean {
  return Math.abs(x - pen.treadmill.x) <= 0.9 && Math.abs(z - pen.treadmill.z) <= 1.5;
}
