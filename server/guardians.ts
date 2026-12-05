// Guardian AI: patrol -> (dip) -> notice -> warn (0.9 s) -> chase -> search last known point (3 s) -> return.
import {
  CATCH_DIST, CROUCH_SIGHT_MULT, GRAVEL_NOISE_RANGE, GUARDIAN_MAX_Z, LOSE_SIGHT_MS, NOTICE_MS, RETARGET_MARGIN,
  SAFE_Z, SEARCH_MS, SIGHT_CONE_DEG, SPECIES_DEF, Species, WARN_MS,
} from "../shared/constants";
import { GuardianHome, MAP, hasLineOfSight, pushOutCircle, terrainAt } from "../shared/map";
import type { GuardianStateName } from "../shared/protocol";

export interface Guardian {
  id: string; species: Species;
  homeX: number; homeZ: number; homeR: number;
  x: number; z: number; yaw: number;
  state: GuardianStateName; stateUntil: number;
  targetId: string | null; lastSeenAt: number;
  lastKnownX: number; lastKnownZ: number;
  patrolX: number; patrolZ: number;
  nextDipAt: number; cooldownUntil: number;
}

export interface GuardianTarget {
  id: string; x: number; z: number;
  crouching: boolean; sprinting: boolean; immuneUntil: number; stunnedUntil: number; connected: boolean;
}

export interface GuardianHooks {
  onNotice(g: Guardian, targetId: string): void;
  onWarn(g: Guardian, targetId: string): void;
  onCatch(g: Guardian, target: GuardianTarget): void;
}

export function createGuardian(home: GuardianHome, rnd: () => number, now: number): Guardian {
  return {
    id: home.id, species: home.species, homeX: home.x, homeZ: home.z, homeR: home.r,
    x: home.x, z: home.z, yaw: rnd() * Math.PI * 2,
    state: "patrol", stateUntil: 0, targetId: null, lastSeenAt: 0,
    lastKnownX: home.x, lastKnownZ: home.z, patrolX: home.x, patrolZ: home.z,
    nextDipAt: now + 2000 + rnd() * 3000, cooldownUntil: 0,
  };
}

const HALF_CONE = ((SIGHT_CONE_DEG / 2) * Math.PI) / 180;

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Can guardian perceive the target right now (sight cone + occlusion, or gravel sprint noise)? */
export function perceives(g: Guardian, t: GuardianTarget, now: number, wide = false): boolean {
  if (!t.connected || t.immuneUntil > now || t.z >= SAFE_Z) return false;
  const def = SPECIES_DEF[g.species];
  const dx = t.x - g.x, dz = t.z - g.z;
  const d = Math.hypot(dx, dz);
  // Gravel sprint noise: heard within 7 m regardless of facing or head position.
  if (t.sprinting && d <= GRAVEL_NOISE_RANGE && terrainAt(t.x, t.z) === "gravel") return true;
  if (g.state === "dip") return false; // head down: not looking
  const range = def.sightRange * (t.crouching ? CROUCH_SIGHT_MULT : 1);
  if (d > range) return false;
  if (d > 1.2) {
    const ang = Math.atan2(dx, dz);
    if (!wide && Math.abs(angleDiff(ang, g.yaw)) > HALF_CONE) return false;
  }
  return hasLineOfSight(g.x, g.z, t.x, t.z); // recheck occlusion every evaluation
}

function moveToward(g: Guardian, tx: number, tz: number, speed: number, dt: number) {
  const dx = tx - g.x, dz = tz - g.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const step = Math.min(d, speed * dt);
  const r = SPECIES_DEF[g.species].bodyRadius;
  let nx = g.x + (dx / d) * step, nz = g.z + (dz / d) * step;
  [nx, nz] = pushOutCircle(nx, nz, r, MAP.solids);
  nz = Math.min(nz, GUARDIAN_MAX_Z); // never cross the blue-gate safe boundary
  g.x = nx; g.z = nz;
  turnToward(g, Math.atan2(dx, dz), dt * 8);
  return d - step < 0.1;
}

function turnToward(g: Guardian, target: number, maxStep: number) {
  const d = angleDiff(target, g.yaw);
  g.yaw += Math.max(-maxStep, Math.min(maxStep, d));
}

function setState(g: Guardian, s: GuardianStateName, now: number, dur = 0) {
  g.state = s;
  g.stateUntil = now + dur;
}

function pickPatrolPoint(g: Guardian, rnd: () => number) {
  for (let i = 0; i < 8; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * g.homeR;
    const x = g.homeX + Math.cos(a) * r, z = Math.min(GUARDIAN_MAX_Z, g.homeZ + Math.sin(a) * r);
    if (terrainAt(x, z) !== "water" || g.species === "goose") { g.patrolX = x; g.patrolZ = z; return; }
  }
  g.patrolX = g.homeX; g.patrolZ = g.homeZ;
}

/** Alarm from a taken egg: the bird stops dipping and looks toward the nest. */
export function alarmGuardian(g: Guardian, x: number, z: number, now: number) {
  if (g.state === "chase" || g.state === "warn" || g.state === "notice") return;
  g.lastKnownX = x; g.lastKnownZ = z;
  g.yaw = Math.atan2(x - g.x, z - g.z);
  setState(g, "search", now, SEARCH_MS);
}

