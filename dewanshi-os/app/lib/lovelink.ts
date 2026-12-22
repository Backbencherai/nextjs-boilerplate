// Notes and print orders that travel inside a link: everything is in the part after the #,
// so it never touches a server. Whoever opens the link gets it on their own phone.

import { BOTH } from "../content";

export type LoveNote = { kind: "note"; text: string };
export type LoveOrder = { kind: "order"; name: string; note: string; matte: boolean; items: { id: string; size: string; qty: number }[] };
export type Love = LoveNote | LoveOrder;

const KEY = "love=";
const b64 = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const un64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function loveLink(l: Love) {
  const small = l.kind === "note" ? { n: l.text } : { o: l.items.map((i) => [i.id, i.size, i.qty]), w: l.name, m: l.note, f: l.matte ? 1 : 0 };
  return `${location.origin}${location.pathname}#${KEY}${b64(JSON.stringify(small))}`;
}

/** what the address brought with it, checked piece by piece because anyone can type an address */
export function readLove(): Love | null {
  try {
    const h = location.hash.replace(/^#/, "");
    if (!h.startsWith(KEY) || h.length > 6000) return null;
    const v = JSON.parse(un64(h.slice(KEY.length))) as Record<string, unknown>;
    if (typeof v.n === "string" && v.n.trim()) return { kind: "note", text: v.n.trim().slice(0, 500) };
    if (Array.isArray(v.o)) {
      const items = v.o
        .filter((i): i is [string, string, number] => Array.isArray(i) && BOTH.includes(String(i[0])))
        .slice(0, 30)
        .map((i) => ({ id: String(i[0]), size: ["mini", "classic", "big"].includes(String(i[1])) ? String(i[1]) : "classic", qty: Math.min(20, Math.max(1, Math.round(Number(i[2])) || 1)) }));
      if (items.length) return { kind: "order", name: String(v.w ?? "").slice(0, 40), note: String(v.m ?? "").slice(0, 200), matte: v.f === 1, items };
    }
  } catch {
    /* not one of ours */
  }
  return null;
}
export const clearLove = () => history.replaceState(history.state, "", location.pathname + location.search);
