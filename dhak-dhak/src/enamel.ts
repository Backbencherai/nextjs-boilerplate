/* The colours of enamel a heart can have. The first one is ours; whoever makes a heart for somebody chooses one. */
export type Enamel = {
  name: string; /** the colour of the glass on the gold */ rgb: [number, number, number]; /** the room around it: the light that comes from the heart, and the dark */ warm: [number, number, number]; deep: [number, number, number];
  /** the same for the pages: light, middle, dark, night, and the enamel itself */ css: [string, string, string, string, string];
};
export const ENAMELS: Enamel[] = [
  { name: "Ruby", rgb: [.68, .0105, .024], warm: [.20, .010, .012], deep: [.0030, .0012, .0018], css: ["#4a0d16", "#2b0508", "#1d0408", "#0d0203", "#a80f20"] },
  { name: "Rose", rgb: [.70, .060, .19], warm: [.19, .012, .040], deep: [.0030, .0012, .0022], css: ["#51112b", "#300818", "#1f0610", "#0e0208", "#c02a5c"] },
  { name: "Sapphire", rgb: [.012, .060, .50], warm: [.010, .030, .17], deep: [.0012, .0016, .0034], css: ["#122455", "#0a1636", "#070e24", "#030612", "#1c46b4"] },
  { name: "Emerald", rgb: [.008, .230, .085], warm: [.008, .090, .042], deep: [.0011, .0024, .0018], css: ["#0e3b2a", "#082619", "#061911", "#020b07", "#0f7a4c"] },
  { name: "Amethyst", rgb: [.27, .025, .50], warm: [.080, .012, .16], deep: [.0022, .0012, .0034], css: ["#33124f", "#1f0a33", "#140722", "#080211", "#6d2bae"] },
];
/** the one this heart has */
export const now = { i: 0, get it() { return ENAMELS[this.i]; } };
/** the pages take the colour of a heart */
export function tint(i: number) { const c = (ENAMELS[i] ?? ENAMELS[0]).css, s = document.documentElement.style; const all: Record<string, string> = { "--d0": c[0], "--d1": c[1], "--d2": c[2], "--night": c[3], "--red": c[4], "--v1": `${c[1]}8c`, "--v2": `${c[2]}a6`, "--v3": `${c[3]}8c`, "--v4": `${c[3]}e6`, "--n0": `${c[3]}00` }; for (const k in all) if (i) s.setProperty(k, all[k]); else s.removeProperty(k); }
/** this is a heart of that colour */
export function wear(i: number) { now.i = ENAMELS[i] ? i : 0; tint(now.i); if (now.i) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", now.it.css[3]); }
