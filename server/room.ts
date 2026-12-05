// One private room: authoritative 20 Hz simulation, isolated state, seats with reconnect tokens.
import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  ACTION_COOLDOWN_MS, ALARM_RADIUS, IMMUNITY_MS, INPUT_MAX_PER_SEC, INPUT_QUEUE_MAX, INPUT_STALE_MS,
  MARKED_PERIOD_MS, MARKED_VISIBLE_MS, MAX_CATCHUP_STEPS, MAX_PLAYERS, PEN_BASE_SLOTS, PEN_MAX_SLOTS,
  RECONNECT_GRACE_MS, SEAT_COLORS, SNAPSHOT_EVERY_TICKS, SPECIES, SPECIES_DEF, STAMINA_MAX, STUMBLE_MS,
  Species, TICK_DT, TICK_MS,
} from "../shared/constants";
import { MAP, mulberry32, onTreadmill, penZoneContains } from "../shared/map";
import { MoveInput, MotionState, ZERO_INPUT, sanitizeInput, stepMotion } from "../shared/movement";
import type {
  ActionReq, ActionRes, EggSnap, GameEvent, GuardianSnap, JoinRes, MarkedSnap, PenSnap, PlayerSnap, Snapshot,
} from "../shared/protocol";
import { F_CONN, F_CROUCH, F_IMMUNE, F_MOVE, F_SPRINT, F_STUN, F_TRAIN } from "../shared/protocol";
import { EconHooks, Wallet, startTraining, stepPen, upgradePen } from "./economy";
import {
  EggRecord, NestState, PenState, Runner, claimWithNest, depositEgg, dropCarried, newEggId,
} from "./eggs";
import { Guardian, GuardianTarget, alarmGuardian, createGuardian, stepGuardian } from "./guardians";

export interface Player extends Runner, MotionState {
  id: string; name: string; color: string; penIndex: number; token: string;
  connected: boolean; reservedUntil: number; socketId: string | null;
  queue: (MoveInput & { seq: number })[]; lastRecvSeq: number; lastSeq: number; lastInputAt: number;
  rateStart: number; rateCount: number;
  crouching: boolean; immuneUntil: number; lastActionAt: number;
  wallet: Wallet;
}

export interface RoomOptions { now?: () => number; seed?: number; guardians?: boolean; markedEvents?: boolean }

const randHex = (n = 4) => randomBytes(n).toString("hex");
export const newSlug = () => randomBytes(9).toString("base64url");

export class Room {
  readonly id: string;
  readonly createdAt: number;
  readonly now: () => number;
  tick = 0;
  simTime: number; // server time of the last simulated step
  players = new Map<string, Player>();
  eggs = new Map<string, EggRecord>();
  nests = new Map<string, NestState>();
  pens: PenState[];
  guardians: Guardian[] = [];
  marked: { next: number; eggId: string | null };
  emptySince: number | null = null;
  onEvent: (ev: GameEvent) => void = () => {};
  onSnapshot: (s: Snapshot) => void = () => {};
  private rnd: () => number;
  private opts: Required<Omit<RoomOptions, "now" | "seed">>;

  constructor(id: string, opts: RoomOptions = {}) {
    this.id = id;
    this.now = opts.now ?? (() => Date.now());
    this.opts = { guardians: opts.guardians ?? true, markedEvents: opts.markedEvents ?? true };
    this.rnd = mulberry32(opts.seed ?? (randomBytes(4).readUInt32LE(0)));
    const now = this.now();
    this.createdAt = now;
    this.simTime = now;
    this.pens = MAP.pens.map((p) => ({ index: p.index, ownerId: null, capacity: PEN_BASE_SLOTS, slots: Array(PEN_MAX_SLOTS).fill(null) }));
    for (const n of MAP.nests) {
      const nest: NestState = { ...n, eggId: null, respawnAt: 0 };
      this.nests.set(n.id, nest);
      this.spawnNestEgg(nest, now); // dispersed eggs ready immediately
    }
    if (this.opts.guardians) for (const h of MAP.guardianHomes) this.guardians.push(createGuardian(h, this.rnd, now));
    this.marked = { next: now + MARKED_PERIOD_MS, eggId: null };
  }

  // ------------------------------------------------------------------ seats
  get seatCount() { return this.players.size; }
  get connectedCount() { let n = 0; for (const p of this.players.values()) if (p.connected) n++; return n; }

