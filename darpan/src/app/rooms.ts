import type { Page } from "./state";

/* What stands in the eight niches, in the order of the wall (see world/niches.json), and the great arch with the photos. */
export type Room = { id: "letters" | "deed" | "booth" | "prints" | "scope" | "moon" | "real" | "yours"; name: string };
export const ROOMS: Room[] = [
  { id: "letters", name: "Letters" }, { id: "deed", name: "Our paper" }, { id: "booth", name: "Ask the mirror" }, { id: "prints", name: "Prints" },
  { id: "scope", name: "Kaleidoscope" }, { id: "moon", name: "Moon mail" }, { id: "real", name: "Real mirror" }, { id: "yours", name: "Make yours" },
];
export const pageOf = (r: Room): Page => ({ id: r.id }) as Page;
