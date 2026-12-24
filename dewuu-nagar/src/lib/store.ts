import { check } from "./b64";

// Small things kept on this device between visits (the wish on the lantern, the deed, broken glass).
// Private browsing can refuse storage: then they simply last until the page closes.

/** a museum that came with a link keeps its things apart from ours; "" is our own */
export const room = (() => { try { const m = /^#for=([^.]+\.[^.]+)/.exec(decodeURIComponent(location.hash)); return m ? `${check(m[1])}${m[1].length}-` : ""; } catch { return ""; } })();
const named = (key: string) => (room ? key.replace(/^mu-/, `mu-${room}`) : key);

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
