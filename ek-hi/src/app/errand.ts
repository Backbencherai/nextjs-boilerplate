import { us } from "../content";
import { orders } from "../pages/booth/keep";
import { readOrder, takeIn } from "../pages/booth/order";
import { arrive, both, came, readSigns, signs } from "../pages/deed/keep";
import { drawing } from "../pages/sketch/keep";
import { afterHash, holder, names, other, type What } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a signature for the paper, an order for the prints, a drawing out of tiles, or the wish
   to set all of this up for somebody else. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; /** whose hands it is in now, if that is known */ who?: string; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Set one up for your person.", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: What, code: string | null): Promise<Errand> {
  if (what === "deed") {
    const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return { who: c.me ? names()[c.me] : undefined, line: both(c.signs) ? "Both names are on our paper now." : `${got.a ? us.from : us.her} signed our paper. One name is missing.`, to: both(c.signs) ? "Look at it right away" : "Sign it right away", run: () => go({ id: "deed" }) };
  }
  if (what === "tiles") {
    const d = code ? await drawing(code) : null; if (!d || !code) return { line: TORN }; if (d.who && !holder.value) holder.value = other(d.who); const by = d.who ? names()[d.who] : "Somebody";
    return { who: d.who ? names()[other(d.who)] : undefined, line: `${by} drew you something. It's made of tiles.`, to: "Watch it fall right away", run: () => go({ id: "draw", code }) };
  }
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), mine = !!(await orders().catch(() => [])).find((q) => q.id === o.id)?.mine, by = (["a", "b"] as const).find((w) => names()[w].toLowerCase() === o.name.trim().toLowerCase());
  return { who: by && names()[mine ? by : other(by)], line: !mine ? `${o.name} ordered prints, and pays in \u201cI love you\u201ds.` : how === "step" ? "There's news about your prints." : "This is your own order. It still has to be sent.", to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without somebody else's names in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(deed|order|tiles)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null; const what = m[1] as What, code = afterHash(h, what); clean(); return bring(what, code);
}
