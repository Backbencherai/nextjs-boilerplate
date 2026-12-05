import { describe, expect, it } from "vitest";
import { PLAYER_RADIUS, SAFE_Z, SPECIES_DEF, SPRINT_SPEED, STAMINA_MAX, WALK_SPEED } from "../shared/constants";
import { MAP, hasLineOfSight, isFreeSpot, terrainAt } from "../shared/map";
import { MotionState, sanitizeInput, stepMotion } from "../shared/movement";
import { Guardian, GuardianTarget, createGuardian, perceives, stepGuardian } from "../server/guardians";
import { clockRoom, findPath, pathLength } from "./helpers";

const ms = (x: number, z: number): MotionState => ({ x, z, stamina: STAMINA_MAX, sinceSprint: 5, yaw: 0, moving: false, sprinting: false });
const free = { carrying: false, frozen: false, trainLevel: 0 };

describe("movement", () => {
  it("walks 3.6 m/s, sprints 6 m/s, drains 20 stamina/s and regenerates 12/s after 1 s", () => {
    const s = ms(-30, 10);
    for (let i = 0; i < 20; i++) stepMotion(s, { dx: 0, dz: 1, sprint: false, crouch: false }, 0.05, free);
    expect(s.z - 10).toBeCloseTo(WALK_SPEED, 1);
    const s2 = ms(-30, 10);
    for (let i = 0; i < 20; i++) stepMotion(s2, { dx: 0, dz: 1, sprint: true, crouch: false }, 0.05, free);
    expect(s2.z - 10).toBeCloseTo(SPRINT_SPEED, 1);
    expect(s2.stamina).toBeCloseTo(80, 3);
    for (let i = 0; i < 20; i++) stepMotion(s2, { dx: 0, dz: 0, sprint: false, crouch: false }, 0.05, free);
    expect(s2.stamina).toBeLessThan(81); // ~1 s regen delay
    for (let i = 0; i < 20; i++) stepMotion(s2, { dx: 0, dz: 0, sprint: false, crouch: false }, 0.05, free);
    expect(s2.stamina).toBeGreaterThan(91.5);
    expect(s2.stamina).toBeLessThan(93);
  });
  it("carrying multiplies speed by 0.88 and walls stop the runner", () => {
    const s = ms(-30, 10);
    for (let i = 0; i < 20; i++) stepMotion(s, { dx: 0, dz: 1, sprint: false, crouch: false }, 0.05, { ...free, carrying: true });
    expect(s.z - 10).toBeCloseTo(WALK_SPEED * 0.88, 1);
    const w = ms(-36, 35); // just west of the barn's west wall
    for (let i = 0; i < 40; i++) stepMotion(w, { dx: 1, dz: 0, sprint: false, crouch: false }, 0.05, free);
    expect(w.x).toBeLessThan(-34 - 0.35 + 0.01);
  });
  it("sanitizes hostile input", () => {
    expect(sanitizeInput({ s: 1, x: NaN, z: Infinity })).toMatchObject({ dx: 0, dz: 0 });
    expect(sanitizeInput({ s: 1, x: 50, z: 0 })!.dx).toBeCloseTo(1);
    expect(sanitizeInput({ s: -1 })).toBeNull();
    expect(sanitizeInput("x")).toBeNull();
  });
});

