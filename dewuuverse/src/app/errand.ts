import { us, worlds } from "../content";
import { afterHash, arrive, both, came, holder, readSigns, signs, type Came } from "../pages/laws/keep";
import { readOrder, takeIn } from "../pages/moon/order";
import { go } from "./state";

/* A link can bring something along: a signature for the laws, an order for the shop on the Moon. */

export type Errand = { /** what the first page says */ lines: [string, string]; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; run?: () => void };
export const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
const torn = (lines: [string, string] = ["This link lost a piece on the way.", "Please ask for it once more."]): Errand => ({ lines });
const at = (id: keyof typeof worlds, page: object) => () => { go({ at: id }); go({ page: page as never }); };

export const make = (now: boolean): Errand => ({ lines: ["Make a universe for your person.", "Two names, a few photos, your own words."], to: "Go straight to it", now, run: at("yours", { id: "yours" }) });
/** a new name under the laws */
export const news = (c: Came): Errand => ({ lines: both(c.signs) ? ["Both of you have signed the laws.", "They are valid now, in the whole universe."] : [`${c.fresh[0] === "a" ? us.from : us.her} has signed the laws of this universe.`, "Now they need your name."], to: "Go straight to the laws", run: at("laws", { id: "laws" }) });
export async function ordered(code: string | null): Promise<Errand> {
  const o = await readOrder(code); if (!o) return torn(["This order lost a piece on the way.", "Please ask for it once more."]);
  const what = await takeIn(o).catch(() => "same" as const); return { lines: what === "step" ? ["News from the print shop on the Moon.", "Somebody has been busy."] : [`${o.name} ordered something from the Moon.`, "It is paid in hugs."], to: "Go straight to the order", run: at("moon", { id: "prints", orders: true }) };
}
/** what an address without a universe in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash; if (h === "#make") { clean(); return make(true); }
  if (h.startsWith("#sign=")) { const code = afterHash(h, "sign"), got = code && readSigns(code); clean(); if (!got) return torn(); const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me; return news(c); }
  if (h.startsWith("#order=")) { const code = afterHash(h, "order"); clean(); return ordered(code); }
  return null;
}
