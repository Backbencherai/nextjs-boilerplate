import { describe, expect, it } from "vitest";
import { SPECIES_DEF } from "../shared/constants";
import { MAP } from "../shared/map";
import { Room } from "../server/room";
import { claimEgg, Egg, Runner } from "../server/eggs";

function clockRoom(opts: { guardians?: boolean } = {}) {
  let t = 1_000_000;
  const room = new Room("testroom01", { now: () => t, seed: 7, guardians: opts.guardians ?? false, markedEvents: false });
  const advance = (ms: number) => { const end = t + ms; while (t < end) { t += 50; room.step(t); } };
  return { room, advance, now: () => t, setNow: (v: number) => { t = v; } };
}

function nestEgg(room: Room, nestId: string) {
  const n = room.nests.get(nestId)!;
  return room.eggs.get(n.eggId!)!;
}

describe("claimEgg starter", () => {
  const reach = () => true;
  it("claims an available nest egg in range", () => {
    const r: Runner = { id: "a", x: 0, z: 0, carrying: null, stunnedUntil: 0 };
    const e: Egg = { id: "e1", x: 1, z: 0, state: "nest", owner: null, availableAt: 0 };
    expect(claimEgg(r, e, 10, reach)).toBe(true);
    expect(e.state).toBe("held");
    expect(r.carrying).toBe("e1");
  });
  it("rejects out of range, stunned, held, not yet available, or unreachable", () => {
    const e = (): Egg => ({ id: "e", x: 1, z: 0, state: "ground", owner: null, availableAt: 0 });
    expect(claimEgg({ id: "a", x: 5, z: 0, carrying: null, stunnedUntil: 0 }, e(), 10, reach)).toBe(false);
    expect(claimEgg({ id: "a", x: 0, z: 0, carrying: null, stunnedUntil: 20 }, e(), 10, reach)).toBe(false);
    expect(claimEgg({ id: "a", x: 0, z: 0, carrying: null, stunnedUntil: 0 }, { ...e(), availableAt: 11 }, 10, reach)).toBe(false);
    expect(claimEgg({ id: "a", x: 0, z: 0, carrying: null, stunnedUntil: 0 }, e(), 10, () => false)).toBe(false);
    expect(claimEgg({ id: "a", x: 0, z: 0, carrying: "x", stunnedUntil: 0 }, e(), 10, reach)).toBe(false);
  });
});