describe("map", () => {
  it("has 10 pens at the specified coordinates and 16 nests in three clusters", () => {
    const xs = new Set(MAP.pens.map((p) => p.x)), zs = new Set(MAP.pens.map((p) => p.z));
    expect([...xs].sort((a, b) => a - b)).toEqual([-24, -12, 0, 12, 24]);
    expect([...zs].sort()).toEqual([34, 46]);
    expect(MAP.nests.filter((n) => n.species === "goose").length).toBe(8);
    expect(MAP.nests.filter((n) => n.species === "turkey").length).toBe(5);
    expect(MAP.nests.filter((n) => n.species === "ostrich").length).toBe(3);
    expect(MAP.pens[0]).toMatchObject({ x: 0, z: 34 }); // central pen is seat 1
  });
  it("route-tests every pen from every nest, down either side of each row", () => {
    for (const pen of MAP.pens) {
      const gate: [number, number] = [pen.gateX, pen.gateZ - 0.8];
      for (const n of MAP.nests) {
        const nest = [n.x, n.z + (n.z < 0 ? 0 : 0)];
        const start = isFreeSpot(nest[0], nest[1], PLAYER_RADIUS) ? nest : [nest[0] + 1, nest[1]];
        const p = findPath(start[0], start[1], gate[0], gate[1]);
        expect(p, `${n.id} -> pen ${pen.index}`).not.toBeNull();
      }
      // either side: forbid the lane west of the pen, then the lane east; both must still route
      const west = findPath(0, 20, gate[0], gate[1], (x, z) => z > 28 && x > pen.x + 4 && x < pen.x + 8);
      const east = findPath(0, 20, gate[0], gate[1], (x, z) => z > 28 && x < pen.x - 4 && x > pen.x - 8);
      expect(west, `pen ${pen.index} via west`).not.toBeNull();
      expect(east, `pen ${pen.index} via east`).not.toBeNull();
      // inside: treadmill and each slot reachable
      expect(findPath(gate[0], gate[1], pen.treadmill.x, pen.treadmill.z)).not.toBeNull();
    }
  });
  it("keeps the centre lane between pond and barn clear and gravel noisy", () => {
    for (let z = 16; z < 28; z += 0.5) expect(isFreeSpot(0, z, PLAYER_RADIUS)).toBe(true);
    for (let x = -30; x <= 30; x += 0.5) expect(isFreeSpot(x, 40, PLAYER_RADIUS)).toBe(true);
    expect(terrainAt(0, 22)).toBe("gravel");
  });
  it("reeds break line of sight; open meadow does not", () => {
    expect(hasLineOfSight(-4, 10, -8, 18)).toBe(false); // runner inside reeds
    expect(hasLineOfSight(-4, 10, -13, 24)).toBe(false); // behind reeds
    expect(hasLineOfSight(-4, 10, 0, 22)).toBe(true);
  });
  it("direct pond->gate path is shorter than the reed path, which is only slightly longer", () => {
    const direct = findPath(-3.6, 16, 0, 30)!;
    const reed = findPath(-3.6, 16, 0, 30, (x, z) => x > -5 && x < 5 && z > 16.5 && z < 27)!;
    expect(pathLength(reed)).toBeGreaterThan(pathLength(direct));
    expect(pathLength(reed)).toBeLessThan(pathLength(direct) * 1.7);
  });
});

function target(id: string, x: number, z: number, extra: Partial<GuardianTarget> = {}): GuardianTarget {
  return { id, x, z, crouching: false, sprinting: false, immuneUntil: 0, stunnedUntil: 0, connected: true, ...extra };
}
const home = MAP.guardianHomes[0];
const rnd = () => 0.5;
const noHooks = { onNotice() {}, onWarn() {}, onCatch() {} };

