// A tiny buzz on phones that have it (Android); silently nothing elsewhere.
export function buzz(pattern: number | number[] = 12) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}