  join(rawName: unknown, auth?: { seatId?: unknown; token?: unknown }): { res: JoinRes; player?: Player } {
    const now = this.now();
    // reconnect with a per-seat token
    if (auth && typeof auth.seatId === "string" && typeof auth.token === "string") {
      const p = this.players.get(auth.seatId);
      if (p && safeEqual(p.token, auth.token)) {
        p.connected = true; p.reservedUntil = 0; p.queue = []; p.lastInputAt = now;
        p.lastRecvSeq = -1; p.lastSeq = -1; // a reloaded client restarts its sequence numbers
        this.emptySince = null;
        this.onEvent({ type: "join", id: p.id, name: p.name });
        return { res: { ok: true, roomId: this.id, seatId: p.id, token: p.token, reconnected: true, serverTime: now }, player: p };
      }
    }
    if (this.players.size >= MAX_PLAYERS) return { res: { ok: false, reason: "room_full" } };
    const pen = this.pens.find((pp) => pp.ownerId === null);
    if (!pen) return { res: { ok: false, reason: "room_full" } };
    const def = MAP.pens[pen.index];
    const id = `s_${randHex(5)}`;
    const usedColors = new Set([...this.players.values()].map((p) => p.color));
    const color = SEAT_COLORS.find((c) => !usedColors.has(c)) ?? SEAT_COLORS[0];
    const p: Player = {
      id, name: cleanName(rawName), color, penIndex: pen.index, token: randomBytes(18).toString("base64url"),
      connected: true, reservedUntil: 0, socketId: null,
      x: def.spawn.x, z: def.spawn.z, yaw: Math.PI, stamina: STAMINA_MAX, sinceSprint: 5, moving: false, sprinting: false,
      carrying: null, stunnedUntil: 0, immuneUntil: 0, crouching: false,
      queue: [], lastRecvSeq: -1, lastSeq: -1, lastInputAt: now, rateStart: now, rateCount: 0, lastActionAt: 0,
      wallet: { coins: 0, trainLevel: 0, trainingUntil: 0 },
    };
    pen.ownerId = id;
    this.players.set(id, p);
    this.emptySince = null;
    this.onEvent({ type: "join", id, name: p.name });
    return { res: { ok: true, roomId: this.id, seatId: id, token: p.token, reconnected: false, serverTime: now }, player: p };
  }

  /** Socket dropped: drop a carried egg once, reserve the pen for the grace period. */
  disconnect(seatId: string) {
    const p = this.players.get(seatId);
    if (!p || !p.connected) return;
    const now = this.now();
    p.connected = false;
    p.socketId = null;
    p.queue = [];
    p.reservedUntil = now + RECONNECT_GRACE_MS;
    if (p.wallet.trainingUntil > now) { /* session keeps running in server time */ }
    const dropped = dropCarried(p, this.eggs, now);
    if (dropped) this.onEvent({ type: "drop", egg: dropped.id, x: dropped.x, z: dropped.z, by: p.id, reason: "disconnect" });
    this.onEvent({ type: "leave", id: p.id, name: p.name, reserved: true });
    if (this.connectedCount === 0) this.emptySince = now;
  }

  private releaseSeat(p: Player) {
    const pen = this.pens[p.penIndex];
    pen.ownerId = null; pen.capacity = PEN_BASE_SLOTS; pen.slots = Array(PEN_MAX_SLOTS).fill(null);
    this.players.delete(p.id);
    for (const g of this.guardians) if (g.targetId === p.id) g.targetId = null;
    this.onEvent({ type: "release-seat", id: p.id, name: p.name });
  }

  /** Room can be deleted: nobody seated (all reservations lapsed). */
  isDead() { return this.players.size === 0; }

  // ------------------------------------------------------------------ input
  handleInput(seatId: string, raw: unknown): boolean {
    const p = this.players.get(seatId);
    if (!p || !p.connected) return false;
    const now = this.now();
    if (now - p.rateStart >= 1000) { p.rateStart = now; p.rateCount = 0; }
    if (++p.rateCount > INPUT_MAX_PER_SEC) return false; // input rate limit
    const inp = sanitizeInput(raw);
    if (!inp || inp.seq <= p.lastRecvSeq) return false; // malformed or duplicated
    p.lastRecvSeq = inp.seq;
    p.queue.push(inp);
    while (p.queue.length > INPUT_QUEUE_MAX) {
      const old = p.queue.shift()!; // keep the newest; old ones still count as processed
      p.lastSeq = old.seq;
    }
    p.lastInputAt = now;
    return true;
  }

