// Network protocol shared by client and server.
import type { Species } from "./constants";

export type GuardianStateName = "patrol" | "dip" | "notice" | "warn" | "chase" | "search" | "return";

export interface PlayerSnap {
  id: string; n: string; c: string; pen: number;
  x: number; z: number; yw: number;
  st: number; ss: number; // stamina, seconds since sprint
  cs: Species | null; ce: string | null; cm: boolean; // carried species / egg id / marked
  f: number; // flags: 1 sprint, 2 crouch, 4 stunned, 8 training, 16 connected, 32 moving, 64 immune
  seq: number; // last processed input sequence
  coins: number; tl: number; // train level
  tu: number; // training ends at (server ms) or 0
}
export const F_SPRINT = 1, F_CROUCH = 2, F_STUN = 4, F_TRAIN = 8, F_CONN = 16, F_MOVE = 32, F_IMMUNE = 64;

export interface GuardianSnap { id: string; sp: Species; x: number; z: number; yw: number; s: GuardianStateName; tg: string | null }
export interface EggSnap { id: string; sp: Species; x: number; z: number; s: "nest" | "ground" | "held"; o: string | null; m: boolean; av: number; ex: number }
export interface SlotSnap { sp: Species; m: boolean; h: number /* hatch at, server ms */; b: boolean /* bird hatched */ }
export interface PenSnap { i: number; o: string | null; on: string | null; cap: number; sl: (SlotSnap | null)[]; res: number /* reserved until (owner offline) */ }
export interface MarkedSnap { next: number; egg: string | null; until: number; x: number; z: number; sp: Species | null }

export interface Snapshot {
  t: number; // server time ms
  tick: number;
  p: PlayerSnap[];
  g: GuardianSnap[];
  e: EggSnap[];
  pens: PenSnap[];
  mk: MarkedSnap;
}

export type GameEvent =
  | { type: "alarm"; species: Species; x: number; z: number; by: string }
  | { type: "notice"; guardian: string; target: string }
  | { type: "warn"; guardian: string; target: string; species: Species }
  | { type: "catch"; guardian: string; target: string; x: number; z: number }
  | { type: "drop"; egg: string; x: number; z: number; by: string; reason: "catch" | "disconnect" | "release" }
  | { type: "claim"; egg: string; by: string; species: Species }
  | { type: "deposit"; by: string; pen: number; species: Species }
  | { type: "hatch"; by: string; pen: number; species: Species; marked: boolean }
  | { type: "income"; to: string; amount: number }
  | { type: "train-done"; by: string; level: number }
  | { type: "marked-spawn"; egg: string; x: number; z: number; species: Species; until: number }
  | { type: "join"; id: string; name: string }
  | { type: "leave"; id: string; name: string; reserved: boolean }
  | { type: "release-seat"; id: string; name: string };

export type ActionReq =
  | { type: "claim"; egg: string }
  | { type: "deposit"; egg: string }
  | { type: "train" }
  | { type: "upgrade" }
  | { type: "release"; slot: number; confirm: boolean };

export interface ActionRes { ok: boolean; reason?: string; offerRelease?: boolean; data?: Record<string, unknown> }

export interface JoinRes {
  ok: boolean;
  reason?: "not_found" | "room_full" | "bad_request" | "rate_limited" | "server_full";
  roomId?: string; seatId?: string; token?: string; reconnected?: boolean; serverTime?: number;
}
