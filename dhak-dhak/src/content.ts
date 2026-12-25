import type { Card } from "./scenes/cards";
/* Everything personal lives in this file: the names, what the heart says, the notes on the photos, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu" };
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };
/** the cards of the reel in chamber two, in the order in which they fall */
export const reel: Card[] = [
  { title: "Take\none", note: "", under: "an evening in\nnine photos" },
  { photo: "058", note: "Both of us behaving." }, { photo: "059", note: "That lasted four seconds." }, { photo: "061", note: "I call this my best face." }, { photo: "062", note: "You lost it. I win." }, { photo: "060", note: "No adults in this photo." },
  { photo: "063", note: "That wink should be illegal." }, { photo: "064", note: "\u201cLast one\u201d, you said." }, { photo: "057", note: "I went off script." }, { photo: "056", note: "My favourite sound has a photo." },
  { photo: "015", note: "Your head, my shoulder. Fits." }, { photo: "016", note: "Eyes closed. Still saw you." }, { photo: "047", note: "Half a face each. One full photo." }, { photo: "kiss", note: "You were already smiling." }, { photo: "hands", note: "Best thing I ever held." },
  { title: "Again?", note: "", under: "it never gets old" },
];
/** what the machine in chamber four writes. Short lines: they have to fit on the paper */
export const letter = {
  hello: "Dewuu,", text: ["I asked this machine to write", "something clever for you. It only", "knows one word. So here it is:"], word: "Dewanshi", times: 3, end: ["It writes that all day,", "and all night. So do I."], sign: "Adarsh", photo: "014",
};
/** the four garba photos the mirrors turn into in chamber three */
export const wall = ["040", "041", "053", "054"];
/** the last picture, the golden wires it grows from (studio/wires.py), and where the heart lands in it: her hand */
export const LAST = { photo: "042", wire: "wire", when: "when", heart: [.565, .645] as [number, number] };

export type Say = { /** part of this piece of the way, 0 to 1 */ from: number; to: number; text: string; /** quieter, below it */ sub?: string };
/** what is said on the way through the heart */
export const says: Record<"into" | "vein" | "count" | "laugh" | "lung" | "dance" | "write" | "aorta" | "back", Say[]> = {
  into: [{ from: .03, to: .20, text: "{n} parts. None of them work without you." }, { from: .27, to: .45, text: "17 October. I kept it in the middle.", sub: "Behind it is a door." }],
  vein: [{ from: .16, to: .72, text: "Every way in here leads to you." }],
  count: [{ from: .19, to: .40, text: "22,000 times I love you.", sub: "In 117 languages, all on one drum." }, { from: .50, to: .78, text: "At 72 beats a minute that takes 5 hours and 5 minutes.", sub: "I'd do it again tomorrow." }],
  laugh: [{ from: .05, to: .155, text: "This part has watched us a thousand times.", sub: "It still laughs at the same places." }],
  lung: [{ from: .12, to: .46, text: "Breathe in." }, { from: .54, to: .88, text: "Breathe out.", sub: "Blue turns red again. You do that to my days." }],
  dance: [{ from: .06, to: .22, text: "In here it is always the last night of garba.", sub: "Nobody has gone home yet." }, { from: .26, to: .40, text: "1,260 mirrors. Ask any of them who I'm looking at." }],
  write: [{ from: .03, to: .10, text: "It can't keep a secret. So it writes." }],
  aorta: [{ from: .16, to: .78, text: "And then all of it goes everywhere. Every second." }],
  back: [{ from: .10, to: .46, text: "Now time may move again." }, { from: .55, to: .90, text: "All of that was in one heartbeat.", sub: "I have about 100,000 of them a day." }],
};
/** the rooms of the heart */
export const rooms: Partial<Record<keyof typeof says, [string, string]>> = { count: ["I", "It counts"], laugh: ["II", "It laughs"], dance: ["III", "It dances"], write: ["IV", "It writes"] };
/** the first beat. at and for in seconds after it */
export const first = [{ at: 1.5, for: 2.9, text: "That was the first dhak." }, { at: 4.9, for: 3.2, text: "The next one is 0.3 seconds away." }, { at: 8.6, for: 4.4, text: "I stopped time in between, so I can show you what's inside." }];
/** the second one */
export const second = [{ at: .9, for: 2.7, text: "And that was the second one." }, { at: 4.6, for: 3.4, text: "Every heartbeat makes two sounds." }, { at: 8.5, for: 2.5, text: "The first one is me." }, { at: 11.4, for: 6, text: "The second one is you." }];
