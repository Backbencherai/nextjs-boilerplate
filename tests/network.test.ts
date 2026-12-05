import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { io as ioc, Socket } from "socket.io-client";
import { startServer, StartedServer } from "../server/index";
import { MAP } from "../shared/map";
import type { GameEvent, JoinRes, Snapshot, ActionRes } from "../shared/protocol";

let srv: StartedServer;
let url: string;
const sockets: Socket[] = [];

beforeAll(async () => {
  srv = await startServer({ port: 0, host: "127.0.0.1", roomOpts: { guardians: false, markedEvents: false }, serveClient: false });
  url = `http://127.0.0.1:${srv.port}`;
});
afterAll(async () => {
  for (const s of sockets) s.disconnect();
  await srv.close();
});

interface Client { s: Socket; snaps: Snapshot[]; events: GameEvent[]; join?: JoinRes; last(): Snapshot }

function client(): Promise<Client> {
  return new Promise((resolve) => {
    const s = ioc(url, { transports: ["websocket"], forceNew: true, reconnection: false });
    sockets.push(s);
    const c: Client = { s, snaps: [], events: [], last: () => c.snaps[c.snaps.length - 1] };
    s.on("snap", (snap: Snapshot) => { c.snaps.push(snap); if (c.snaps.length > 50) c.snaps.shift(); });
    s.on("ev", (e: GameEvent) => c.events.push(e));
    s.on("connect", () => resolve(c));
  });
}
const emitAck = <T>(s: Socket, ev: string, msg: unknown) => new Promise<T>((r) => s.emit(ev, msg, (res: T) => r(res)));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function nextSnap(c: Client) { const n = c.snaps.length; const t0 = Date.now(); while (c.snaps.length === n && Date.now() - t0 < 2000) await sleep(10); return c.last(); }

async function makeRoom(n: number) {
  const host = await client();
  host.join = await emitAck<JoinRes>(host.s, "create", { name: "Host" });
  const roomId = host.join.roomId!;
  const others = await Promise.all(Array.from({ length: n - 1 }, async (_, i) => {
    const c = await client();
    c.join = await emitAck<JoinRes>(c.s, "join", { roomId, name: `Friend${i + 1}` });
    return c;
  }));
  return { roomId, host, all: [host, ...others] };
}

