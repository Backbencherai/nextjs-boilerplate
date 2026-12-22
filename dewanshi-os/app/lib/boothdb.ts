// The live booth keeps its polaroids and print orders on this device, in
// IndexedDB. Nothing is uploaded anywhere. If the browser has no IndexedDB
// (some private modes), everything still works for as long as the page is open.

export type Kind = "polaroid" | "strip";
export type Shot = { id: string; created: number; kind: Kind; caption: string; filter: string; blob: Blob };
export type Status = "placed" | "printing" | "ready" | "delivered";
export const STEPS: Status[] = ["placed", "printing", "ready", "delivered"];
/** one line of an order: a print from the booth ("shot:id") or one of our photos ("photo:014") */
export type Item = { src: string; kind: Kind; size: string; qty: number; caption: string };
export type Order = {
  id: string;
  no: number;
  created: number;
  items: Item[];
  finish: "glossy" | "matte";
  name: string;
  note: string;
  status: Status;
  /** how many prints have come out of the printer */
  done: number;
  history: { status: Status; at: number }[];
  /** it came in through a link from her phone */
  sent?: boolean;
};

export const CHANGED = "us:booth";
const DB = "dewanshi-os-booth";
let dbp: Promise<IDBDatabase | null> | null = null;
const memory = { shots: new Map<string, Shot>(), orders: new Map<string, Order>() };

function open(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      if (typeof indexedDB === "undefined") return res(null);
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("shots")) db.createObjectStore("shots", { keyPath: "id" });
        if (!db.objectStoreNames.contains("orders")) db.createObjectStore("orders", { keyPath: "id" });
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
      req.onblocked = () => res(null);
    } catch {
      res(null);
    }
  });
  return dbp;
}

function run<T>(store: "shots" | "orders", mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return open().then(
    (db) =>
      new Promise<T | null>((res) => {
        if (!db) return res(null);
        try {
          const req = fn(db.transaction(store, mode).objectStore(store));
          req.onsuccess = () => res(req.result);
          req.onerror = () => res(null);
        } catch {
          res(null);
        }
      })
  );
}

const changed = () => window.dispatchEvent(new Event(CHANGED));
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export async function listShots(): Promise<Shot[]> {
  const all = (await run<Shot[]>("shots", "readonly", (s) => s.getAll())) ?? [];
  const merged = new Map([...all.map((x) => [x.id, x] as const), ...memory.shots]);
  return [...merged.values()].sort((a, b) => b.created - a.created);
}
export async function saveShot(shot: Shot) {
  const ok = await run("shots", "readwrite", (s) => s.put(shot));
  if (ok === null) memory.shots.set(shot.id, shot);
  changed();
}
export async function deleteShot(id: string) {
  await run("shots", "readwrite", (s) => s.delete(id));
  memory.shots.delete(id);
  changed();
}

export async function listOrders(): Promise<Order[]> {
  const all = (await run<Order[]>("orders", "readonly", (s) => s.getAll())) ?? [];
  const merged = new Map([...all.map((x) => [x.id, x] as const), ...memory.orders]);
  return [...merged.values()].sort((a, b) => b.created - a.created);
}
export async function saveOrder(order: Order) {
  const ok = await run("orders", "readwrite", (s) => s.put(order));
  if (ok === null) memory.orders.set(order.id, order);
  changed();
}
export async function deleteOrder(id: string) {
  await run("orders", "readwrite", (s) => s.delete(id));
  memory.orders.delete(id);
  changed();
}