describe("egg lifecycle in a room", () => {
  it("ten simultaneous claims on one egg yield exactly one owner", () => {
    const { room } = clockRoom();
    const ids: string[] = [];
    for (let i = 0; i < 10; i++) ids.push(room.join(`p${i}`).player!.id);
    const egg = nestEgg(room, "goose-0");
    for (const id of ids) { const p = room.players.get(id)!; p.x = egg.x + 0.5; p.z = egg.z; }
    const results = ids.map((id) => room.handleAction(id, { type: "claim", egg: egg.id }).ok);
    expect(results.filter(Boolean).length).toBe(1);
    expect([...room.players.values()].filter((p) => p.carrying === egg.id).length).toBe(1);
    expect(egg.owner).toBe(ids[results.indexOf(true)]);
  });

  it("nest respawns on its own timer with a new instance id; ground pickup never schedules a spawn", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!, b = room.join("b").player!;
    const nest = room.nests.get("goose-1")!;
    const first = nest.eggId!;
    const egg = room.eggs.get(first)!;
    a.x = egg.x; a.z = egg.z - 1;
    expect(room.handleAction(a.id, { type: "claim", egg: first }).ok).toBe(true);
    expect(nest.eggId).toBeNull(); // empty for everyone instantly
    expect(nest.respawnAt).toBeGreaterThan(0);
    // drop it (catch) and let b pick the ground egg after 1 s
    room.catchPlayer(null, a.id, room.now());
    expect(egg.state).toBe("ground");
    const respawnAt = nest.respawnAt;
    b.x = egg.x; b.z = egg.z + 0.5;
    expect(room.handleAction(b.id, { type: "claim", egg: first }).ok).toBe(false); // not available yet
    advance(1100);
    b.x = egg.x; b.z = egg.z + 0.5;
    expect(room.handleAction(b.id, { type: "claim", egg: first }).ok).toBe(true);
    expect(nest.respawnAt === respawnAt || nest.eggId !== null).toBe(true); // ground pickup did not reschedule
    advance(SPECIES_DEF.goose.respawnMs);
    expect(nest.eggId).not.toBeNull();
    expect(nest.eggId).not.toBe(first);
    // exactly one egg at that nest
    expect([...room.eggs.values()].filter((e) => e.nestId === nest.id && e.state === "nest").length).toBe(1);
  });

  it("the same successful deposit sent twice creates only one hatchling", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!;
    const egg = nestEgg(room, "goose-2");
    a.x = egg.x; a.z = egg.z - 0.5;
    expect(room.handleAction(a.id, { type: "claim", egg: egg.id }).ok).toBe(true);
    const pen = MAP.pens[a.penIndex];
    a.x = pen.gateX; a.z = pen.gateZ - 0.5;
    advance(200);
    const r1 = room.handleAction(a.id, { type: "deposit", egg: egg.id });
    advance(200);
    const r2 = room.handleAction(a.id, { type: "deposit", egg: egg.id });
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(false);
    expect(room.pens[a.penIndex].slots.filter(Boolean).length).toBe(1);
    advance(SPECIES_DEF.goose.hatchMs + 100);
    expect(room.pens[a.penIndex].slots.filter((s) => s?.hatched).length).toBe(1);
  });

  it("deposit at a rival pen is refused and the egg stays carried", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!, b = room.join("b").player!;
    const egg = nestEgg(room, "goose-3");
    a.x = egg.x; a.z = egg.z - 0.5;
    room.handleAction(a.id, { type: "claim", egg: egg.id });
    const rival = MAP.pens[b.penIndex];
    a.x = rival.gateX; a.z = rival.gateZ - 0.5;
    advance(200);
    const r = room.handleAction(a.id, { type: "deposit", egg: egg.id });
    expect(r).toMatchObject({ ok: false, reason: "not_your_pen" });
    expect(a.carrying).toBe(egg.id);
    expect(room.pens[b.penIndex].slots.filter(Boolean).length).toBe(0);
  });

  it("full pen offers release with confirmation and never discards the incoming egg", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!;
    const pen = room.pens[a.penIndex];
    for (let i = 0; i < 3; i++) pen.slots[i] = { eggId: `x${i}`, species: "goose", marked: false, hatchAt: 0, hatched: true, nextIncomeAt: room.now() + 1e9 };
    const egg = nestEgg(room, "goose-4");
    a.x = egg.x; a.z = egg.z - 0.5;
    room.handleAction(a.id, { type: "claim", egg: egg.id });
    const def = MAP.pens[a.penIndex];
    a.x = def.gateX; a.z = def.gateZ;
    advance(200);
    const r = room.handleAction(a.id, { type: "deposit", egg: egg.id });
    expect(r).toMatchObject({ ok: false, reason: "pen_full", offerRelease: true });
    expect(a.carrying).toBe(egg.id);
    advance(200);
    expect(room.handleAction(a.id, { type: "release", slot: 0, confirm: false }).ok).toBe(false);
    advance(200);
    expect(room.handleAction(a.id, { type: "release", slot: 0, confirm: true }).ok).toBe(true);
    advance(200);
    expect(room.handleAction(a.id, { type: "deposit", egg: egg.id }).ok).toBe(true);
    expect(pen.slots.filter(Boolean).length).toBe(3);
  });

  it("dropped eggs expire after 20 s", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!;
    const egg = nestEgg(room, "turkey-0");
    a.x = egg.x + 0.5; a.z = egg.z;
    expect(room.handleAction(a.id, { type: "claim", egg: egg.id }).ok).toBe(true);
    room.catchPlayer(null, a.id, room.now());
    advance(19_000);
    expect(room.eggs.has(egg.id)).toBe(true);
    advance(1_200);
    expect(room.eggs.has(egg.id)).toBe(false);
  });
});

describe("economy", () => {
  it("free first training, then 6/15/30; income ticks pay for the second session", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!;
    const def = MAP.pens[a.penIndex];
    a.x = def.treadmill.x; a.z = def.treadmill.z;
    expect(room.handleAction(a.id, { type: "train" })).toMatchObject({ ok: true, data: { cost: 0 } });
    advance(3100);
    expect(a.wallet.trainLevel).toBe(1);
    expect(room.handleAction(a.id, { type: "train" })).toMatchObject({ ok: false, reason: "not_enough_coins" });
    const pen = room.pens[a.penIndex];
    pen.slots[0] = { eggId: "g", species: "goose", marked: false, hatchAt: room.now(), hatched: false, nextIncomeAt: Infinity };
    advance(30_100);
    expect(a.wallet.coins).toBe(6); // three starter income ticks
    expect(room.handleAction(a.id, { type: "train" })).toMatchObject({ ok: true, data: { cost: 6 } });
    advance(3100);
    expect(a.wallet.trainLevel).toBe(2);
  });

  it("pen expands 3->6 for 35/70/120", () => {
    const { room } = clockRoom();
    const a = room.join("a").player!;
    const def = MAP.pens[a.penIndex];
    a.x = def.gateX; a.z = def.gateZ + 1;
    a.wallet.coins = 225;
    for (const cap of [4, 5, 6]) {
      a.lastActionAt = 0;
      expect(room.handleAction(a.id, { type: "upgrade" })).toMatchObject({ ok: true, data: { capacity: cap } });
    }
    a.lastActionAt = 0;
    expect(room.handleAction(a.id, { type: "upgrade" }).ok).toBe(false);
    expect(a.wallet.coins).toBe(0);
  });

  it("marked egg hatches a double-income bird", () => {
    const { room, advance } = clockRoom();
    const a = room.join("a").player!;
    const pen = room.pens[a.penIndex];
    pen.slots[0] = { eggId: "m", species: "goose", marked: true, hatchAt: room.now(), hatched: false, nextIncomeAt: Infinity };
    advance(10_100);
    expect(a.wallet.coins).toBe(4);
  });
});
