import { COLOURS, type Coat } from "../../world/chain";
import { DYE, WEAR, type Dye, type Dyes } from "../../world/cloth";

/* Four ways to dress everything in this desert. The first tile looks the same in all of them: it is on the first page. */
export type Dress = { name: string; like: string; dye: Partial<Dyes>; wear: Partial<typeof WEAR>; chain?: Coat[] };
const HI: Coat = { base: "#FFF6E4", ink: "#C4122F" };
export const LOOKS: Dress[] = [
  { name: "Patola", like: "like a wedding sari", dye: {}, wear: {} },
  { name: "Peacock", like: "like the first day of rain", dye: { ivory: "#F4F0E1", red: "#0F5FA8", deep: "#0A3F72", yellow: "#E8B030", green: "#0B7F77", blue: "#151F57", pink: "#2AA6B8", violet: "#4A3FA0", rust: "#1B86B5", leaf: "#1C8C62" }, wear: { field: "#0D4A87", a: "#0B7268", b: "#1C3F9E", sun: "#0D4F94" },
    chain: [HI, { base: "#D5ECE6", ink: "#0B5E66" }, { base: "#E8B030", ink: "#14285E" }, { base: "#0F6FB5", ink: "#F7F1DC" }, { base: "#151F57", ink: "#F0D9A0" }, { base: "#4A3FA0", ink: "#EAE4FF" }, { base: "#0B7F77", ink: "#FFF1D6" }, { base: "#1C8C62", ink: "#FFF6DC" }, { base: "#101848", ink: "#F0C66A", gold: .8 }, { base: "#2AA6B8", ink: "#072C46" }, { base: "#9CD3DC", ink: "#10305E" }, { base: "#1B86B5", ink: "#FFF7E4" }, { base: "#0D4A87", ink: "#F3C76A", gold: 1 }] },
  { name: "Marigold", like: "like a garland on the door", dye: { ivory: "#FBF0D9", red: "#D9480F", deep: "#8A2B08", yellow: "#F7A81B", green: "#77801C", blue: "#5A1730", pink: "#F0702A", violet: "#8F3A24", rust: "#C23A14", leaf: "#8E9A22" }, wear: { field: "#C23A0C", a: "#7A1A32", b: "#D9560F", gold: "#FFDF97", sun: "#C7430F" },
    chain: [HI, { base: "#FFE3B0", ink: "#8A2B08" }, { base: "#F7A81B", ink: "#6B1420" }, { base: "#E2571B", ink: "#FFF3DC" }, { base: "#5A1730", ink: "#FBD9A0" }, { base: "#8F3A24", ink: "#FFE9D2" }, { base: "#77801C", ink: "#FFF6DC" }, { base: "#C23A14", ink: "#FFF1D6" }, { base: "#3F0F22", ink: "#F0C66A", gold: .8 }, { base: "#F59A2E", ink: "#5E1420" }, { base: "#FFC766", ink: "#7A1A1A" }, { base: "#D4540E", ink: "#FFF3E2" }, { base: "#A82A10", ink: "#F8CF72", gold: 1 }] },
  { name: "Rose", like: "like a box of sweets", dye: { ivory: "#FBEFEA", red: "#D1356B", deep: "#86183F", yellow: "#F4B6A6", green: "#7B2C5E", blue: "#43153C", pink: "#F0719C", violet: "#9A4A92", rust: "#E5737F", leaf: "#B04A78" }, wear: { field: "#B92458", a: "#6B2152", b: "#D43A6C", gold: "#FBDDB2", sun: "#BE2A5E" },
    chain: [HI, { base: "#FCDAD8", ink: "#A01D4E" }, { base: "#F4B6A6", ink: "#7A1736" }, { base: "#E4577F", ink: "#FFF3EE" }, { base: "#43153C", ink: "#F8D2C4" }, { base: "#9A4A92", ink: "#FFE9F4" }, { base: "#7B2C5E", ink: "#FFE6D6" }, { base: "#B04A78", ink: "#FFF1EC" }, { base: "#2F0E2C", ink: "#F2C58E", gold: .8 }, { base: "#F0719C", ink: "#5A0E30" }, { base: "#F7B9C6", ink: "#8A1742" }, { base: "#D1356B", ink: "#FFF3EE" }, { base: "#A91C4C", ink: "#F8CF9A", gold: 1 }] },
];
const OURS = { dye: { ...DYE }, wear: { ...WEAR }, chain: [...COLOURS] };
/** the same three things, complete */
export const dyes = LOOKS.map((l): Dyes => ({ ...OURS.dye, ...l.dye })), wears = LOOKS.map((l) => ({ ...OURS.wear, ...l.wear })), coats = LOOKS.map((l) => l.chain ?? OURS.chain);
/** the colour a cloth in a room has with this look */
export const main = (k: number): string[] => (["red", "yellow", "green", "pink", "blue"] as Dye[]).map((d) => dyes[k][d]);
/** from now on everything has these colours. Before anything is built */
export function dress(k: number) { Object.assign(DYE, dyes[k]); Object.assign(WEAR, wears[k]); COLOURS.splice(0, COLOURS.length, ...coats[k]); }
