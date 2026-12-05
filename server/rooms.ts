// Room registry + Socket.IO wiring. Every broadcast goes to io.to(roomId) so state never leaks across rooms.
import type { Server, Socket } from "socket.io";
import { RECONNECT_GRACE_MS } from "../shared/constants";
import { MAP } from "../shared/map";
import type { JoinRes } from "../shared/protocol";
import { Room, RoomOptions, newSlug } from "./room";

const MAX_ROOMS = 500;
const SLUG_RE = /^[A-Za-z0-9_-]{8,32}$/;

export class RoomManager {
  rooms = new Map<string, Room>();
  private timer: NodeJS.Timeout | null = null;

  constructor(private io: Server, private roomOpts: RoomOptions = {}, private debug = false) {
    io.on("connection", (s) => this.wire(s));
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tickAll(), 10);
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }

  tickAll() {
    for (const [id, room] of this.rooms) {
      room.update();
      const now = room.now();
      if (room.isDead() || (room.connectedCount === 0 && room.emptySince !== null && now - room.emptySince > RECONNECT_GRACE_MS + 5000)) {
        this.rooms.delete(id);
      }
    }
  }

  createRoom(opts: RoomOptions = {}): Room {
    let id = newSlug();
    while (this.rooms.has(id)) id = newSlug();
    const room = new Room(id, { ...this.roomOpts, ...opts });
    room.onEvent = (ev) => this.io.to(id).emit("ev", ev);
    room.onSnapshot = (snap) => this.io.to(id).emit("snap", snap);
    this.rooms.set(id, room);
    return room;
  }

  private attach(socket: Socket, room: Room, seatId: string) {
    // a reconnect token replaces any stale socket still holding the seat
    const player = room.players.get(seatId)!;
    if (player.socketId && player.socketId !== socket.id) {
      const old = this.io.sockets.sockets.get(player.socketId);
      if (old) { old.data.seatId = null; old.emit("kicked", { reason: "replaced" }); old.disconnect(true); }
    }
    player.socketId = socket.id;
    socket.data.roomId = room.id;
    socket.data.seatId = seatId;
    socket.join(room.id);
    socket.emit("snap", room.snapshot());
  }

  private wire(socket: Socket) {
    let lastCreate = 0;
    const ackFn = (ack: unknown) => (typeof ack === "function" ? (ack as (r: unknown) => void) : () => {});

    socket.on("create", (msg: unknown, ack: unknown) => {
      const reply = ackFn(ack);
      if (socket.data.roomId) return reply({ ok: false, reason: "bad_request" } satisfies JoinRes);
      const now = Date.now();
      if (now - lastCreate < 2000) return reply({ ok: false, reason: "rate_limited" } satisfies JoinRes);
      if (this.rooms.size >= MAX_ROOMS) return reply({ ok: false, reason: "server_full" } satisfies JoinRes);
      lastCreate = now;
      const room = this.createRoom();
      const { res, player } = room.join((msg as { name?: unknown })?.name);
      if (player) this.attach(socket, room, player.id);
      reply(res);
    });

    socket.on("join", (msg: unknown, ack: unknown) => {
      const reply = ackFn(ack);
      const m = (msg ?? {}) as { roomId?: unknown; name?: unknown; seatId?: unknown; token?: unknown };
      if (socket.data.roomId) return reply({ ok: false, reason: "bad_request" } satisfies JoinRes);
      if (typeof m.roomId !== "string" || !SLUG_RE.test(m.roomId)) return reply({ ok: false, reason: "not_found" } satisfies JoinRes);
      const room = this.rooms.get(m.roomId);
      if (!room) return reply({ ok: false, reason: "not_found" } satisfies JoinRes);
      const { res, player } = room.join(m.name, { seatId: m.seatId, token: m.token });
      if (player) this.attach(socket, room, player.id);
      reply(res);
    });

    socket.on("input", (msg: unknown) => {
      const room = this.rooms.get(socket.data.roomId);
      if (room && socket.data.seatId) room.handleInput(socket.data.seatId, msg);
    });

    socket.on("action", (msg: unknown, ack: unknown) => {
      const reply = ackFn(ack);
      const room = this.rooms.get(socket.data.roomId);
      if (!room || !socket.data.seatId) return reply({ ok: false, reason: "no_seat" });
      reply(room.handleAction(socket.data.seatId, msg)); // synchronous transition in the room's handler
    });

    socket.on("leave", () => this.leave(socket));
    socket.on("disconnect", () => this.leave(socket));

    if (this.debug) {
      socket.on("debug", (msg: unknown) => {
        const room = this.rooms.get(socket.data.roomId);
        const seat = socket.data.seatId as string | undefined;
        if (!room || !seat) return;
        const p = room.players.get(seat);
        const m = (msg ?? {}) as Record<string, unknown>;
        if (!p) return;
        if (m.cmd === "teleport" && typeof m.x === "number" && typeof m.z === "number") { p.x = m.x; p.z = m.z; p.queue = []; }
        if (m.cmd === "coins" && typeof m.n === "number") p.wallet.coins += m.n;
        if (m.cmd === "fill") {
          const pen = room.pens[p.penIndex];
          pen.capacity = 6;
          const sp = ["goose", "turkey", "ostrich", "goose", "turkey", "goose"] as const;
          for (let i = 0; i < 6; i++) pen.slots[i] = { eggId: `dbg${i}`, species: sp[i], marked: i === 2, hatchAt: room.now() - 1000, hatched: i < 5, nextIncomeAt: room.now() + 10000 };
          if (!pen.slots[5]!.hatched) pen.slots[5]!.hatchAt = room.now() + 60000;
        }
        if (m.cmd === "warn") {
          for (const g of room.guardians) { g.state = "warn"; g.stateUntil = room.now() + 600000; g.targetId = seat; }
        }
        if (m.cmd === "marked") room.spawnMarked(room.now());
        if (m.cmd === "guardian" && typeof m.id === "string" && typeof m.x === "number" && typeof m.z === "number") {
          const g = room.guardians.find((gg) => gg.id === m.id);
          if (g) { g.x = m.x; g.z = m.z; if (typeof m.yaw === "number") g.yaw = m.yaw; }
        }
      });
    }
  }

  private leave(socket: Socket) {
    const room = this.rooms.get(socket.data.roomId);
    const seat = socket.data.seatId as string | null;
    socket.data.seatId = null;
    if (room) socket.leave(room.id);
    socket.data.roomId = null;
    if (room && seat) {
      const p = room.players.get(seat);
      if (p && p.socketId === socket.id) room.disconnect(seat);
    }
  }
}

export { MAP };
