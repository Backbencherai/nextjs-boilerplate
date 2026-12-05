// Measures the central pen's first loop with live guardian AI on a simulated server clock:
// spawn -> pond egg (waits for the goose to dip / look away) -> home -> deposit -> hatch -> first income tick -> training session.
// Usage: npm run measure:loop  (runs several seeds and prints per-phase timings)
import { SPECIES_DEF } from "../shared/constants";
import { MAP, terrainAt } from "../shared/map";
import { Room } from "../server/room";
import { perceives } from "../server/guardians";
import { findPath } from "../tests/helpers";

export interface LoopResult { seed: number; total: number; phases: Record<string, number>; caught: number }

export function runFirstLoop(seed: number, cautious = true, maxMs = 120_000): LoopResult {
  let t = 1_000_000;
  const room = new Room("measure0001", { now: () => t, seed, guardians: true, markedEvents: false });
  const me = room.join("Bot").player!;
  const pen = MAP.pens[me.penIndex];
  const t0 = t;
  const phases: Record<string, number> = {};
  let caught = 0;
  room.onEvent = (e) => { if (e.type === "catch" && e.target === me.id) caught++; };
  let seq = 0;
  let path: [number, number][] = [];
  let wp = 0;
  const goTo = (x: number, z: number) => { path = findPath(me.x, me.z, x, z) ?? [[x, z]]; wp = 0; };
  const stepToward = (sprintOK: boolean) => {
    while (wp < path.length - 1 && Math.hypot(path[wp][0] - me.x, path[wp][1] - me.z) < 0.6) wp++;
    const [tx, tz] = path[wp] ?? [me.x, me.z];
    let dx = tx - me.x, dz = tz - me.z;
    const l = Math.hypot(dx, dz);
    if (l > 1e-3) { dx /= l; dz /= l; }
    const gravel = terrainAt(me.x, me.z) === "gravel";
    const sprint = sprintOK && !gravel && me.stamina > 15;
    room.handleInput(me.id, { s: seq++, x: l < 0.05 ? 0 : dx, z: l < 0.05 ? 0 : dz, sp: sprint, cr: false });
  };
  const tick = () => { t += 50; room.step(t); };
  const arrived = () => Math.hypot(path[path.length - 1][0] - me.x, path[path.length - 1][1] - me.z) < 0.5;

  // choose the pond nest with the shortest route from spawn
  const nests = MAP.nests.filter((n) => n.species === "goose").map((n) => ({ n, p: findPath(me.x, me.z, n.x, n.z + 0.9) }));
  nests.sort((a, b) => (a.p?.length ?? 1e9) - (b.p?.length ?? 1e9));
  let state: "out" | "wait" | "home" | "deposit" | "hatch" | "income" | "train" | "done" = "out";
  let nest = nests[0].n;
  goTo(nest.x, nest.z + 0.9);
  let hatchSeen = false, incomeSeen = false, trainStarted = false;
  const prevOn = room.onEvent;
  room.onEvent = (e) => { prevOn(e); if (e.type === "hatch" && e.by === me.id) hatchSeen = true; if (e.type === "income" && e.to === me.id) incomeSeen = true; };

  while (t - t0 < maxMs && state !== "done") {
    const now = t;
    switch (state) {
      case "out":
        stepToward(true);
        if (arrived()) { state = "wait"; phases.reachNest = (now - t0) / 1000; }
        break;
      case "wait": {
        room.handleInput(me.id, { s: seq++, x: 0, z: 0 });
        const n = room.nests.get(nest.id)!;
        const watched = room.guardians.some((g) => g.species === "goose" && (perceives(g, { id: me.id, x: me.x, z: me.z, crouching: false, sprinting: false, immuneUntil: 0, stunnedUntil: 0, connected: true }, now, cautious) || g.state === "chase"));
        if (!n.eggId) { // someone else took it / respawning: pick another
          nest = nests.find((c) => room.nests.get(c.n.id)!.eggId)!.n; goTo(nest.x, nest.z + 0.9); state = "out"; break;
        }
        if (!watched) {
          me.lastActionAt = 0;
          const r = room.handleAction(me.id, { type: "claim", egg: n.eggId });
          if (r.ok) { state = "home"; phases.claim = (now - t0) / 1000; goTo(pen.gateX, pen.gateZ + 0.5); }
        }
        break;
      }
      case "home":
        if (!me.carrying) { // caught: recover the egg
          const egg = [...room.eggs.values()].find((e) => e.state === "ground");
          if (egg && t >= egg.availableAt) {
            if (Math.hypot(egg.x - me.x, egg.z - me.z) < 1.5) { me.lastActionAt = 0; room.handleAction(me.id, { type: "claim", egg: egg.id }); goTo(pen.gateX, pen.gateZ + 0.5); }
            else goTo(egg.x, egg.z);
          }
        }
        stepToward(true);
        if (me.carrying && me.z > pen.gateZ - 1) {
          me.lastActionAt = 0;
          const r = room.handleAction(me.id, { type: "deposit", egg: me.carrying });
          if (r.ok) { state = "hatch"; phases.deposit = (now - t0) / 1000; goTo(pen.treadmill.x, pen.treadmill.z); }
        }
        break;
      case "hatch":
        stepToward(false);
        if (hatchSeen) { state = "income"; phases.hatch = (now - t0) / 1000; }
        break;
      case "income":
        stepToward(false);
        if (incomeSeen) { state = "train"; phases.firstIncome = (now - t0) / 1000; }
        break;
      case "train":
        if (!trainStarted) {
          stepToward(false);
          me.lastActionAt = 0;
          if (room.handleAction(me.id, { type: "train" }).ok) trainStarted = true;
        } else {
          room.handleInput(me.id, { s: seq++, x: 0, z: 0 });
          if (me.wallet.trainLevel >= 1) { state = "done"; phases.trained = (now - t0) / 1000; }
        }
        break;
    }
    tick();
  }
  return { seed, total: (t - t0) / 1000, phases, caught };
}

const isMain = process.argv[1]?.includes("measure-first-loop");
if (isMain) {
  for (const cautious of [false, true]) {
    const results: LoopResult[] = [];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) results.push(runFirstLoop(seed, cautious));
    console.log(cautious ? "\nCautious runner (waits until no goose could see it in any direction, e.g. head dipped):" : "Optimal runner (claims as soon as no goose is looking its way):");
    for (const r of results) console.log(`  seed ${r.seed}: ${r.total.toFixed(1)} s  ${JSON.stringify(r.phases)}  caught=${r.caught}`);
    const tot = results.map((r) => r.total).sort((a, b) => a - b);
    console.log(`  median first loop: ${tot[Math.floor(tot.length / 2)].toFixed(1)} s (hatch ${SPECIES_DEF.goose.hatchMs / 1000} s, income every 10 s, training 3 s)`);
  }
}
