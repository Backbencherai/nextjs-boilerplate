import { Vector3 } from "three";

/* Four halls: the same gold and the same mirrors, on another lacquer. wall: what one sees between the gold leaf, vault: the same
   further up. Both are what is left of white light. */
export type Tone = { name: string; wall: [number, number, number]; vault: [number, number, number] };
export const HALLS: Tone[] = [
  { name: "Ruby", wall: [.300, .016, .022], vault: [.030, .066, .235] },
  { name: "Peacock", wall: [.004, .125, .150], vault: [.060, .030, .300] },
  { name: "Midnight", wall: [.018, .050, .420], vault: [.230, .016, .060] },
  { name: "Rose", wall: [.470, .110, .230], vault: [.060, .110, .210] },
];
/** every surface with lacquer on it looks here */
export const lacquer = { uLac: { value: new Vector3(...HALLS[0].wall) }, uVault: { value: new Vector3(...HALLS[0].vault) } };
export function paint(n: number) { const h = HALLS[n] ?? HALLS[0]; lacquer.uLac.value.set(...h.wall); lacquer.uVault.value.set(...h.vault); document.documentElement.dataset.hall = h.name.toLowerCase(); }
