import { CUPBOARD } from "../../lib/store";

/* Photos and orders stay on this phone, in its own small cupboard (IndexedDB). */
/** the first letter of the id says whether it stands (t) or lies (w) */
export type Shot = { id: string; at: number; text: string; /** which of the five looks */ look: number; /** one picture, or three */ pics: Blob[]; /** the same before anything was done to it */ raw: Blob[] };
export type What = "poster" | "postcard" | "polaroid" | "puzzle";
/** photo: number of one of our photos, or the id of one that was taken here */
export type Item = { what: What; look: number; photo: string; size: string; n: number; text: string };
export type Order = { id: string; at: number; name: string; note: string; items: Item[]; step: number; mine: boolean; /** how many kisses it has been paid with so far */ paid?: number };
export const STEPS = ["Ordered", "Being printed", "On its way", "In your hands"];

let db: Promise<IDBDatabase> | null = null;
/** a private window may refuse to keep anything; then it lasts until the page is closed */
const spare = { shots: new Map<string, unknown>(), orders: new Map<string, unknown>() };
const cupboard = () => (db ??= new Promise((ok, no) => { try { const r = indexedDB.open(CUPBOARD, 1); r.onupgradeneeded = () => { r.result.createObjectStore("shots", { keyPath: "id" }); r.result.createObjectStore("orders", { keyPath: "id" }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error("blocked")); } catch (e) { no(e); } }));
type Store = "shots" | "orders";
async function run<T>(store: Store, how: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await cupboard(); return new Promise((ok, no) => { const t = d.transaction(store, how), r = f(t.objectStore(store)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); }
async function all<T extends { id: string; at: number }>(store: Store): Promise<T[]> { let list = [...spare[store].values()] as T[]; try { list = [...((await run(store, "readonly", (s) => s.getAll())) as T[]), ...list]; } catch { /* only what is in the pocket */ } return list.sort((a, b) => b.at - a.at); }
async function put(store: Store, v: { id: string }) { try { await run(store, "readwrite", (s) => s.put(v)); spare[store].delete(v.id); } catch { spare[store].set(v.id, v); } }
async function drop(store: Store, id: string) { spare[store].delete(id); try { await run(store, "readwrite", (s) => s.delete(id)); } catch { /* it was not there */ } }

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const tell = (what: Store) => dispatchEvent(new Event(`bindu:${what}`));
export const shots = () => all<Shot>("shots");
export async function keepShot(s: Shot) { await put("shots", s); tell("shots"); }
export async function dropShot(id: string) { await drop("shots", id); tell("shots"); }
export const orders = () => all<Order>("orders");
export async function keepOrder(o: Order) { await put("orders", o); tell("orders"); }
export async function dropOrder(id: string) { await drop("orders", id); tell("orders"); }
