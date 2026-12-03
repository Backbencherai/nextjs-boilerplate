/* Shared between the browser and the server: what a couple's sky (room) holds. */

export type Seat = "a" | "b";
export type PlaneKind = "piper" | "cessna";
export type TimeMode = "live" | "dawn" | "day" | "sunset" | "night";
export type WxMode = "live" | "clear" | "cloudy" | "rain" | "snow" | "storm";

/** Where the couple's sky is: sets the real sun, moon, weather and festivals. */
export interface Loc {
  lat: number;
  lon: number;
  tz: string;
  place: string;
  country: string;
}

export interface RoomMeta {
  code: string;
  created: number;
  names: [string, string];
  loc: Loc;
  time: TimeMode;
  wx: WxMode;
  /** heart rings flown through together, and other shared memories */
  hearts: number;
}

/** One plane's state, sent many times a second peer-to-peer (and about once a second through the server as a fallback). */
export interface Snap {
  p: [number, number, number];
  q: [number, number, number, number];
  v: [number, number, number];
  th: number;
  /** bit flags: 1 smoke, 2 heart trail, 4 lights, 8 on the ground, 16 riding with partner, 32 crashed, 64 driving a car, 128 on a train (th = which train) */
  f: number;
  t: number;
}

export interface Profile {
  name: string;
  plane: PlaneKind;
  livery: string;
}

export interface SeatState {
  t: number;
  s: Snap | null;
  p: Profile | null;
  pc?: "up" | "down";
}

/** Something that must arrive exactly once: an emote, a chat line, a lantern, a photo moment. */
export interface CEvent {
  id: string;
  k: "emote" | "chat" | "lantern" | "firework" | "ring" | "ride" | "meta" | "photo";
  d?: string;
  p?: [number, number, number];
  t: number;
}

export interface Sig {
  id: string;
  sdp: string;
}

export interface SyncReply {
  ok: true;
  me: Seat;
  meta: RoomMeta;
  partner: SeatState | null;
  off: Sig | null;
  ans: Sig | null;
  ev: CEvent[];
  now: number;
}

export const FLAG = { smoke: 1, hearts: 2, lights: 4, ground: 8, ride: 16, crashed: 32, car: 64, train: 128 } as const;
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const normCode = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
export const validCode = (s: string) => s.length === 6 && [...s].every((c) => CODE_ALPHABET.includes(c));
export const cleanName = (s: unknown, fallback: string) => {
  const n = String(s ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 20);
  return n || fallback;
};