  // ------------------------------------------------------------------ actions
  handleAction(seatId: string, raw: unknown): ActionRes {
    const p = this.players.get(seatId);
    if (!p || !p.connected) return { ok: false, reason: "no_seat" };
    if (!raw || typeof raw !== "object") return { ok: false, reason: "bad_request" };
    const req = raw as ActionReq;
    const now = this.now();
    if (now - p.lastActionAt < ACTION_COOLDOWN_MS) return { ok: false, reason: "cooldown" };
    p.lastActionAt = now;
    const frozen = p.stunnedUntil > now || p.wallet.trainingUntil > now;
    const pen = this.pens[p.penIndex];
    const penDef = MAP.pens[p.penIndex];
    switch (req.type) {
      case "claim": {
        if (frozen) return { ok: false, reason: "busy" };
        const egg = typeof req.egg === "string" ? this.eggs.get(req.egg) : undefined;
        if (!egg) return { ok: false, reason: "no_egg" };
        const out = claimWithNest(p, egg, now, this.nests);
        if (!out.ok) return { ok: false, reason: out.reason };
        this.onEvent({ type: "claim", egg: egg.id, by: p.id, species: egg.species });
        if (out.fromNest) {
          const n = out.fromNest;
          this.onEvent({ type: "alarm", species: n.species, x: n.x, z: n.z, by: p.id });
          for (const g of this.guardians) {
            if (g.species === n.species && Math.hypot(g.x - n.x, g.z - n.z) <= ALARM_RADIUS) alarmGuardian(g, n.x, n.z, now);
          }
        }
        return { ok: true, data: { egg: egg.id, species: egg.species, marked: egg.marked } };
      }
      case "deposit": {
        if (p.stunnedUntil > now) return { ok: false, reason: "busy" };
        const here = MAP.pens.find((d) => penZoneContains(d, p.x, p.z));
        if (!here) return { ok: false, reason: "too_far" };
        const target = this.pens[here.index];
        const out = depositEgg(p, typeof req.egg === "string" ? req.egg : "", target, this.eggs, now, (s) => SPECIES_DEF[s].hatchMs);
        if (!out.ok) return { ok: false, reason: out.reason, offerRelease: out.offerRelease };
        const slot = target.slots[out.slot]!;
        this.onEvent({ type: "deposit", by: p.id, pen: target.index, species: slot.species });
        return { ok: true, data: { slot: out.slot, hatchAt: slot.hatchAt } };
      }
      case "train": {
        if (frozen) return { ok: false, reason: "busy" };
        if (p.carrying) return { ok: false, reason: "hands_full" };
        if (!onTreadmill(penDef, p.x, p.z)) return { ok: false, reason: "not_on_treadmill" };
        const r = startTraining(p.wallet, now);
        if (!r.ok) return { ok: false, reason: r.reason };
        p.x = penDef.treadmill.x; p.z = penDef.treadmill.z; p.yaw = Math.PI; p.queue = [];
        return { ok: true, data: { cost: r.cost, until: p.wallet.trainingUntil, level: p.wallet.trainLevel + 1 } };
      }
      case "upgrade": {
        if (!penZoneContains(penDef, p.x, p.z)) return { ok: false, reason: "too_far" };
        const r = upgradePen(p.wallet, pen);
        if (!r.ok) return { ok: false, reason: r.reason };
        return { ok: true, data: { cost: r.cost, capacity: pen.capacity } };
      }
      case "release": {
        if (req.confirm !== true) return { ok: false, reason: "confirm_required" };
        if (!penZoneContains(penDef, p.x, p.z)) return { ok: false, reason: "too_far" };
        const i = req.slot;
        if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= pen.capacity || !pen.slots[i]) return { ok: false, reason: "bad_slot" };
        pen.slots[i] = null;
        return { ok: true, data: { slot: i } };
      }
      default:
        return { ok: false, reason: "bad_request" };
    }
  }

  // ------------------------------------------------------------------ simulation
  /** Run fixed steps up to real time with bounded catch-up. */
  update() {
    const now = this.now();
    let steps = 0;
    while (now - this.simTime >= TICK_MS && steps < MAX_CATCHUP_STEPS) {
      this.simTime += TICK_MS;
      this.step(this.simTime);
      steps++;
    }
    if (now - this.simTime > TICK_MS * MAX_CATCHUP_STEPS) this.simTime = now; // drop backlog
  }

  step(now = this.now()) {
    this.tick++;
    // players
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      if (p.wallet.trainingUntil && now >= p.wallet.trainingUntil) {
        p.wallet.trainingUntil = 0;
        p.wallet.trainLevel += 1;
        this.onEvent({ type: "train-done", by: p.id, level: p.wallet.trainLevel });
      }
      const frozen = p.stunnedUntil > now || p.wallet.trainingUntil > now;
      const n = p.queue.length > 3 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        let inp: MoveInput = ZERO_INPUT;
        const q = p.queue.shift();
        if (q) { inp = q; p.lastSeq = q.seq; }
        else if (now - p.lastInputAt > INPUT_STALE_MS) inp = ZERO_INPUT; // clear stale input
        p.crouching = inp.crouch;
        stepMotion(p, inp, TICK_DT, { carrying: p.carrying !== null, frozen, trainLevel: p.wallet.trainLevel });
        if (!q) break;
      }
    }
    // guardians
    if (this.guardians.length) {
      const targets: GuardianTarget[] = [];
      for (const p of this.players.values()) {
        targets.push({ id: p.id, x: p.x, z: p.z, crouching: p.crouching, sprinting: p.sprinting, immuneUntil: p.immuneUntil, stunnedUntil: p.stunnedUntil, connected: p.connected });
      }
      const hooks = {
        onNotice: (g: Guardian, t: string) => this.onEvent({ type: "notice", guardian: g.id, target: t }),
        onWarn: (g: Guardian, t: string) => this.onEvent({ type: "warn", guardian: g.id, target: t, species: g.species }),
        onCatch: (g: Guardian, t: GuardianTarget) => this.catchPlayer(g, t.id, now),
      };
      for (const g of this.guardians) stepGuardian(g, targets, now, TICK_DT, this.rnd, hooks);
    }
    // eggs: expiry, nest respawn, marked event
    for (const egg of this.eggs.values()) {
      if (egg.state !== "held" && now >= egg.expiresAt) {
        this.eggs.delete(egg.id);
        if (egg.nestId) { const n = this.nests.get(egg.nestId); if (n && n.eggId === egg.id) n.eggId = null; }
        if (this.marked.eggId === egg.id) this.marked.eggId = null;
      }
    }
    for (const n of this.nests.values()) if (n.eggId === null && n.respawnAt > 0 && now >= n.respawnAt) this.spawnNestEgg(n, now);
    if (this.opts.markedEvents && now >= this.marked.next) this.spawnMarked(now);
    if (this.marked.eggId && !this.eggs.has(this.marked.eggId)) this.marked.eggId = null;
    // economy
    for (const pen of this.pens) {
      if (!pen.ownerId) continue;
      const p = this.players.get(pen.ownerId);
      if (!p) continue;
      const hooks: EconHooks = {
        onHatch: (slot) => this.onEvent({ type: "hatch", by: p.id, pen: pen.index, species: slot.species, marked: slot.marked }),
        onIncome: (amount) => this.onEvent({ type: "income", to: p.id, amount }),
      };
      stepPen(pen, p.wallet, now, hooks);
    }
    // reservations
    for (const p of [...this.players.values()]) if (!p.connected && p.reservedUntil > 0 && now >= p.reservedUntil) this.releaseSeat(p);
    if (this.tick % SNAPSHOT_EVERY_TICKS === 0) this.onSnapshot(this.snapshot(now));
  }

  catchPlayer(g: Guardian | null, playerId: string, now: number) {
    const p = this.players.get(playerId);
    if (!p || p.immuneUntil > now) return;
    p.stunnedUntil = now + STUMBLE_MS;
    p.immuneUntil = now + IMMUNITY_MS;
    p.queue = [];
    const dropped = dropCarried(p, this.eggs, now);
    this.onEvent({ type: "catch", guardian: g?.id ?? "", target: p.id, x: p.x, z: p.z });
    if (dropped) this.onEvent({ type: "drop", egg: dropped.id, x: dropped.x, z: dropped.z, by: p.id, reason: "catch" });
  }

  private spawnNestEgg(n: NestState, now: number) {
    const id = newEggId(n.species, () => randHex(3)); // new instance id at every respawn
    this.eggs.set(id, { id, x: n.x, z: n.z, state: "nest", owner: null, availableAt: now, species: n.species, nestId: n.id, marked: false, expiresAt: Infinity });
    n.eggId = id;
    n.respawnAt = 0;
  }

  spawnMarked(now: number) {
    this.marked.next = now + MARKED_PERIOD_MS;
    if (this.marked.eggId && this.eggs.has(this.marked.eggId)) return;
    const spot = MAP.markedSpots[Math.floor(this.rnd() * MAP.markedSpots.length)];
    const species: Species = SPECIES[Math.floor(this.rnd() * SPECIES.length)];
    const id = newEggId(species, () => randHex(3));
    const until = now + MARKED_VISIBLE_MS;
    this.eggs.set(id, { id, x: spot.x, z: spot.z, state: "nest", owner: null, availableAt: now, species, nestId: null, marked: true, expiresAt: until });
    this.marked.eggId = id;
    this.onEvent({ type: "marked-spawn", egg: id, x: spot.x, z: spot.z, species, until });
  }

  // ------------------------------------------------------------------ snapshot
  snapshot(now = this.now()): Snapshot {
    const r2 = (v: number) => Math.round(v * 100) / 100;
    const p: PlayerSnap[] = [];
    for (const pl of this.players.values()) {
      const egg = pl.carrying ? this.eggs.get(pl.carrying) : undefined;
      let f = 0;
      if (pl.sprinting) f |= F_SPRINT;
      if (pl.crouching) f |= F_CROUCH;
      if (pl.stunnedUntil > now) f |= F_STUN;
      if (pl.wallet.trainingUntil > now) f |= F_TRAIN;
      if (pl.connected) f |= F_CONN;
      if (pl.moving) f |= F_MOVE;
      if (pl.immuneUntil > now) f |= F_IMMUNE;
      p.push({
        id: pl.id, n: pl.name, c: pl.color, pen: pl.penIndex, x: pl.x, z: pl.z, yw: r2(pl.yaw), st: pl.stamina, ss: Math.min(9, pl.sinceSprint),
        cs: egg ? egg.species : null, ce: pl.carrying, cm: !!egg?.marked, f, seq: pl.lastSeq,
        coins: pl.wallet.coins, tl: pl.wallet.trainLevel, tu: pl.wallet.trainingUntil,
      });
    }
    const g: GuardianSnap[] = this.guardians.map((gg) => ({ id: gg.id, sp: gg.species, x: r2(gg.x), z: r2(gg.z), yw: r2(gg.yaw), s: gg.state, tg: gg.targetId }));
    const e: EggSnap[] = [];
    for (const egg of this.eggs.values()) {
      e.push({ id: egg.id, sp: egg.species, x: r2(egg.x), z: r2(egg.z), s: egg.state, o: egg.owner, m: egg.marked, av: egg.availableAt, ex: Number.isFinite(egg.expiresAt) ? egg.expiresAt : 0 });
    }
    const pens: PenSnap[] = this.pens.map((pen) => {
      const owner = pen.ownerId ? this.players.get(pen.ownerId) : undefined;
      return {
        i: pen.index, o: pen.ownerId, on: owner?.name ?? null, cap: pen.capacity,
        sl: pen.slots.map((s) => (s ? { sp: s.species, m: s.marked, h: s.hatchAt, b: s.hatched } : null)),
        res: owner && !owner.connected ? owner.reservedUntil : 0,
      };
    });
    const mEgg = this.marked.eggId ? this.eggs.get(this.marked.eggId) : undefined;
    let mx = mEgg?.x ?? 0, mz = mEgg?.z ?? 0;
    if (mEgg?.state === "held" && mEgg.owner) { const c = this.players.get(mEgg.owner); if (c) { mx = c.x; mz = c.z; } }
    const mk: MarkedSnap = { next: this.marked.next, egg: mEgg?.id ?? null, until: mEgg && Number.isFinite(mEgg.expiresAt) ? mEgg.expiresAt : 0, x: r2(mx), z: r2(mz), sp: mEgg?.species ?? null };
    return { t: now, tick: this.tick, p, g, e, pens, mk };
  }
}

export function cleanName(raw: unknown): string {
  let s = typeof raw === "string" ? raw : "";
  s = s.replace(/[\u0000-\u001f\u007f<>&"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  return s || `Runner ${Math.floor(Math.random() * 90 + 10)}`;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
