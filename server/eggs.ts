// Egg lifecycle. claimEgg is the brief's starter, kept verbatim in behaviour.
// The room passes canonical room-local objects from its registry and runs these synchronously
// inside its interaction handler, so no two claims can interleave.
import type { Species } from "../shared/constants";
import { CLAIM_RANGE, DROPPED_AVAILABLE_MS, DROPPED_EXPIRE_MS, SPECIES_DEF } from "../shared/constants";
import { canReachPoint, findDropSpot } from "../shared/map";

export type Runner = {
  id: string; x: number; z: number; carrying: string | null; stunnedUntil: number;
};
export type Egg = {
  id: string; x: number; z: number; state: "nest" | "ground" | "held";
  owner: string | null; availableAt: number;
};

export function claimEgg(
  runner: Runner, egg: Egg, now: number,
  canReach: (runner: Runner, egg: Egg) => boolean
): boolean {
  if (runner.carrying !== null || runner.stunnedUntil > now) return false;
  if (egg.state === "held" || egg.owner !== null || now < egg.availableAt) return false;
  if (Math.hypot(runner.x - egg.x, runner.z - egg.z) > 1.8) return false;
  if (!canReach(runner, egg)) return false;
  egg.state = "held";
  egg.owner = runner.id;
  runner.carrying = egg.id;
  return true;
}
// keep the literal 1.8 above in sync with the shared constant
if (CLAIM_RANGE !== 1.8) throw new Error("CLAIM_RANGE drifted from claimEgg");

/** Shared static collision geometry: nothing solid between runner and egg. */
export const canReachStatic = (runner: Runner, egg: Egg) => canReachPoint(runner.x, runner.z, egg.x, egg.z);

export interface EggRecord extends Egg {
  species: Species;
  nestId: string | null; // nest that produced this instance (null for marked event eggs)
  marked: boolean;
  expiresAt: number; // ground / marked eggs expire; Infinity otherwise
}

export interface NestState { id: string; species: Species; x: number; z: number; eggId: string | null; respawnAt: number }

export interface SlotState { eggId: string; species: Species; marked: boolean; hatchAt: number; hatched: boolean; nextIncomeAt: number }

export interface PenState {
  index: number;
  ownerId: string | null;
  capacity: number;
  slots: (SlotState | null)[];
}

let instanceCounter = 0;
export function newEggId(species: Species, rand: () => string): string {
  instanceCounter = (instanceCounter + 1) % 1e9;
  return `${species}-${instanceCounter.toString(36)}-${rand()}`;
}

export type ClaimOutcome = { ok: true; fromNest: NestState | null; marked: boolean } | { ok: false; reason: string };

/**
 * Claim transition with nest bookkeeping. The respawn timer is scheduled only when the
 * pre-claim state was "nest"; picking up a ground egg never schedules another spawn.
 */
export function claimWithNest(
  runner: Runner, egg: EggRecord, now: number, nests: Map<string, NestState>,
): ClaimOutcome {
  const preState = egg.state;
  if (!claimEgg(runner, egg, now, canReachStatic)) return { ok: false, reason: "cannot_claim" };
  egg.expiresAt = Infinity;
  let fromNest: NestState | null = null;
  if (preState === "nest" && egg.nestId) {
    const nest = nests.get(egg.nestId);
    if (nest && nest.eggId === egg.id) {
      nest.eggId = null; // empty for everyone the instant it is taken
      nest.respawnAt = now + SPECIES_DEF[nest.species].respawnMs; // independent of the carried instance
      fromNest = nest;
    }
  }
  return { ok: true, fromNest, marked: egg.marked };
}

/** Drop a held egg on reachable ground near the runner. Returns false if nothing was carried. */
export function dropCarried(runner: Runner, eggs: Map<string, EggRecord>, now: number): EggRecord | null {
  if (runner.carrying === null) return null;
  const egg = eggs.get(runner.carrying);
  runner.carrying = null;
  if (!egg || egg.state !== "held" || egg.owner !== runner.id) return null;
  const spot = findDropSpot(runner.x + 0.6, runner.z, runner.x, runner.z);
  egg.x = spot.x; egg.z = spot.z;
  egg.state = "ground";
  egg.owner = null;
  egg.availableAt = now + DROPPED_AVAILABLE_MS;
  egg.expiresAt = now + DROPPED_EXPIRE_MS;
  return egg;
}

export type DepositOutcome = { ok: true; slot: number } | { ok: false; reason: string; offerRelease?: boolean };

/**
 * Deposit consumes the matching held egg id and reserves one incubator slot exactly once.
 * A second identical request fails because the runner no longer carries that id.
 */
export function depositEgg(
  runner: Runner, eggId: string, pen: PenState, eggs: Map<string, EggRecord>, now: number, hatchMs: (s: Species) => number,
): DepositOutcome {
  if (typeof eggId !== "string" || runner.carrying !== eggId) return { ok: false, reason: "not_carrying" };
  const egg = eggs.get(eggId);
  if (!egg || egg.state !== "held" || egg.owner !== runner.id) return { ok: false, reason: "not_carrying" };
  if (pen.ownerId !== runner.id) return { ok: false, reason: "not_your_pen" };
  let free = -1;
  for (let i = 0; i < pen.capacity; i++) if (!pen.slots[i]) { free = i; break; }
  if (free < 0) return { ok: false, reason: "pen_full", offerRelease: true };
  pen.slots[free] = {
    eggId, species: egg.species, marked: egg.marked,
    hatchAt: now + hatchMs(egg.species), hatched: false, nextIncomeAt: Infinity,
  };
  eggs.delete(eggId);
  runner.carrying = null;
  return { ok: true, slot: free };
}
