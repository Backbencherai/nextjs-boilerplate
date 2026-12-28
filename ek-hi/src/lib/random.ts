/** always the same luck: numbers between 0 and 1 that only look random */
export function random(seed: number) { let q = seed % 2147483647 || 1; return () => (q = (q * 16807) % 2147483647) / 2147483647; }
