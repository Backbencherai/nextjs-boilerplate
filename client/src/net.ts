// Socket.IO client: create/join with per-seat reconnect tokens, inputs, acknowledged actions.
import { io, Socket } from "socket.io-client";
import type { ActionReq, ActionRes, GameEvent, JoinRes, Snapshot } from "../../shared/protocol";

export interface SeatAuth { roomId: string; seatId: string; token: string }

const key = (roomId: string) => `nestrun:seat:${roomId}`;
export function loadSeat(roomId: string): SeatAuth | null {
  try { const v = JSON.parse(localStorage.getItem(key(roomId)) || "null"); return v && v.seatId && v.token ? v : null; } catch { return null; }
}
function saveSeat(a: SeatAuth) { try { localStorage.setItem(key(a.roomId), JSON.stringify(a)); } catch { /* private mode */ } }
export function forgetSeat(roomId: string) { try { localStorage.removeItem(key(roomId)); } catch { /* ignore */ } }

export class Net {
  socket: Socket;
  seat: SeatAuth | null = null;
  name = "";
  onSnap: (s: Snapshot) => void = () => {};
  onEvent: (e: GameEvent) => void = () => {};
  onStatus: (s: "connected" | "reconnecting" | "lost" | "rejoined" | "kicked", detail?: string) => void = () => {};
  private everJoined = false;

  constructor() {
    this.socket = io({ transports: ["websocket", "polling"], reconnection: true, reconnectionDelay: 800, reconnectionDelayMax: 4000, timeout: 8000 });
    this.socket.on("snap", (s: Snapshot) => this.onSnap(s));
    this.socket.on("ev", (e: GameEvent) => this.onEvent(e));
    this.socket.on("kicked", () => this.onStatus("kicked"));
    this.socket.on("disconnect", (reason) => { if (this.everJoined) this.onStatus(reason === "io client disconnect" ? "lost" : "reconnecting", reason); });
    this.socket.on("connect", async () => {
      if (!this.everJoined || !this.seat) { this.onStatus("connected"); return; }
      const res = await this.join(this.seat.roomId, this.name);
      if (res.ok) this.onStatus("rejoined");
      else this.onStatus("lost", res.reason);
    });
  }

  private ack<T>(ev: string, msg: unknown, timeout = 6000): Promise<T> {
    return new Promise((resolve, reject) => {
      this.socket.timeout(timeout).emit(ev, msg, (err: Error | null, res: T) => (err ? reject(err) : resolve(res)));
    });
  }

  async create(name: string): Promise<JoinRes> {
    this.name = name;
    const res = await this.ack<JoinRes>("create", { name });
    this.accept(res);
    return res;
  }

  async join(roomId: string, name: string): Promise<JoinRes> {
    this.name = name;
    const saved = loadSeat(roomId);
    const res = await this.ack<JoinRes>("join", { roomId, name, seatId: saved?.seatId, token: saved?.token });
    this.accept(res);
    return res;
  }

  private accept(res: JoinRes) {
    if (res.ok && res.roomId && res.seatId && res.token) {
      this.seat = { roomId: res.roomId, seatId: res.seatId, token: res.token };
      saveSeat(this.seat);
      this.everJoined = true;
    }
  }

  sendInput(seq: number, dx: number, dz: number, sprint: boolean, crouch: boolean) {
    if (!this.socket.connected) return;
    this.socket.volatile.emit("input", { s: seq, x: Math.round(dx * 1000) / 1000, z: Math.round(dz * 1000) / 1000, sp: sprint ? 1 : 0, cr: crouch ? 1 : 0 });
  }

  action(req: ActionReq): Promise<ActionRes> {
    return this.ack<ActionRes>("action", req, 5000).catch(() => ({ ok: false, reason: "timeout" }));
  }

  debug(msg: Record<string, unknown>) { this.socket.emit("debug", msg); }

  leave() {
    if (this.seat) forgetSeat(this.seat.roomId);
    this.socket.emit("leave");
    this.everJoined = false;
    this.seat = null;
  }
}
