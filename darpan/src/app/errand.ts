import { us } from "../content";
import { orders } from "../pages/booth/keep";
import { readOrder, takeIn } from "../pages/booth/order";
import { arrive, both, came, readSigns, signs } from "../pages/deed/keep";
import { open } from "../pages/mail";
import { isPattern } from "../pages/Scope";
import { afterHash, holder, names, type What } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a name for the paper, an order for the prints, a few words over the moon or for a mirror at
   home, a pattern in the kaleidoscope, or the wish to set all of this up for somebody else. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Set one up for your person.", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: What, code: string | null): Promise<Errand> {
  if (what === "deed") {
    const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return { line: both(c.signs) ? "Both names are on our paper now." : `${got.a ? us.from : us.her} signed our paper. One name is missing.`, to: both(c.signs) ? "Look at it right away" : "Sign it right away", run: () => go({ id: "deed" }) };
  }
  if (what === "moon") { const w = open(code); return w ? { line: `${w.who ? names()[w.who] : "Somebody"} sent you something over the moon.`, to: "Go to the window", run: () => go({ id: "moon", code: code! }) } : { line: TORN }; }
  if (what === "real") { if (code === "me") return { line: "Find a mirror and hold me up to it.", now: true, run: () => go({ id: "real" }) }; const w = open(code); return w ? { line: `${w.who ? names()[w.who] : "Somebody"} left you a few words. Only a mirror can read them.`, to: "I'm at a mirror", run: () => go({ id: "real", code: code! }) } : { line: TORN }; }
  if (what === "scope") return isPattern(code) ? { line: "Somebody turned this until it looked like you two.", to: "Look into it right away", run: () => go({ id: "scope", code: code! }) } : { line: TORN };
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), mine = !!(await orders().catch(() => [])).find((q) => q.id === o.id)?.mine;
  return { line: !mine ? `${o.name} ordered prints, and pays in long looks.` : how === "step" ? "There's news about your prints." : "This is your own order. It still has to be sent.", to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without somebody else's names in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(deed|order|moon|real|scope)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null; const what = m[1] as What, code = afterHash(h, what); clean(); return bring(what, code);
}
