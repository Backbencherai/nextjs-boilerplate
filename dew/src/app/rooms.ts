import type { Page } from "./state";

/* What there is on the leaf: eight large drops, and what one sees in each of them. at: where it lies (across, down) */
export type Room = { id: "photos" | "letters" | "deed" | "booth" | "prints" | "mist" | "side" | "yours"; name: string; /** picture in the drop; the first one holds our photos */ art: string; at: [number, number] };
export const ROOMS: Room[] = [
  { id: "photos", name: "Photos", art: "", at: [-.270, .172] }, { id: "letters", name: "Letters", art: "letters", at: [0, .160] }, { id: "deed", name: "Our paper", art: "paper", at: [.270, .172] },
  { id: "booth", name: "New photo", art: "camera", at: [-.240, .394] }, { id: "prints", name: "Prints", art: "prints", at: [0, .386] }, { id: "mist", name: "Mist", art: "mist", at: [.240, .394] },
  { id: "side", name: "Side by side", art: "side", at: [-.118, .606] }, { id: "yours", name: "Make yours", art: "yours", at: [.118, .606] },
];
export const pageOf = (r: Room): Page => ({ id: r.id });
/** how large the drops are, in lengths of the leaf */
export const R = .087;
