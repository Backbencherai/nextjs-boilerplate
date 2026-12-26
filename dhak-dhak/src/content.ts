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
export const letter: { hello: string; text: string[]; word: string; times: number; end: string[]; sign: string; photo: string } = {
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
  count: [{ from: .19, to: .36, text: "22,000 times I love you.", sub: "In 117 languages, all on one drum." }, { from: .52, to: .78, text: "At 72 beats a minute that takes 5 hours and 5 minutes.", sub: "I'd do it again tomorrow." }],
  laugh: [{ from: .05, to: .155, text: "This part has watched us a thousand times.", sub: "It still laughs at the same places." }],
  lung: [{ from: .12, to: .46, text: "Breathe in." }, { from: .54, to: .88, text: "Breathe out.", sub: "Blue turns red again. You do that to my days." }],
  dance: [{ from: .06, to: .22, text: "In here it is always the last night of garba.", sub: "Nobody has gone home yet." }, { from: .26, to: .40, text: "1,260 mirrors. Ask any of them who I'm looking at." }],
  write: [{ from: .03, to: .10, text: "It can't keep a secret. So it writes." }],
  aorta: [{ from: .16, to: .78, text: "And then all of it goes everywhere. Every second." }],
  back: [{ from: .10, to: .46, text: "Now time may move again." }, { from: .55, to: .90, text: "All of that was in one heartbeat.", sub: "I have about 100,000 of them a day." }],
};
/** what a finger can do on the way. It is only said until she has done it. low: below, where no sentence stands */
export const tips: Partial<Record<keyof typeof says, { from: number; to: number; text: string; low?: boolean }[]>> = {
  vein: [{ from: .12, to: .84, text: "Touch the glass" }], count: [{ from: .375, to: .51, text: "Touch a word on the drum", low: true }, { from: .55, to: .76, text: "Touch a word on the drum" }], laugh: [{ from: .20, to: .74, text: "Tap for the next one", low: true }], lung: [{ from: .10, to: .84, text: "Touch the glass" }],
  dance: [{ from: .06, to: .23, text: "Tap, and they turn faster" }, { from: .45, to: .84, text: "Touch the mirrors", low: true }], write: [{ from: .32, to: .66, text: "Touch the paper, leave a heart", low: true }],
};
/** and before that, while everything hangs in the air */
export const inAir: { text: string; low?: boolean } = { text: "Touch a piece, turn the heart" };
/** the rooms of the heart */
export const rooms: Partial<Record<keyof typeof says, [string, string]>> = { count: ["I", "It counts"], laugh: ["II", "It laughs"], dance: ["III", "It dances"], write: ["IV", "It writes"] };
/** while the heart puts itself together, when the little picture has found its place */
export const middle = "And right in the middle: us.";
/** the first beat. at and for in seconds after it */
export const first = [{ at: 1.5, for: 2.9, text: "That was the first dhak." }, { at: 4.9, for: 3.2, text: "The next one is 0.3 seconds away." }, { at: 8.6, for: 4.4, text: "I stopped time in between, so I can show you what's inside." }];
/** the second one */
export const second = [{ at: .9, for: 2.7, text: "And that was the second one." }, { at: 4.6, for: 3.4, text: "Every heartbeat makes two sounds." }, { at: 8.5, for: 2.5, text: "The first one is me." }, { at: 11.4, for: 6, text: "The second one is you." }];
/** the last picture is a door, and behind it is that evening */
export const evening = { at: 18.1, for: 4.6, text: "If time ever stops again, let it stop here." };

/** six letters, each for its own moment. photo: what falls out of the envelope */
export type Letter = { when: string; text: string[]; /** may be empty */ photo: string; /** the one that was written by hand for this heart */ own?: boolean };
export const letters: Letter[] = [
  { when: "you miss me", photo: "hands", text: ["Put your hand on your chest and count to ten.", "I'm doing it too, somewhere, probably right now.", "That was about twelve beats. In twelve beats I think of you at least twice, so if you're reading this I'm already late.", "Call me. Even if it's only to listen to each other breathe."] },
  { when: "you can't sleep", photo: "016", text: ["Close one eye. Now the other one. Good.", "In for four beats, out for six. I'll count.", "One. Nobody needs anything from you until morning.", "Two. You did enough today.", "Three. I'm right here.", "Four. You're not reading any more, are you?", "Good night, {pet}."] },
  { when: "you're angry with me", photo: "060", text: ["You're probably right.", "And if you're not, you're still you, and I'd rather lose this one than lose an evening with you.", "So here is my offer: you talk, I listen, and nobody says \u201ccalm down\u201d. Then food.", "I'm sorry. The real kind, not the kind that ends with \u201cbut\u201d."] },
  { when: "you had a bad day", photo: "015", text: ["Come here. Closer.", "You don't have to explain it. You don't have to be strong about it either.", "Bad days end at midnight, I checked. Until then there's a blanket, something sweet, and somebody who thinks you're the best thing that ever happened to this planet.", "Tomorrow we'll be unstoppable. Today we're just warm."] },
  { when: "you doubt it", photo: "kiss", text: ["Fair question. Here are the numbers.", "My heart has beaten more than three million times this month. Not one of them was against you.", "I've told you in 117 languages, and I can't even pronounce most of them.", "And if numbers don't help: remember my face when you walk in. Nobody can act that well."] },
  { when: "you're happy", photo: "062", text: ["Stay there. Don't move. Let me look.", "This is my favourite version of the world: you, laughing at something, and me, not looking at the something at all.", "Whatever it was, do it again tomorrow, and save me a seat.", "P.S. You're glowing. It's a bit much. Keep going."] },
];

/** what is engraved in the gold plate before two people write their names into it */
export const plateWords: { title: [string, string]; under: string[]; before: string } = { title: ["One heart,", "two owners."], under: ["It beats for both of us, or not at all."], before: "Valid from the second name on" };
