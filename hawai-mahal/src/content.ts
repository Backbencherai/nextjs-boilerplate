/* Everything personal lives in this file: the names, what is said on the way, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu" };
/** how many balloons there were in the beginning: one for every time */
export const MANY = 22000;
/** on this day there were so many; since then there is one more every day */
export const SINCE = [2026, 12, 15] as const;
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };

/** the photos one flies past, in this order; the others drift behind them; on the walls of the balcony room; on the lanterns; and behind the door */
export const heroes = ["058", "059", "062", "063", "049", "047", "054", "046", "hands"];
export const drifting = ["015", "044", "064", "061", "043", "050", "057", "051", "056", "016", "052", "053", "048", "kiss", "069"];
export const wall = { middle: "037", left: "016", right: "060" };
export const lanterns = ["041", "040", "038", "039", "042"];
export const LAST = "014";

/** the beginning. at and for in seconds after the first balloon is full */
export const opening = {
  first: { at: .5, for: 2.0, text: "That was number one." }, count: { at: 2.7, for: 5.0, text: "I said it 22,000 times." },
  told: { at: 9.4, for: 3.7, text: "They told me: stop building castles in the air." }, late: { at: 18.2, for: 2.8, text: "Too late." },
};
export type Leg = "door" | "photos" | "lift" | "swing" | "storm" | "night" | "heart";
export type Say = { /** part of this piece of the way, 0 to 1 */ from: number; to: number; text: string; /** quieter, below it */ sub?: string };
export const says: Record<Leg, Say[]> = {
  door: [{ from: .42, to: .66, text: "One door. Two names.", sub: "Nobody has to knock." }],
  photos: [],
  lift: [{ from: .10, to: .46, text: "Each one lifts 14 grams. I did the maths.", sub: "22,000 of them lift 308 kilos." }, { from: .52, to: .84, text: "Enough for you, me and a very small palace." }],
  swing: [{ from: .20, to: .44, text: "Two seats. Both taken.", sub: "The view is included." }, { from: .60, to: .94, text: "I told the whole sky." }],
  storm: [{ from: .05, to: .20, text: "Some days will look like this." }, { from: .235, to: .375, text: "We will lose a few." }, { from: .47, to: .66, text: "In here it stays warm.", sub: "Tea is ready. Shoes off." }, { from: .74, to: .86, text: "I said it often enough for bad weather." }, { from: .885, to: .985, text: "And I'll just say it again." }],
  night: [{ from: .13, to: .32, text: "17 October. The last night of garba.", sub: "From up here you can see it: everything turned around you." }, { from: .84, to: .97, text: "Nobody has gone home yet." }],
  heart: [{ from: .10, to: .30, text: "22,000 of them. One shape." }, { from: .42, to: .58, text: "Castles in the air have no address.", sub: "Mine does." }, { from: .70, to: .85, text: "Home was never the house." }, { from: .885, to: 1.01, text: "It was always you." }],
};
/** what a finger can do on the way. It is only said until she has done it */
export const tips: Partial<Record<Leg, { from: number; to: number; text: string }[]>> = {
  door: [{ from: .68, to: .92, text: "Ring the bell" }], lift: [{ from: .02, to: .98, text: "Pop one. I have more" }], swing: [{ from: .12, to: .46, text: "Give the swing a push" }], storm: [{ from: .44, to: .66, text: "Touch the lamp" }], night: [{ from: .36, to: .80, text: "Tap the sky" }],
};
