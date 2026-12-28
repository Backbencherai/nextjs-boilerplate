import { pack, unpack } from "../../home/lines";
import { COLOURS, MOST } from "../../home/sheet";
import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import type { Who } from "../../lib/ink";
import { holder, link } from "../two";

/* A drawing travels inside a link, step by step. On the other phone the same tiles get up in the same order, and fall. */
export async function tilesLink(paths: number[][], hue: number, whole: boolean): Promise<string | null> { const w = holder.value, raw = pack(paths, hue | (whole ? 16 : 0), w === "a" ? 1 : w === "b" ? 2 : 0), small = await squeeze(raw), body = small && small.length < raw.length ? small : raw, all = new Uint8Array(1 + body.length); all[0] = body === raw ? 0 : 1; all.set(body, 1); return link("tiles", sealed(toB64(all))); }
/** anybody can type an address, so every step is checked */
export async function drawing(code: string | null): Promise<{ paths: number[][]; hue: number; who: Who | null } | null> {
  try { const s = code && unsealed(code); if (!s || s.length > 9000) return null; const all = fromB64(s), b = all[0] ? await unsqueeze(all.slice(1)) : all.slice(1), paths = unpack(b, 2, MOST); return paths && { paths, hue: Math.min(COLOURS.length - 1, b[0] & 15), who: b[1] === 1 ? "a" : b[1] === 2 ? "b" : null }; } catch { return null; }
}
