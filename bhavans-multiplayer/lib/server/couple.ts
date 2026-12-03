/*
 * A couple's sky: two seats ("a" made it, "b" joined with the code), each seat's latest plane state,
 * a mailbox of events for each seat, and the WebRTC offer/answer that lets the two planes talk directly.
 * Everything lives in one Redis hash per code and expires after 30 days without use.
 */
import { randomBytes, randomInt } from "node:crypto";
import { getDB } from "./db";
import { sign, verify } from "./auth";
import { CODE_ALPHABET, cleanName, normCode, validCode, type CEvent, type Loc, type RoomMeta, type Seat, type SeatState, type Sig, type Snap, type SyncReply, type TimeMode, type WxMode } from "@/lib/couple/types";

const TTL = 30 * 86400;
const STALE = 45_000;
const key = (code: string) => `cpl:${code}`;
const box = (code: string, seat: Seat) => `cpl:${code}:ev:${seat}`;
const other = (s: Seat): Seat => (s === "a" ? "b" : "a");
const nonce = () => randomBytes(6).toString("hex");

export class CoupleError extends Error {
  constructor(public code: string, public status = 400) {
    super(code);
  }
}

function newCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

const num = (x: unknown, lo: number, hi: number, d: number) => {
  const n = Number(x);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
function cleanLoc(l: Partial<Loc> | undefined): Loc {
  return {
    lat: num(l?.lat, -89, 89, 28.61),
    lon: num(l?.lon, -180, 180, 77.21),
    tz: String(l?.tz ?? "Asia/Kolkata").slice(0, 40),
    place: cleanName(l?.place, "New Delhi"),
    country: cleanName(l?.country, "India"),
  };
}
const TIMES: TimeMode[] = ["live", "dawn", "day", "sunset", "night"];
const WXS: WxMode[] = ["live", "clear", "cloudy", "rain", "snow", "storm"];

function cleanSnap(s: unknown): Snap | null {
  if (!s || typeof s !== "object") return null;
  const o = s as Snap;
  const arr = (a: unknown, n: number) => (Array.isArray(a) && a.length === n ? a.map((x) => num(x, -1e6, 1e6, 0)) : null);
  const p = arr(o.p, 3);
  const q = arr(o.q, 4);
  const v = arr(o.v, 3);
  if (!p || !q || !v) return null;
  return { p: p as Snap["p"], q: q as Snap["q"], v: v as Snap["v"], th: num(o.th, 0, 1, 0), f: num(o.f, 0, 255, 0) | 0, t: num(o.t, 0, 1e14, 0) };
}
const KINDS = new Set<CEvent["k"]>(["emote", "chat", "lantern", "firework", "ring", "ride", "meta", "photo"]);
function cleanEvents(ev: unknown): CEvent[] {
  if (!Array.isArray(ev)) return [];
  return ev.slice(0, 12).flatMap((e) => {
    const o = e as CEvent;
    if (!o || !KINDS.has(o.k)) return [];
    const p = Array.isArray(o.p) && o.p.length === 3 ? (o.p.map((x) => num(x, -1e6, 1e6, 0)) as CEvent["p"]) : undefined;
    return [{ id: String(o.id ?? nonce()).slice(0, 24), k: o.k, d: o.d == null ? undefined : String(o.d).slice(0, 280), p, t: Date.now() }];
  });
}

function tokenFor(code: string, seat: Seat, n: string) {
  return sign(`cpl.${code}.${seat}.${n}`, 90);
}
function readToken(token: unknown) {
  const id = verify(typeof token === "string" ? token : null);
  const m = id?.match(/^cpl\.([A-Z0-9]{6})\.([ab])\.([0-9a-f]+)$/);
  if (!m) throw new CoupleError("auth", 401);
  return { code: m[1], seat: m[2] as Seat, n: m[3] };
}

type Hash = { meta?: RoomMeta; na?: string; nb?: string; sa?: SeatState; sb?: SeatState; off?: Sig; ans?: Sig };
async function room(code: string) {
  const h = (await getDB().hgetall<unknown>(key(code))) as Hash;
  if (!h.meta) throw new CoupleError("no-room", 404);
  return h;
}

export async function create(body: { name?: unknown; partner?: unknown; loc?: Partial<Loc> }) {
  const d = getDB();
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const meta: RoomMeta = {
      code,
      created: Date.now(),
      names: [cleanName(body.name, "Adarsh"), cleanName(body.partner, "Dewanshi")],
      loc: cleanLoc(body.loc),
      time: "live",
      wx: "live",
      hearts: 0,
    };
    if (!(await d.hsetnx(key(code), "meta", meta))) continue;
    const n = nonce();
    await d.hset(key(code), "na", n);
    await d.expire(key(code), TTL);
    return { ok: true as const, code, seat: "a" as Seat, token: tokenFor(code, "a", n), meta };
  }
  throw new CoupleError("busy", 503);
}