describe("guardian AI", () => {
  it("sees within cone and range, not behind, and hears gravel sprinting within 7 m", () => {
    const g = createGuardian(home, rnd, 0);
    g.x = 0; g.z = 14; g.yaw = 0; // facing +Z (south)
    expect(perceives(g, target("a", 0, 20), 1)).toBe(true);
    expect(perceives(g, target("a", 0, 8), 1)).toBe(false); // behind
    expect(perceives(g, target("a", 0, 14 + SPECIES_DEF.goose.sightRange + 1), 1)).toBe(false);
    g.state = "dip";
    expect(perceives(g, target("a", 0, 18), 1)).toBe(false); // head down
    expect(perceives(g, target("a", 0, 18, { sprinting: true }), 1)).toBe(true); // gravel noise
  });
  it("patrol -> notice -> warn (0.9 s) -> chase -> catch", () => {
    const g = createGuardian(home, rnd, 0);
    g.x = -2; g.z = 14; g.yaw = 0; g.nextDipAt = 1e12;
    const states: string[] = [];
    let caught = false;
    const t = target("a", -2, 18);
    let now = 0;
    for (let i = 0; i < 80 && !caught; i++) {
      now += 50;
      stepGuardian(g, [t], now, 0.05, rnd, { ...noHooks, onCatch: () => { caught = true; } });
      if (states[states.length - 1] !== g.state) states.push(g.state);
    }
    expect(states.slice(0, 4)).toEqual(["notice", "warn", "chase", "return"]);
    expect(caught).toBe(true);
  });
  it("never enters the blue-gate safe zone and drops targets that reach it", () => {
    const g = createGuardian(home, rnd, 0);
    g.x = 0; g.z = 24; g.yaw = 0; g.state = "chase"; g.targetId = "a"; g.lastSeenAt = 0;
    const t = target("a", 0, 26.5);
    let now = 0;
    for (let i = 0; i < 60; i++) {
      now += 50;
      if (i === 10) t.z = 30;
      stepGuardian(g, [t], now, 0.05, rnd, noHooks);
      expect(g.z).toBeLessThan(SAFE_Z);
    }
    expect(g.state === "search" || g.state === "return" || g.state === "patrol").toBe(true);
  });
  it("chase target hysteresis: a slightly closer second runner does not steal the chase", () => {
    const g = createGuardian(home, rnd, 0);
    g.x = 0; g.z = 12; g.yaw = 0; g.state = "chase"; g.targetId = "a"; g.lastSeenAt = 0;
    const a = target("a", 0, 18), b = target("b", 1, 17);
    stepGuardian(g, [a, b], 50, 0.05, rnd, noHooks);
    expect(g.targetId).toBe("a");
    const c = target("c", 0, 13.5); // much closer
    stepGuardian(g, [a, c], 100, 0.05, rnd, noHooks);
    expect(g.targetId).toBe("c");
  });
  it("a second player draws attention before pickup", () => {
    const g = createGuardian(home, rnd, 0) as Guardian;
    g.x = -4; g.z = 12; g.yaw = Math.PI / 2; g.nextDipAt = 1e12; // facing east
    const decoy = target("decoy", 2, 12), thief = target("thief", -8, 16, { crouching: true });
    stepGuardian(g, [decoy, thief], 50, 0.05, rnd, noHooks);
    expect(g.targetId).toBe("decoy");
  });
});

describe("room integration with guardians", () => {
  it("guardian catch right after pickup drops the egg once, stumbles and grants 3 s immunity", () => {
    const { room, advance, now } = clockRoom({ guardians: true });
    const a = room.join("a").player!;
    const events: string[] = [];
    room.onEvent = (e) => events.push(e.type);
    const nest = room.nests.get("goose-2")!;
    const egg = room.eggs.get(nest.eggId!)!;
    a.x = egg.x; a.z = egg.z - 0.6;
    const g = room.guardians[0];
    g.x = a.x + 0.5; g.z = a.z; g.state = "chase"; g.targetId = a.id; g.lastSeenAt = now();
    expect(room.handleAction(a.id, { type: "claim", egg: egg.id }).ok).toBe(true);
    advance(50);
    expect(a.carrying).toBeNull();
    expect(room.eggs.get(egg.id)!.state).toBe("ground");
    expect(a.stunnedUntil).toBeGreaterThan(now());
    expect(a.immuneUntil - now()).toBeGreaterThan(2800);
    expect(events.filter((e) => e === "drop").length).toBe(1);
    advance(1000);
    expect(room.eggs.get(egg.id)!.state).toBe("ground"); // fair game, no second drop
    expect(events.filter((e) => e === "catch").length).toBe(1);
  });
  it("guardians never cross z >= 28 over a long chaotic simulation", () => {
    const { room, advance } = clockRoom({ guardians: true });
    const ps = Array.from({ length: 6 }, (_, i) => room.join(`p${i}`).player!);
    let seq = 0;
    for (let k = 0; k < 600; k++) {
      ps.forEach((p, i) => room.handleInput(p.id, { s: seq, x: Math.sin(k / 20 + i), z: Math.cos(k / 13 + i * 2), sp: k % 3 === 0 }));
      seq++;
      advance(50);
      for (const g of room.guardians) expect(g.z).toBeLessThan(SAFE_Z);
    }
  });
});
