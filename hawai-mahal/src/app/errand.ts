import { us } from "../content";
import { readBeat } from "../pages/beat/send";
import { readOrder, takeIn } from "../pages/booth/order";
import { arrive, both, came, readSigns, signs } from "../pages/sign/keep";
import { afterHash, holder, names, other } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a pulse, a name for the gold plate, an order for the prints, or the wish to make a heart. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; /** whose hands it is in now, if that is known */ who?: string; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Make a heart for your person.", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: "beat" | "sign" | "order", code: string | null): Promise<Errand> {
  if (what === "beat") { const got = readBeat(code); if (!got) return { line: TORN }; holder.value ??= other(got.who); return { line: `${names()[got.who]} sent you a heartbeat.`, who: names()[other(got.who)], to: "Feel it right away", run: () => go({ id: "beat", got }) }; }
  if (what === "sign") { const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me; return { who: c.me ? names()[c.me] : undefined, line: both(c.signs) ? "Both names are in the gold now." : `${got.a ? us.from : us.her} signed the gold plate. Your name is missing.`, to: both(c.signs) ? "Look at it right away" : "Sign it right away", run: () => go({ id: "sign" }) }; }
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), by = (["a", "b"] as const).find((w) => names()[w].toLowerCase() === o.name.trim().toLowerCase()); return { who: by && names()[other(by)], line: how === "step" ? "There's news about your prints." : `${o.name} ordered prints, and pays in heartbeats.`, to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without a heart in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(beat|sign|order)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null;
  const what = m[1] as "beat" | "sign" | "order", code = afterHash(h, what); clean(); return bring(what, code);
}