/** Join with the code. Takes the free seat, or a seat whose device went quiet (same couple on a new phone). */
export async function join(body: { code?: unknown; seat?: unknown }) {
  const code = normCode(String(body.code ?? ""));
  if (!validCode(code)) throw new CoupleError("bad-code");
  const d = getDB();
  const h = await room(code);
  const now = Date.now();
  const stale = (s?: SeatState) => !s || now - s.t > STALE;
  const want = body.seat === "a" || body.seat === "b" ? (body.seat as Seat) : null;
  let seat: Seat | null = null;
  if (!h.nb && (await d.hsetnx(key(code), "nb", nonce()))) seat = "b";
  else if (want && stale(want === "a" ? h.sa : h.sb)) seat = want;
  else if (stale(h.sb)) seat = "b";
  else if (stale(h.sa)) seat = "a";
  if (!seat) throw new CoupleError("full", 409);
  const n = nonce();
  await d.hset(key(code), `n${seat}`, n);
  await d.expire(key(code), TTL);
  return { ok: true as const, code, seat, token: tokenFor(code, seat, n), meta: h.meta! };
}

/** The heartbeat: post my plane, get my partner's plane, my mail and any pending WebRTC handshake. */
export async function sync(body: { token?: unknown; s?: unknown; p?: SeatState["p"]; ev?: unknown; pc?: unknown }): Promise<SyncReply> {
  const { code, seat, n } = readToken(body.token);
  const d = getDB();
  const h = await room(code);
  if (h[`n${seat}`] !== n) throw new CoupleError("replaced", 409);
  const now = Date.now();
  const p = body.p && typeof body.p === "object" ? { name: cleanName(body.p.name, seat === "a" ? h.meta!.names[0] : h.meta!.names[1]), plane: body.p.plane === "cessna" ? ("cessna" as const) : ("piper" as const), livery: /^#[0-9a-f]{6}$/i.test(String(body.p.livery)) ? String(body.p.livery) : "#e0464e" } : (h[`s${seat}`]?.p ?? null);
  const mine: SeatState = { t: now, s: cleanSnap(body.s), p, pc: body.pc === "up" ? "up" : "down" };
  await d.hset(key(code), `s${seat}`, mine);
  const out = cleanEvents(body.ev);
  for (const e of out) await d.rpush(box(code, other(seat)), e, 120);
  const ev = await d.drain<CEvent>(box(code, seat));
  if (Math.random() < 0.02) await d.expire(key(code), TTL);
  const partner = h[`s${other(seat)}`] ?? null;
  return { ok: true, me: seat, meta: h.meta!, partner: partner && now - partner.t < 10 * 60_000 ? partner : null, off: h.off ?? null, ans: h.ans ?? null, ev, now };
}

/** WebRTC handshake: seat "a" posts offers, seat "b" answers them. */
export async function signal(body: { token?: unknown; kind?: unknown; id?: unknown; sdp?: unknown }) {
  const { code, seat, n } = readToken(body.token);
  const h = await room(code);
  if (h[`n${seat}`] !== n) throw new CoupleError("replaced", 409);
  const sdp = String(body.sdp ?? "");
  const id = String(body.id ?? "").slice(0, 24);
  if (!sdp || sdp.length > 24_000 || !id) throw new CoupleError("bad-sdp");
  const kind = seat === "a" ? "off" : "ans";
  if (body.kind !== kind) throw new CoupleError("wrong-side");
  const d = getDB();
  await d.hset(key(code), kind, { id, sdp });
  if (kind === "off") await d.hdel(key(code), "ans");
  return { ok: true as const };
}

/** Shared settings: time of day, names, location, and the hearts counter. */
export async function setMeta(body: { token?: unknown; time?: unknown; wx?: unknown; names?: unknown; loc?: Partial<Loc>; hearts?: unknown }) {
  const { code, seat, n } = readToken(body.token);
  const h = await room(code);
  if (h[`n${seat}`] !== n) throw new CoupleError("replaced", 409);
  const meta: RoomMeta = { ...h.meta!, wx: h.meta!.wx ?? "live" };
  if (TIMES.includes(body.time as TimeMode)) meta.time = body.time as TimeMode;
  if (WXS.includes(body.wx as WxMode)) meta.wx = body.wx as WxMode;
  if (Array.isArray(body.names) && body.names.length === 2) meta.names = [cleanName(body.names[0], meta.names[0]), cleanName(body.names[1], meta.names[1])];
  if (body.loc) meta.loc = cleanLoc(body.loc);
  if (body.hearts != null) meta.hearts = Math.max(meta.hearts, Math.min(meta.hearts + 5, num(body.hearts, 0, 1e7, meta.hearts)));
  await getDB().hset(key(code), "meta", meta);
  return { ok: true as const, meta };
}

/** Who is in a sky (for the join screen), without joining. */
export async function peek(codeIn: unknown) {
  const code = normCode(String(codeIn ?? ""));
  if (!validCode(code)) throw new CoupleError("bad-code");
  const h = await room(code);
  const now = Date.now();
  const on = (s?: SeatState) => !!s && now - s.t < STALE;
  return { ok: true as const, code, names: h.meta!.names, place: h.meta!.loc.place, online: { a: on(h.sa), b: on(h.sb) }, taken: { b: !!h.nb } };
}
