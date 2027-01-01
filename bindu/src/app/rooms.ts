import type { Page } from "./state";

/* The pieces of the board. Every one of them is a room. */
export type RoomId = "photos" | "letters" | "deed" | "booth" | "prints" | "carrom" | "beads" | "tune" | "yours";
export type Room = { id: RoomId; /** painted onto the wood */ name: string };
export const ROOMS: Room[] = [{ id: "photos", name: "Photos" }, { id: "letters", name: "Letters" }, { id: "deed", name: "Our paper" }, { id: "booth", name: "Camera" }, { id: "prints", name: "Prints" }, { id: "carrom", name: "Carrom" }, { id: "beads", name: "Bracelets" }, { id: "tune", name: "Our tune" }, { id: "yours", name: "Make yours" }];
export const pageOf = (id: RoomId): Page => ({ id }) as Page;
