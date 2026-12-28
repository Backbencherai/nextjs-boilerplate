/* Everything personal lives in this file: the names, what is said on the way, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu", /** what the paper plane writes into the sky */ sky: "Dewanshi" };
/** a day to celebrate has its own greeting, and fireworks in the evening. Only in palaces that were made for somebody */
export const feast = { hello: "" };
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
export const last = { photo: "014", /** the file knows who stands in front, and what lies behind them */ deep: true };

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
  swing: [{ from: .16, to: .355, text: "Two seats. Both taken.", sub: "The view is included." }, { from: .54, to: .855, text: "I told the whole sky." }],
  storm: [{ from: .05, to: .20, text: "Some days will look like this." }, { from: .235, to: .375, text: "We will lose a few." }, { from: .47, to: .66, text: "In here it stays warm.", sub: "Tea is ready. Shoes off." }, { from: .74, to: .86, text: "I said it often enough for bad weather." }, { from: .885, to: .985, text: "And I'll just say it again." }],
  night: [{ from: .13, to: .32, text: "17 October. The last night of garba.", sub: "From up here you can see it: everything turned around you." }, { from: .885, to: .985, text: "Nobody has gone home yet." }],
  heart: [{ from: .10, to: .30, text: "22,000 of them. One shape." }, { from: .42, to: .58, text: "Castles in the air have no address.", sub: "Mine does." }, { from: .70, to: .85, text: "Home was never the house." }, { from: .885, to: 1.01, text: "It was always you." }],
};
/** what a finger can do on the way. It is only said until she has done it */
export const tips: Partial<Record<Leg, { from: number; to: number; text: string }[]>> = {
  door: [{ from: .68, to: .92, text: "Ring the bell" }], lift: [{ from: .02, to: .98, text: "Pop one. I have more" }], swing: [{ from: .10, to: .37, text: "Give the swing a push" }], storm: [{ from: .44, to: .66, text: "Touch the lamp" }], night: [{ from: .335, to: .43, text: "Tap the sky" }],
};

/** six letters, each for its own moment. photo: what falls out of the envelope */
export type Letter = { when: string; text: string[]; /** may be empty */ photo: string; /** the one that somebody wrote for this palace */ own?: boolean };
export const letters: Letter[] = [
  { when: "I'm far away", photo: "037", text: ["Go to the balcony. Any balcony. Look up.", "That piece of sky is over me too. I checked, it's all one piece.", "So we're not far apart. We're just standing at two ends of the same ceiling.", "Now call me. I'm the one waving at the other end."] },
  { when: "it's 3 in the morning", photo: "016", text: ["Then it's only you, me and the crickets.", "Breathe in, slowly, like you're filling a balloon. Now let it go without popping it.", "Good. That one was for today. The next one is for tomorrow. And the one after that is for nothing at all.", "I'm taking the night shift, {pet}. You can close your eyes now."] },
  { when: "we had a fight", photo: "060", text: ["Every palace has one door that sticks. So does ours.", "I'm sitting on the other side of it with snacks and one sentence: you talk first.", "I'd rather be wrong next to you than right on my own.", "Take your time. And when you open it, I'll be the one pulling this face."] },
  { when: "the world is too loud", photo: "049", text: ["Come up. Nobody down there has this address.", "There is no signal in a castle in the air. No messages, no \u201cquick question\u201d, no \u201cwhat will people say\u201d.", "There is one swing, one blanket, and me. I can be quiet for almost four minutes.", "Stay as long as you like. The ground can wait."] },
  { when: "you think you can't do it", photo: "063", text: ["They told me a palace can't fly. You've seen what I think of that.", "One balloon lifts 14 grams. That is three sheets of paper. It's nothing.", "But 22,000 of them lift a house. So don't look at the house today. Just do one balloon.", "I'll hold the string."] },
  { when: "you're so happy you could burst", photo: "062", text: ["Please don't. I've seen what happens to balloons.", "Tell me everything. From the beginning, with all the voices. I'll act surprised.", "And then we dance in the kitchen. Garba, or whatever it is that I do.", "This is the view I built the balcony for: you, like this."] },
];

/** the paper that says whose palace this is */
export const deed = {
  title: "Deed of a castle in the air", intro: "This paper says that Hawai Mahal, somewhere above the clouds, belongs in two equal halves to",
  terms: ["The address: wherever they are.", "The rent: one \u201cI love you\u201d a day, to be paid by both.", "The swing has two seats. Neither of them may be given away.", "Nobody moves out."],
  valid: "Valid from the second signature on, for good, in any weather.",
};

/** five photographs that fall into place. how: which way the wave goes through them */
export type Fall = { id: string; how: "up" | "right" | "left" | "down" | "slant"; text: string; sub?: string };
export const shown: Fall[] = [
  { id: "062", how: "up", text: "We fell about laughing." }, { id: "058", how: "left", text: "We fell into line.", sub: "For exactly one photo." }, { id: "059", how: "right", text: "And right back out of it.", sub: "Four seconds later." },
  { id: "016", how: "down", text: "You fell quiet on my shoulder.", sub: "I didn't move. Not for anything." }, { id: "046", how: "slant", text: "I fell behind.", sub: "Best view I ever had." },
];
/** the night that turned around her */
export const garba = { photo: "042" };
/** the last picture, on a tall screen and on a wide one */
export const finale = { tall: "014", wide: "038" };