describe("rooms over Socket.IO", () => {
  it("ten distinct clients join and move; an eleventh gets room-full; another room sees no leaked state", async () => {
    const { roomId, all } = await makeRoom(10);
    expect(all.every((c) => c.join!.ok)).toBe(true);
    expect(new Set(all.map((c) => c.join!.seatId)).size).toBe(10);
    // invite slug is random base64url
    expect(roomId).toMatch(/^[A-Za-z0-9_-]{12}$/);

    const eleventh = await client();
    const full = await emitAck<JoinRes>(eleventh.s, "join", { roomId, name: "Late" });
    expect(full).toEqual({ ok: false, reason: "room_full" });

    const other = await makeRoom(2);
    expect(other.roomId).not.toBe(roomId);

    const start = new Map((await nextSnap(all[0])).p.map((p) => [p.id, p.x]));
    for (let seq = 0; seq < 20; seq++) {
      all.forEach((c, i) => c.s.emit("input", { s: seq, x: i % 2 ? 1 : -1, z: -0.2, sp: false, cr: false }));
      await sleep(50);
    }
    await sleep(300);
    const snap = await nextSnap(all[5]);
    expect(snap.p.length).toBe(10);
    for (const p of snap.p) expect(Math.abs(p.x - start.get(p.id)!)).toBeGreaterThan(1);

    // isolation: room B only ever saw its own two players and events
    const seatsA = new Set(all.map((c) => c.join!.seatId));
    for (const c of other.all) {
      for (const sn of c.snaps) for (const p of sn.p) expect(seatsA.has(p.id)).toBe(false);
      for (const e of c.events) expect(JSON.stringify(e)).not.toMatch(new RegExp([...seatsA].join("|")));
      expect(c.last().p.length).toBe(2);
    }
    for (const c of [...all, ...other.all, eleventh]) c.s.disconnect();
  });

  it("expired / unknown invite links are refused clearly", async () => {
    const c = await client();
    expect(await emitAck<JoinRes>(c.s, "join", { roomId: "doesNotExist1", name: "x" })).toEqual({ ok: false, reason: "not_found" });
    expect(await emitAck<JoinRes>(c.s, "join", { roomId: "../etc", name: "x" })).toEqual({ ok: false, reason: "not_found" });
    c.s.disconnect();
  });

  it("ten simultaneous network claims on one egg yield one owner and every observer agrees", async () => {
    const { roomId, all } = await makeRoom(10);
    const room = srv.manager.rooms.get(roomId)!;
    const nest = room.nests.get("goose-5")!;
    const eggId = nest.eggId!;
    const egg = room.eggs.get(eggId)!;
    for (const p of room.players.values()) { p.x = egg.x + 0.4; p.z = egg.z + 0.4; }
    const results = await Promise.all(all.map((c) => emitAck<ActionRes>(c.s, "action", { type: "claim", egg: eggId })));
    expect(results.filter((r) => r.ok).length).toBe(1);
    const winner = all[results.findIndex((r) => r.ok)].join!.seatId;
    await sleep(250);
    for (const c of all) {
      const e = c.last().e.find((x) => x.id === eggId)!;
      expect(e.s).toBe("held");
      expect(e.o).toBe(winner);
      expect(c.last().p.filter((p) => p.ce === eggId).length).toBe(1);
    }
    for (const c of all) c.s.disconnect();
  });

  it("ten different nest runs proceed concurrently", async () => {
    const { roomId, all } = await makeRoom(10);
    const room = srv.manager.rooms.get(roomId)!;
    const nests = [...room.nests.values()].slice(0, 10);
    const bySeat = all.map((c) => room.players.get(c.join!.seatId!)!);
    bySeat.forEach((p, i) => { const e = room.eggs.get(nests[i].eggId!)!; p.x = e.x + 0.3; p.z = e.z + 0.3; });
    const claims = await Promise.all(all.map((c, i) => emitAck<ActionRes>(c.s, "action", { type: "claim", egg: nests[i].eggId! })));
    expect(claims.every((r) => r.ok)).toBe(true);
    const eggIds = claims.map((r) => r.data!.egg as string);
    bySeat.forEach((p) => { const d = MAP.pens[p.penIndex]; p.x = d.gateX; p.z = d.gateZ - 0.5; });
    await sleep(200);
    const deps = await Promise.all(all.map((c, i) => emitAck<ActionRes>(c.s, "action", { type: "deposit", egg: eggIds[i] })));
    expect(deps.every((r) => r.ok)).toBe(true);
    await sleep(250);
    const snap = all[3].last();
    expect(snap.pens.filter((pen) => pen.sl.filter(Boolean).length === 1).length).toBe(10);
    for (const c of all) c.s.disconnect();
  });

  it("disconnect while carrying drops once; reconnect while hatching regains the seat and hatchling; host leaving keeps the room", async () => {
    const { roomId, host, all } = await makeRoom(3);
    const [, b, observer] = all;
    const room = srv.manager.rooms.get(roomId)!;
    const pb = room.players.get(b.join!.seatId!)!;
    // b deposits one egg, then grabs a second and disconnects while carrying it
    const e1 = room.eggs.get(room.nests.get("goose-0")!.eggId!)!;
    pb.x = e1.x + 0.3; pb.z = e1.z;
    expect((await emitAck<ActionRes>(b.s, "action", { type: "claim", egg: e1.id })).ok).toBe(true);
    const gate = MAP.pens[pb.penIndex];
    pb.x = gate.gateX; pb.z = gate.gateZ - 0.5;
    await sleep(200);
    expect((await emitAck<ActionRes>(b.s, "action", { type: "deposit", egg: e1.id })).ok).toBe(true);
    const e2 = room.eggs.get(room.nests.get("goose-1")!.eggId!)!;
    pb.x = e2.x + 0.3; pb.z = e2.z;
    await sleep(200);
    expect((await emitAck<ActionRes>(b.s, "action", { type: "claim", egg: e2.id })).ok).toBe(true);
    b.s.disconnect();
    await sleep(400);
    const drops = observer.events.filter((e) => e.type === "drop" && e.egg === e2.id);
    expect(drops.length).toBe(1);
    expect(observer.last().e.find((e) => e.id === e2.id)!.s).toBe("ground");
    const penSnap = observer.last().pens[pb.penIndex];
    expect(penSnap.o).toBe(pb.id);
    expect(penSnap.res).toBeGreaterThan(0); // reserved for 60 s

    // host departs: room stays alive, observer keeps getting snapshots, new players can still join
    host.s.disconnect();
    await sleep(200);
    const n = observer.snaps.length;
    await sleep(300);
    expect(observer.snaps.length).toBeGreaterThan(n);
    expect(srv.manager.rooms.has(roomId)).toBe(true);
    const late = await client();
    expect((await emitAck<JoinRes>(late.s, "join", { roomId, name: "Late" })).ok).toBe(true);

    // reconnect with the seat token before hatching completes
    const rc = await client();
    const res = await emitAck<JoinRes>(rc.s, "join", { roomId, name: "ignored", seatId: b.join!.seatId, token: b.join!.token });
    expect(res).toMatchObject({ ok: true, reconnected: true, seatId: b.join!.seatId });
    const bad = await client();
    const forged = await emitAck<JoinRes>(bad.s, "join", { roomId, name: "x", seatId: b.join!.seatId, token: "forged" });
    expect(forged.seatId).not.toBe(b.join!.seatId);
    await sleep(5200);
    const after = observer.last().pens[pb.penIndex];
    expect(after.o).toBe(pb.id);
    expect(after.sl.filter((s) => s?.b).length).toBe(1);
    expect(after.res).toBe(0);
    for (const c of [observer, late, rc, bad]) c.s.disconnect();
  });

  it("duplicated inputs are applied once", async () => {
    const { roomId, all } = await makeRoom(1);
    const room = srv.manager.rooms.get(roomId)!;
    const p = room.players.get(all[0].join!.seatId!)!;
    p.x = -30; p.z = 10;
    const x0 = p.x;
    for (let i = 0; i < 5; i++) all[0].s.emit("input", { s: 1, x: 1, z: 0, sp: false, cr: false });
    await sleep(400);
    expect(p.x - x0).toBeCloseTo(3.6 * 0.05, 3);
    expect(p.lastSeq).toBe(1);
    all[0].s.disconnect();
  });
});
