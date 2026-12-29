import { fromB64, sealed, toB64, unsealed } from "../lib/b64";
import type { Who } from "../lib/ink";

/* A few words inside a link: over the moon, or for a real mirror. */
export type Words = { text: string; who: Who | null };
export const MOST = 120;
export const tidy = (s: string) => s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\n{2,}/g, "\n").replace(/ {2,}/g, " ").trim().slice(0, MOST);
export const seal = ({ text, who }: Words) => { const b = new TextEncoder().encode(tidy(text)), a = new Uint8Array(b.length + 1); a[0] = 1 | (who === "a" ? 2 : who === "b" ? 4 : 0); a.set(b, 1); return sealed(toB64(a)); };
export function open(code: string | null | undefined): Words | null { try { const u = code ? unsealed(code) : null; if (!u || u.length > 900) return null; const b = fromB64(u); if (!(b[0] & 1)) return null; const text = tidy(new TextDecoder("utf-8", { fatal: true }).decode(b.subarray(1))); return text ? { text, who: b[0] & 2 ? "a" : b[0] & 4 ? "b" : null } : null; } catch { return null; } }
