import { fromB64, sealed, squeeze, toB64, unsealed, unsqueeze } from "../../lib/b64";
import { known } from "../../photos";
import { link } from "../two";
import { keepOrder, orders, STEPS, type Item, type Order, type What } from "./keep";
import { LOOKS, SIZES } from "./make";

/* An order travels inside a link. Whoever opens it has the order on the other phone; when it moves on, the same
   link comes back with the new step in it. */
const KINDS: What[] = ["poster", "postcard", "polaroid"];
/** what things cost here, in heartbeats that are spent together. A calm heart has 72 of them in a minute */
export const PRICE: Record<What, number[]> = { poster: [720, 1440, 2160], postcard: [72], polaroid: [216, 360] };
export const sizeNo = (i: Pick<Item, "what" | "size">) => Math.max(0, SIZES[i.what].findIndex((s) => s[0] === i.size));
export const price = (i: Item) => PRICE[i.what][sizeNo(i)] * i.n;
export const total = (list: Item[]) => list.reduce((a, i) => a + price(i), 0);
export const beats = (n: number) => `${n.toLocaleString("en-US")} beats`;
export const minutes = (n: number) => { const m = Math.round(n / 72); return m === 1 ? "one minute" : m < 60 ? `${m} minutes` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m === 60 ? "one hour" : `${m / 60} hours`; };
/** a photo that was taken here is too big for a link: it is sent as a picture of its own */
export const own = (i: Pick<Item, "photo">) => !known(i.photo);

const cut = (v: unknown, n: number) => (typeof v === "string" ? Array.from(v.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ")).slice(0, n).join("").trim() : "");
const whole = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || 0));
export async function orderLink(o: Order): Promise<string | null> {
  const words = new TextEncoder().encode(JSON.stringify([o.id, Math.floor(o.at / 60000), o.step, o.name, o.note, o.items.map((i) => [KINDS.indexOf(i.what), i.look, own(i) ? "" : i.photo, sizeNo(i), i.n, i.text])]));
  const small = await squeeze(words), body = small && small.length < words.length ? small : words, all = new Uint8Array(1 + body.length); all[0] = body === words ? 0 : 1; all.set(body, 1); return link("order", sealed(toB64(all)));
}
/** anybody can type an address, so every piece is checked */
export async function readOrder(code: string | null): Promise<Order | null> {
  try {
    const s = code && unsealed(code); if (!s || s.length > 9000) return null; const all = fromB64(s), v = JSON.parse(new TextDecoder().decode(all[0] ? await unsqueeze(all.slice(1)) : all.slice(1))) as unknown[]; if (!Array.isArray(v) || !Array.isArray(v[5])) return null;
    const items = (v[5] as unknown[]).filter(Array.isArray).slice(0, 30).map((q): Item => { const what = KINDS[whole(q[0], 0, 2)], id = cut(q[2], 12); return { what, look: whole(q[1], 0, LOOKS[what].length - 1), photo: known(id) ? id : "", size: SIZES[what][whole(q[3], 0, SIZES[what].length - 1)][0], n: whole(q[4], 1, 20), text: cut(q[5], 60) }; });
    const id = cut(v[0], 20).replace(/[^a-z0-9]/gi, ""); if (!id || !items.length) return null; return { id, at: whole(v[1], 0, 1e9) * 60000, step: whole(v[2], 0, STEPS.length - 1), name: cut(v[3], 40), note: cut(v[4], 200), items, mine: false };
  } catch { return null; }
}
/** what came with a link is put where it belongs */
export async function takeIn(o: Order): Promise<"new" | "step" | "same"> {
  const had = (await orders()).find((q) => q.id === o.id); if (!had) { await keepOrder(o); return "new"; } if (had.step === o.step) return "same"; await keepOrder({ ...had, step: had.mine ? o.step : Math.max(had.step, o.step) }); return "step";
}
