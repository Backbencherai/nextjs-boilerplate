import { PARTY, type Mix } from "../../bunch/colours";
import type { Hue } from "../parts";

/* Four cities of Rajasthan have a colour of their own, and so have the four palaces one can choose from. */
export type Wall = { name: string; like: string; css: string; /** the arcade that fits to it */ hue: Hue; paint: Partial<Record<string, string>> };
export const WALLS: Wall[] = [
  { name: "Pink", like: "like Jaipur", css: "#e88f80", hue: "pink", paint: {} },
  { name: "Blue", like: "like Jodhpur", css: "#6b9fdd", hue: "sky", paint: { wall: "#6f9fd8", trim: "#fffdf8", dome: "#fdfbf6", terrace: "#86a9d2", door: "#c9791b", doorlight: "#eba83c", inside: "#fff0d6", post: "#f0a63a" } },
  { name: "White", like: "like Udaipur", css: "#f6f0e5", hue: "white", paint: { wall: "#efe7da", trim: "#ffffff", dome: "#fffdf7", terrace: "#e0d2bf", door: "#a8174a", doorlight: "#d8336a", post: "#d8336a" } },
  { name: "Golden", like: "like Jaisalmer", css: "#e3ae5a", hue: "gold", paint: { wall: "#dfa654", trim: "#fff1d3", dome: "#ffeac4", terrace: "#c98f49", door: "#7a2138", doorlight: "#a63a50", post: "#a63a50" } },
];
export type Bouquet = { name: string; /** how it goes on after "Pink like Jaipur," */ say: string; mix: Mix };
export const MIXES: Bouquet[] = [
  { name: "Party", say: "with balloons in every colour", mix: PARTY },
  { name: "Roses", say: "with balloons like a bunch of roses", mix: [["#c8102e", 16], ["#e4173a", 18], ["#f7468a", 18], ["#ff86b4", 18], ["#ffc2d6", 14], ["#fff1ee", 8], ["#9e0f34", 8]] },
  { name: "Sunset", say: "with balloons like an evening sky", mix: [["#ff7322", 20], ["#ff6b5e", 18], ["#ffaa1f", 18], ["#ffd23f", 10], ["#f7468a", 14], ["#8a4bc4", 10], ["#ffe6c4", 8]] },
  { name: "Sea", say: "with balloons like the sea in Goa", mix: [["#2f86e4", 20], ["#12a39c", 18], ["#6cc3ee", 18], ["#1d4fb5", 14], ["#8fe0cf", 12], ["#f4fbff", 12], ["#ffd23f", 5]] },
  { name: "Pearls", say: "with balloons like a string of pearls", mix: [["#fff4e8", 26], ["#ffd9dc", 18], ["#f3c9a6", 14], ["#e2b65a", 14], ["#fffaf4", 16], ["#f5a9bd", 10]] },
  { name: "Rainbow", say: "with a whole rainbow of balloons", mix: [["#e4173a", 14], ["#ff7322", 14], ["#ffd23f", 14], ["#33b35a", 14], ["#2f86e4", 14], ["#8a63d6", 14], ["#f7468a", 14]] },
];
