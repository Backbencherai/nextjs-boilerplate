// Deterministic player movement shared by the server simulation and client prediction.
import {
  CARRY_MULT, CROUCH_SPEED, PLAYER_RADIUS, SPRINT_SPEED, STAMINA_DRAIN, STAMINA_MAX, STAMINA_REGEN,
  STAMINA_REGEN_DELAY, TRAIN_STEP, WALK_SPEED, WATER_MULT,
} from "./constants";
import { MAP, pushOutCircle, terrainAt } from "./map";

export interface MoveInput { dx: number; dz: number; sprint: boolean; crouch: boolean }
export interface MotionState { x: number; z: number; stamina: number; sinceSprint: number; yaw: number; moving: boolean; sprinting: boolean }
export interface MotionMods { carrying: boolean; frozen: boolean; trainLevel: number }

export const ZERO_INPUT: MoveInput = { dx: 0, dz: 0, sprint: false, crouch: false };

/** Clamp untrusted input: finite numbers, unit length max, booleans only. Returns null for garbage. */
export function sanitizeInput(raw: unknown): (MoveInput & { seq: number }) | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const seq = r.s;
  if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 0 || seq > 2 ** 31) return null;
  let dx = typeof r.x === "number" && Number.isFinite(r.x) ? r.x : 0;
  let dz = typeof r.z === "number" && Number.isFinite(r.z) ? r.z : 0;
  const len = Math.hypot(dx, dz);
  if (len > 1) { dx /= len; dz /= len; }
  if (len < 0.05) { dx = 0; dz = 0; }
  return { seq, dx, dz, sprint: r.sp === true || r.sp === 1, crouch: r.cr === true || r.cr === 1 };
}

export function speedFor(input: MoveInput, st: MotionState, mods: MotionMods): { speed: number; sprinting: boolean } {
  if (mods.frozen) return { speed: 0, sprinting: false };
  const moving = input.dx !== 0 || input.dz !== 0;
  let speed = WALK_SPEED;
  let sprinting = false;
  if (input.crouch) speed = CROUCH_SPEED;
  else if (input.sprint && moving && st.stamina > 0) {
    speed = SPRINT_SPEED + Math.min(4, mods.trainLevel) * TRAIN_STEP;
    sprinting = true;
  }
  if (mods.carrying) speed *= CARRY_MULT;
  const t = terrainAt(st.x, st.z);
  if (t === "water" || t === "ford") speed *= WATER_MULT;
  return { speed, sprinting };
}

/** Advance one fixed step. Mutates and returns `st`. */
export function stepMotion(st: MotionState, input: MoveInput, dt: number, mods: MotionMods): MotionState {
  const { speed, sprinting } = speedFor(input, st, mods);
  const moving = speed > 0 && (input.dx !== 0 || input.dz !== 0);
  if (sprinting) {
    st.stamina = Math.max(0, st.stamina - STAMINA_DRAIN * dt);
    st.sinceSprint = 0;
  } else {
    st.sinceSprint += dt;
    if (st.sinceSprint >= STAMINA_REGEN_DELAY) st.stamina = Math.min(STAMINA_MAX, st.stamina + STAMINA_REGEN * dt);
  }
  if (moving) {
    const total = speed * dt;
    const sub = Math.max(1, Math.ceil(total / 0.2));
    for (let i = 0; i < sub; i++) {
      const nx = st.x + (input.dx * total) / sub;
      const nz = st.z + (input.dz * total) / sub;
      [st.x, st.z] = pushOutCircle(nx, nz, PLAYER_RADIUS, MAP.solids);
    }
    st.yaw = Math.atan2(input.dx, input.dz);
  }
  st.x = Math.round(st.x * 1e4) / 1e4;
  st.z = Math.round(st.z * 1e4) / 1e4;
  st.stamina = Math.round(st.stamina * 1e3) / 1e3;
  st.moving = moving;
  st.sprinting = sprinting && moving;
  return st;
}