export function stepGuardian(
  g: Guardian, targets: GuardianTarget[], now: number, dt: number, rnd: () => number, hooks: GuardianHooks,
) {
  const def = SPECIES_DEF[g.species];
  const byId = (id: string | null) => (id ? targets.find((t) => t.id === id) : undefined);
  const distHome = Math.hypot(g.x - g.homeX, g.z - g.homeZ);

  const scan = (): GuardianTarget | null => {
    if (now < g.cooldownUntil) return null;
    let best: GuardianTarget | null = null, bd = Infinity;
    for (const t of targets) {
      if (!perceives(g, t, now)) continue;
      // only care about intruders reasonably near the home range
      if (Math.hypot(t.x - g.homeX, t.z - g.homeZ) > g.homeR + def.leash) continue;
      const d = Math.hypot(t.x - g.x, t.z - g.z);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  };

  switch (g.state) {
    case "patrol": {
      const t = scan();
      if (t) { g.targetId = t.id; g.lastKnownX = t.x; g.lastKnownZ = t.z; g.lastSeenAt = now; setState(g, "notice", now, NOTICE_MS); hooks.onNotice(g, t.id); break; }
      if (moveToward(g, g.patrolX, g.patrolZ, def.patrolSpeed, dt)) {
        if (now >= g.nextDipAt) {
          setState(g, "dip", now, 2200 + rnd() * 1800); // head down turning straw / grazing
          g.nextDipAt = now + 5000 + rnd() * 4000;
        } else pickPatrolPoint(g, rnd);
      }
      break;
    }
    case "dip": {
      const t = scan(); // only gravel noise can be perceived while dipping
      if (t) { g.targetId = t.id; g.lastKnownX = t.x; g.lastKnownZ = t.z; g.lastSeenAt = now; setState(g, "notice", now, NOTICE_MS); hooks.onNotice(g, t.id); break; }
      if (now >= g.stateUntil) { pickPatrolPoint(g, rnd); setState(g, "patrol", now); }
      break;
    }
    case "notice":
    case "warn": {
      const t = byId(g.targetId);
      if (t) {
        turnToward(g, Math.atan2(t.x - g.x, t.z - g.z), dt * 10);
        if (perceives(g, t, now, true)) { g.lastKnownX = t.x; g.lastKnownZ = t.z; g.lastSeenAt = now; }
      }
      if (!t || t.z >= SAFE_Z || t.immuneUntil > now) { setState(g, "search", now, SEARCH_MS); g.targetId = null; break; }
      if (now >= g.stateUntil) {
        if (g.state === "notice") { setState(g, "warn", now, WARN_MS); hooks.onWarn(g, t.id); }
        else setState(g, "chase", now);
      }
      break;
    }
    case "chase": {
      let t = byId(g.targetId);
      // hysteresis: switch only to a visible target that is clearly closer
      if (t) {
        const dCur = Math.hypot(t.x - g.x, t.z - g.z);
        for (const o of targets) {
          if (o.id === t.id || !perceives(g, o, now)) continue;
          if (Math.hypot(o.x - g.x, o.z - g.z) < dCur - RETARGET_MARGIN) { t = o; g.targetId = o.id; break; }
        }
      }
      if (!t || t.z >= SAFE_Z || t.immuneUntil > now || !t.connected) { g.targetId = null; setState(g, "search", now, SEARCH_MS); break; }
      const d = Math.hypot(t.x - g.x, t.z - g.z);
      if (d < 2.0 || perceives(g, t, now, true)) { g.lastKnownX = t.x; g.lastKnownZ = t.z; g.lastSeenAt = now; }
      if (now - g.lastSeenAt > LOSE_SIGHT_MS) { g.targetId = null; setState(g, "search", now, SEARCH_MS); break; }
      if (distHome > g.homeR + def.leash) { g.targetId = null; setState(g, "return", now); break; }
      if (d <= CATCH_DIST && t.stunnedUntil <= now) {
        hooks.onCatch(g, t);
        g.targetId = null; g.cooldownUntil = now + 1500;
        setState(g, "return", now);
        break;
      }
      moveToward(g, g.lastKnownX, g.lastKnownZ, def.chaseSpeed, dt);
      break;
    }
    case "search": {
      const t = scan();
      if (t) { g.targetId = t.id; g.lastSeenAt = now; g.lastKnownX = t.x; g.lastKnownZ = t.z; setState(g, "chase", now); break; }
      const arrived = moveToward(g, g.lastKnownX, Math.min(g.lastKnownZ, GUARDIAN_MAX_Z), def.patrolSpeed * 1.8, dt);
      if (arrived) g.yaw += dt * 1.6; // look around
      if (now >= g.stateUntil) setState(g, "return", now);
      break;
    }
    case "return": {
      const t = scan();
      if (t && distHome < g.homeR + 2) { g.targetId = t.id; g.lastSeenAt = now; g.lastKnownX = t.x; g.lastKnownZ = t.z; setState(g, "notice", now, NOTICE_MS); hooks.onNotice(g, t.id); break; }
      if (moveToward(g, g.homeX, g.homeZ, def.patrolSpeed * 1.4, dt) || distHome < g.homeR * 0.5) {
        pickPatrolPoint(g, rnd);
        setState(g, "patrol", now);
      }
      break;
    }
  }
}
