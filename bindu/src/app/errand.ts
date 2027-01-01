import { us } from "../content";
import { read as readBeads } from "../pages/beads/word";
import { orders } from "../pages/booth/keep";
import { readOrder, takeIn } from "../pages/booth/order";
import { read as readDare } from "../pages/carrom/dare";
import { arrive, both, came, readSigns, signs } from "../pages/deed/keep";
import { read as readTune } from "../pages/tune/notes";
import { afterHash, holder, names, type What } from "../pages/two";
import { go } from "./state";

/* A link can bring something along: a thumb for the paper, an order for the prints, a bracelet, a tune, a dare at carrom, or the
   wish to make all of this for somebody else. The dot on the first page is the full stop of whatever is said about it. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; torn?: boolean; run?: () => void };
export const TORN = "This link lost a piece on the way. Please ask for it once more.";
export const make = (): Errand => ({ line: "Make one for your person", now: true, run: () => go({ id: "yours" }) });
/** what came inside a link, and what the first page says about it */
export async function bring(what: What, code: string | null): Promise<Errand> {
  const from = (w: "a" | "b" | null | undefined) => (w ? names()[w] : "Somebody");
  if (what === "deed") {
    const got = code && readSigns(code); if (!got) return { line: TORN }; const c = arrive(signs.value, got, holder.value); came.value = c; signs.value = c.signs; holder.value = c.me;
    return { line: both(c.signs) ? "Both thumbs are on our paper now" : `${from(got.a ? "a" : "b")} left a thumb on our paper, and one is missing`, to: both(c.signs) ? "Look at it right away" : "Add yours right away", run: () => go({ id: "deed" }) };
  }
  if (what === "bead") { const m = readBeads(code); return m ? { line: `${from(m.who)} made you something to wear`, to: "Try it on right away", run: () => go({ id: "beads", code: code! }) } : { line: TORN }; }
  if (what === "tune") { const m = readTune(code); return m ? { line: `${from(m.who)} made you a tune`, to: "Hear it right away", run: () => go({ id: "tune", code: code! }) } : { line: TORN }; }
  if (what === "carrom") { const m = readDare(code); return m ? { line: `${from(m.who)} got the dot in ${m.n === 1 ? "one shot" : `${m.n} shots`}`, to: "Beat that right away", run: () => go({ id: "carrom", code: code! }) } : { line: TORN }; }
  const o = await readOrder(code); if (!o) return { line: TORN }; const how = await takeIn(o).catch(() => "same" as const), mine = !!(await orders().catch(() => [])).find((q) => q.id === o.id)?.mine;
  return { line: !mine ? `${o.name || us.her} ordered prints and pays in kisses` : how === "step" ? "There's news about your prints" : "This is your own order, it still has to be sent", to: "Go straight to the order", run: () => go({ id: "prints", orders: true }) };
}
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
/** what an address without somebody else's names in it wants */
export async function errand(): Promise<Errand | null> {
  const h = location.hash, m = /^#(deed|order|bead|tune|carrom)=/.exec(h); if (h === "#make") { clean(); return make(); } if (!m) return null; const what = m[1] as What, code = afterHash(h, what); clean(); return bring(what, code);
}
