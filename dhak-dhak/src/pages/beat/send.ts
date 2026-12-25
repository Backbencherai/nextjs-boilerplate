import { sealed, unsealed } from "../../lib/b64";
import type { Who } from "../../lib/ink";
import { link } from "../two";

/** a pulse, whose it is, and when it was taken */
export type Sent = { bpm: number; who: Who; at: number };
export const beatLink = (s: Sent) => link("beat", sealed(`${Math.round(s.bpm)}${s.who}${Math.floor(s.at / 60000).toString(36)}`));
export function readBeat(code: string | null): Sent | null { const m = /^(\d{2,3})([ab])([0-9a-z]{4,8})$/.exec((code && unsealed(code)) || ""); if (!m) return null; const bpm = +m[1], at = parseInt(m[3], 36) * 60000; return bpm >= 38 && bpm <= 210 && at < Date.now() + 864e5 ? { bpm, who: m[2] as Who, at } : null; }
/** at 20:15 today, on Friday at 9:30, on 3 March */
export function when(at: number) { const d = new Date(at), t = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? `today at ${t}` : days === 1 ? `yesterday at ${t}` : days < 7 ? `on ${d.toLocaleDateString("en", { weekday: "long" })} at ${t}` : `on ${d.toLocaleDateString("en", { day: "numeric", month: "long" })}`; }
