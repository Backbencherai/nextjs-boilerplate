/* Everything personal lives in this file: the names, what is said on the way, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu" };
/** a day to celebrate has its own greeting, and fireworks in the evening. Only in pages that were made for somebody */
export const feast = { hello: "" };
/** how many tiles there were in the beginning: one for every time */
export const MANY = 22000;
/** on this day there were so many; since then there is one more every day */
export const SINCE = [2026, 12, 15] as const;
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };

/** thirteen tiles, every one almost twice as tall as the one before. A new line where there is a bar */
export const chain = { words: ["hi", "hii", "haha", "khana|khaya?", "good|night", "still|awake?", "call?", "5 more|minutes", "it's|3 am", "reached|home?", "I miss|you", "Dewuu...", "I love|you"] };

export type Leg = "title" | "road" | "photos" | "name" | "garba" | "last" | "held";
export type Say = { /** part of this piece of the way, 0 to 1 */ from: number; to: number; text: string; /** quieter, below it */ sub?: string; /** only while the last tile still waits for her */ waits?: boolean };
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
export const says: Record<Leg, Say[]> = {
  title: [{ from: -1, to: .17, text: "One hi.", sub: "That's all it took." }, { from: .465, to: .79, text: "It didn't stop.", sub: "I've said I love you 22,000 times since." }],
  road: [{ from: .05, to: .27, text: "One language wasn't enough.", sub: "So I said it in 117." }, { from: .70, to: .93, text: "Different words, every time.", sub: "They all meant you." }],
  photos: [{ from: 0, to: .056, text: "And we kept falling." }],
  name: [{ from: .13, to: .385, text: "The sun goes past here every evening." }, { from: .52, to: .76, text: "Even the sun knows your name." }],
  garba: [{ from: .10, to: .27, text: "17 October.", sub: "The last night of garba." }, { from: .33, to: .53, text: "Everyone danced in circles." }, { from: .78, to: .985, text: "And everything turned around you." }],
  last: [{ from: .06, to: .162, text: "Then it was morning again.", sub: "22,000 tiles. One for every I love you." }, { from: .213, to: .42, text: "And everything fell into place." }, { from: .515, to: .625, text: "One is still standing." }, { from: .651, to: .783, text: "This one was always yours.", waits: true }, { from: .792, to: .935, text: "\u090f\u0915 \u0939\u0940", sub: "It also means: the only one." }],
  held: [{ from: .13, to: .40, text: "Everything fell." }, { from: .64, to: 1.01, text: "We held." }],
};
/** what a finger can do on the way. It is only said until she has done it */
export const tips: Partial<Record<Leg, { from: number; to: number; text: string; waits?: boolean }[]>> = {
  road: [{ from: .285, to: .47, text: "Tap one to hear it" }], photos: [{ from: .125, to: .175, text: "Tap the photo" }], garba: [{ from: .34, to: .53, text: "Tap the lamps" }], last: [{ from: .651, to: .783, text: "Give it a little push", waits: true }],
};

/** six letters, each for its own moment. photo: what falls out of the envelope */
export type Letter = { when: string; text: string[]; /** may be empty */ photo: string; /** the one that somebody wrote for this page */ own?: boolean };
export const letters: Letter[] = [
  { when: "I'm far away", photo: "037", text: ["Put one domino on your windowsill. A biscuit works too.", "Now push it, just a little, in my direction.", "That's all it takes. You've seen how far one small hi can get.", "I'm standing at the other end, waiting for it to arrive. Call me when it leaves."] },
  { when: "it's 3 in the morning", photo: "016", text: ["Some of our best ones fell at 3 am. This one may too.", "You don't have to say anything clever. Just type hi.", "I know the rest by heart. The good night that isn't one. The five more minutes.", "And if I'm asleep, {pet}, let it ring. You're the only one who's allowed to."] },
  { when: "we had a fight", photo: "060", text: ["Something fell over that wasn't supposed to. It happens. We are a lot of dominoes.", "So here's my plan: you pick up one, I'll pick up the other 21,999.", "I won't ask who pushed first. I only want to know if you've eaten.", "Start with hi. It worked the last time."] },
  { when: "the world is too loud", photo: "049", text: ["Close your eyes. White ground, all the way to the edge. Nobody there.", "Only two tiles that lean against each other. That's us, on a very quiet Tuesday.", "You lean on me, I lean on you, and nobody has to stand up straight all day.", "Stay as long as you like. I'm not going anywhere. I'd fall over."] },
  { when: "you think you can't do it", photo: "063", text: ["One domino can knock over another that is almost twice as tall. That isn't poetry, that's physics.", "Thirteen of them, and one small push brings down a tower. You did it yourself.", "So don't look at the tower today. Look at the tiny one right in front of you.", "I've seen what you do with small beginnings. You're looking at one."] },
  { when: "you're so happy you could burst", photo: "062", text: ["Then knock something over. Carefully. Not my chai.", "Tell me everything, from the beginning, with all the voices. I'll act surprised.", "And then we dance until the neighbours' dominoes fall as well.", "This is what it was all for, by the way. You, like this."] },
];

/** the paper that both of them sign */
export const deed = {
  title: "A paper about falling", intro: "This paper says that two people fell for each other, in front of 22,000 witnesses, and don't plan to get up again:",
  terms: ["Whoever falls gets caught by the other.", "One hi every morning. One good night, said at least twice.", "The blanket belongs to both of them. In theory.", "Nobody gets up and leaves. Fetching snacks doesn't count."],
  valid: "Valid from the second signature on, for good, on any ground.",
};
