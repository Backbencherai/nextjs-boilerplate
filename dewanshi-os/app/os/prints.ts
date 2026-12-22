"use client";

import { useSyncExternalStore } from "react";
import { listOrders, saveOrder, type Order } from "../lib/boothdb";
import { sfx } from "../lib/sfx";

/* The printer. It works through one order at a time and keeps going while she is in other apps;
   the island shows how far it is. If the page closes halfway it carries on next time. */

const EACH = 2600; // one print
const WARM = 1500; // getting ready

export type Job = { order: Order; total: number; done: number; at: number; warming: boolean };
let job: Job | null = null;
let timer = 0;
const line: Order[] = [];
const subs = new Set<() => void>();
const tell = (j: Job | null) => {
  job = j;
  subs.forEach((f) => f());
};
const sub = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useJob = () => useSyncExternalStore(sub, () => job, () => null);
export const totalOf = (o: Order) => o.items.reduce((n, i) => n + i.qty, 0);
export const PRINT_MS = EACH;
/** fired when an order is finished; the OS turns it into a notification */
export const READY = "dos:prints-ready";

/** the photo that is coming out right now */
export function current(j: Job) {
  let n = j.done;
  for (const i of j.order.items) {
    if (n < i.qty) return i;
    n -= i.qty;
  }
  return j.order.items[j.order.items.length - 1];
}

export function queue(o: Order) {
  if (job?.order.id === o.id || line.some((x) => x.id === o.id)) return;
  line.push(o);
  if (!job) void next();
}

async function next() {
  const o = line.shift();
  if (!o) return tell(null);
  let order: Order = o.status === "printing" ? o : { ...o, status: "printing", history: [...o.history, { status: "printing", at: Date.now() }] };
  const total = totalOf(order);
  tell({ order, total, done: order.done, at: Date.now(), warming: true });
  await saveOrder(order);
  const step = () => {
    if (order.done >= total) {
      order = { ...order, status: "ready", history: [...order.history, { status: "ready", at: Date.now() }] };
      void saveOrder(order).then(() => {
        tell(null);
        window.dispatchEvent(new CustomEvent(READY, { detail: order }));
        void next();
      });
      return;
    }
    sfx.whoosh();
    tell({ order, total, done: order.done, at: Date.now(), warming: false });
    timer = window.setTimeout(() => {
      order = { ...order, done: order.done + 1 };
      void saveOrder(order);
      step();
    }, EACH);
  };
  timer = window.setTimeout(step, WARM);
}

/** stop printing an order that was cancelled */
export function drop(id: string) {
  const k = line.findIndex((o) => o.id === id);
  if (k >= 0) line.splice(k, 1);
  if (job?.order.id !== id) return;
  clearTimeout(timer);
  tell(null);
  void next();
}

/** pick up whatever was left in the printer */
export async function resume() {
  for (const o of (await listOrders()).reverse()) if (o.status === "placed" || o.status === "printing") queue(o);
}
