import { us } from "../content";
import { afterHash, arrive, both, came, holder, readSigns, signs, type Came } from "./deed/keep";
import { readOrder, takeIn } from "./shop/order";
import { open } from "./state";

/* A link can bring something along: a signature for the deed, an order for the gift shop. */

/** note: what it says under the ticket. now: without a ticket */
export type Errand = { note: string; now?: boolean; run: () => void };
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };

/** a new name on the deed */
export const news = (c: Came): Errand => ({ note: both(c.signs) ? "Both names are on the deed now. Come and look." : `${c.fresh[0] ? (c.fresh[0] === "a" ? us.from : us.her) : "Somebody"} has signed the deed. Now it needs you.`, run: () => open({ id: "deed" }) });

export async function errand(): Promise<Errand | null> {
  const h = location.hash;
  if (h === "#make") { clean(); return { note: "", now: true, run: () => open({ id: "make" }) }; }
  if (h.startsWith("#sign=")) {
    const code = afterHash(h, "sign"), got = code && readSigns(code); clean();
    if (!got) return { note: "This link lost a piece on the way. Please ask for it once more.", run: () => open({ id: "deed" }) };
    const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return news(c);
  }
  if (h.startsWith("#order=")) {
    const o = await readOrder(h); clean();
    if (!o) return { note: "This order lost a piece on the way. Please ask for it once more.", run: () => {} };
    const what = await takeIn(o).catch(() => "same" as const);
    return { note: what === "step" ? "News from the gift shop." : `${o.name} ordered something in the gift shop.`, run: () => open({ id: "shop", orders: true }) };
  }
  return null;
}
