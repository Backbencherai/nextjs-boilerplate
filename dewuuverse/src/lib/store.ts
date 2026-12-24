import { check } from "./b64";

// Small things kept on this device between visits (the laws, a word in the stars, the film).
// Private browsing can refuse storage: then they simply last until the page closes.

/** a universe that came with a link keeps its things apart from ours; "" is our own */
export const room = (() => { try { const m = /^#u=([^.]+\.[^.]+)/.exec(decodeURIComponent(location.hash)); return m ? `${check(m[1])}${m[1].length}-` : ""; } catch { return ""; } })();
const named = (key: string) => (room ? key.replace(/^dv-/, `dv-${room}`) : key);

export function load<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(named(key));
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(named(key), JSON.stringify(value));
  } catch {
    /* storage is off: nothing to keep */
  }
}

/** the place for photos and orders; every universe has its own */
export const CUPBOARD = `dewuuverse${room ? `-${room.slice(0, -1)}` : ""}`;
/** everything this universe remembers on this device goes away */
export async function wipe() {
  try { for (const k of Object.keys(localStorage)) if (room ? k.startsWith(`dv-${room}`) : /^dvm?-(?![A-Za-z0-9]{2}\d+-)/.test(k)) localStorage.removeItem(k); } catch { /* there was nothing */ }
  await new Promise<void>((ok) => { try { const r = indexedDB.deleteDatabase(CUPBOARD); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch { ok(); } });
}
