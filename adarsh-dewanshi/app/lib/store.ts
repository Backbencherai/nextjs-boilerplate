// Small things kept on this device between visits (opened letters, coupons, scores).
// Private browsing can refuse storage: then they simply last until the page closes.

export function load<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage is off: nothing to keep */
  }
}
