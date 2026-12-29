import { us } from "../content";
import { dots, unpack } from "../lib/strokes";
import { orders } from "../pages/booth/keep";
import { readOrder, takeIn } from "../pages/booth/order";
import { arrive, both, came, readSigns, signs } from "../pages/deed/keep";
import { afterHash, holder, names, other, type What } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a name for the paper, an order for the prints, something written on the window, the other
   half of a picture, or the wish to set all of this up for somebody else. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; /** whose hands it is in now, if that is known */ who?: string; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Set one up for your person.", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: What, code: string | null): Promise<Errand> {
  if (what === "deed") {
    const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return { who: c.me ? names()[c.me] : undefined, line: both(c.signs) ? "Both names are on our paper now." : `${got.a ? us.from : us.her} signed our paper. One name is missing.`, to: both(c.signs) ? "Look at it right away" : "Sign it right away", run: () => go({ id: "deed" }) };
  }
  if (what === "mist") {
    // whatever a finger has written over there stands on the very first window, and later in its own room
    const n = code ? unpack(code) : null; window.__first.write(n && dots(n.strokes), n?.r); if (!n || !code) return { line: TORN }; if (n.who && !holder.value) holder.value = other(n.who);
    return { who: n.who ? names()[other(n.who)] : undefined, line: `${n.who ? names()[n.who] : "Someone"} wrote on your window.`, to: "Write back right away", run: () => go({ id: "mist", code }) };
  }
  if (what === "side") return { line: "Lay it next to the other phone.", now: true, run: () => go({ id: "side", code: code === "l" ? "l" : "r" }) };
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), mine = !!(await orders().catch(() => [])).find((q) => q.id === o.id)?.mine, by = (["a", "b"] as const).find((w) => names()[w].toLowerCase() === o.name.trim().toLowerCase());
  return { who: by && names()[mine ? by : other(by)], line: !mine ? `${o.name} ordered prints, and pays in good mornings.` : how === "step" ? "There's news about your prints." : "This is your own order. It still has to be sent.", to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without somebody else's names in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(deed|order|mist|side)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null; const what = m[1] as What, code = afterHash(h, what); clean(); return bring(what, code);
}
