import { us } from "../content";
import { orders } from "../pages/booth/keep";
import { readOrder, takeIn } from "../pages/booth/order";
import { arrive, both, came, readSigns, signs } from "../pages/deed/keep";
import { afterHash, holder, names, other, type What } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a signature for the papers of the house, an order for the prints, or the wish to build a palace. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the flight */ to?: string; /** nobody has to press anything */ now?: boolean; /** whose hands it is in now, if that is known */ who?: string; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Build a palace for your person.", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: What, code: string | null): Promise<Errand> {
  if (what === "deed") {
    const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return { who: c.me ? names()[c.me] : undefined, line: both(c.signs) ? "Both names are on the papers now." : `${got.a ? us.from : us.her} signed the papers of our house. One name is missing.`, to: both(c.signs) ? "Look at them right away" : "Sign them right away", run: () => go({ id: "deed" }) };
  }
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), mine = !!(await orders().catch(() => [])).find((q) => q.id === o.id)?.mine, by = (["a", "b"] as const).find((w) => names()[w].toLowerCase() === o.name.trim().toLowerCase());
  return { who: by && names()[mine ? by : other(by)], line: !mine ? `${o.name} ordered prints, and pays in \u201cI love you\u201ds.` : how === "step" ? "There's news about your prints." : "This is your own order. It still has to be sent.", to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without a palace in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(deed|order)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null; const what = m[1] as What, code = afterHash(h, what); clean(); return bring(what, code);
}
