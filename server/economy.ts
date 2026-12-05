// Economy: hatching, income ticks, treadmill training and pen expansion (private-room session progress).
import {
  INCOME_PERIOD_MS, PEN_MAX_SLOTS, SLOT_UPGRADE_COSTS, SPECIES_DEF, TRAIN_COSTS, TRAIN_MAX_LEVEL, TRAIN_SESSION_MS,
} from "../shared/constants";
import type { PenState, SlotState } from "./eggs";

export interface Wallet { coins: number; trainLevel: number; trainingUntil: number }

export function trainCost(level: number): number | null {
  if (level >= TRAIN_MAX_LEVEL) return null;
  return TRAIN_COSTS[level];
}

export function upgradeCost(capacity: number): number | null {
  if (capacity >= PEN_MAX_SLOTS) return null;
  return SLOT_UPGRADE_COSTS[capacity - 3];
}

export type EconResult = { ok: true; cost: number } | { ok: false; reason: string };

export function startTraining(w: Wallet, now: number): EconResult {
  if (w.trainingUntil > now) return { ok: false, reason: "already_training" };
  const cost = trainCost(w.trainLevel);
  if (cost === null) return { ok: false, reason: "max_level" };
  if (w.coins < cost) return { ok: false, reason: "not_enough_coins" };
  w.coins -= cost;
  w.trainingUntil = now + TRAIN_SESSION_MS;
  return { ok: true, cost };
}

export function upgradePen(w: Wallet, pen: PenState): EconResult {
  const cost = upgradeCost(pen.capacity);
  if (cost === null) return { ok: false, reason: "max_slots" };
  if (w.coins < cost) return { ok: false, reason: "not_enough_coins" };
  w.coins -= cost;
  pen.capacity += 1;
  return { ok: true, cost };
}

export interface EconHooks { onHatch(slot: SlotState): void; onIncome(amount: number): void }

/** Advance hatching and income for one pen from server time. */
export function stepPen(pen: PenState, w: Wallet, now: number, hooks: EconHooks) {
  for (const slot of pen.slots) {
    if (!slot) continue;
    if (!slot.hatched && now >= slot.hatchAt) {
      slot.hatched = true;
      slot.nextIncomeAt = slot.hatchAt + INCOME_PERIOD_MS;
      hooks.onHatch(slot);
    }
    let guard = 0;
    while (slot.hatched && now >= slot.nextIncomeAt && guard++ < 10) {
      const amount = SPECIES_DEF[slot.species].income * (slot.marked ? 2 : 1);
      w.coins += amount;
      slot.nextIncomeAt += INCOME_PERIOD_MS;
      hooks.onIncome(amount);
    }
  }
}
