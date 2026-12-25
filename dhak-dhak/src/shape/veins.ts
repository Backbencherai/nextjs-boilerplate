import type { V2 } from "./kit";
/** the three veins of the journey: into the heart, through the lungs, and out again */
export const VEINS: Record<"vein" | "lung" | "aorta", { len: number; bend: V2; seed: number }> = { vein: { len: 9.5, bend: [1.1, .7], seed: 3 }, lung: { len: 13.3, bend: [-1.2, .9], seed: 8 }, aorta: { len: 9.5, bend: [.9, -.8], seed: 14 } };
