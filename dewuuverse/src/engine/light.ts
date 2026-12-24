/* Phones with little memory get the same film on smaller surfaces. So does one that has lost a picture before:
   opening the universe again with the same load would only lose it again. */
const KEY = "dv-light", LONG = 14 * 864e5;
const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
const before = (() => { try { return Date.now() - Number(localStorage.getItem(KEY) ?? 0) < LONG; } catch { return false; } })();

/** smaller surfaces (up to 6 GB; a browser says 4 then) */
export const light = memory <= 4 || before;
/** a softer picture as well */
export const tiny = memory <= 2 || before;
/** the picture is gone: next time with less */
export function lighter() { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage is off */ } }
