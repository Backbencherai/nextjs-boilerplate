/* Everything personal lives in this file: the names, what is said on the way, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu", /** the way they stand on the old mirror, if there is an old way to write them */ fromOld: "आदर्श", herOld: "देवांशी" };
/** a day to celebrate has its own greeting. Only in pages that were made for somebody */
export const feast = { hello: "" };
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };

export type Leg = "names" | "magic" | "kaleido" | "garba" | "break" | "moon" | "endless" | "morning";
export type Say = { /** part of this piece of the way, 0 to 1 */ from: number; to: number; text: string; /** quieter, below it */ sub?: string };
/** what is said while the hall comes out of the dark. In seconds since the match */
export const opening: Say[] = [
  { from: 2.7, to: 4.9, text: "There you are." }, { from: 5.8, to: 9.4, text: "One small flame,", sub: "and the whole dark turns to look at you." }, { from: 11.4, to: 14.8, text: "Every mirror in here knows what to show you." }, { from: 17.2, to: 22.2, text: "Darpan", sub: "is a very old word for mirror." },
];
/** the photos of the film */
export const main = { /** in the great arch, whole at last */ arch: "014", /** in the hand mirror */ hand: "039", /** the light on the wall */ wall: "049", /** what the kaleidoscope was hiding */ scope: "059", /** the garba night: in the middle, and around it */ garba: ["042", "040", "041"], /** in the piece that is still whole */ whole: "064", /** in the great arch by day */ day: "062" };
/** every splinter has its own */
export const splinters = ["058", "046", "061", "053", "049", "063", "016", "041", "060", "054", "039", "056", "040", "014", "kiss", "044", "043", "hands", "057", "015"];
/** one after another, between the two mirrors */
export type Seen = { id: string; text?: string; sub?: string; /** the last one: behind it hangs the same one again, and again, without an end */ echo?: boolean };
export const row: Seen[] = [
  { id: "063", text: "I looked at you.", sub: "You winked. That was that." }, { id: "058" }, { id: "016", text: "Here I'm looking at you", sub: "with my eyes closed." }, { id: "059" }, { id: "053", text: "Shiv and Parvati, for one evening." }, { id: "054" }, { id: "060", text: "And here nobody was looking.", sub: "Lucky for us." }, { id: "041" }, { id: "kiss", text: "This one I'd walk back to any day." }, { id: "hands" },
];
export const says: Record<Leg, Say[]> = {
  names: [{ from: .13, to: .30, text: "This is my name.", sub: "In the old books, आदर्श just means mirror." }, { from: .345, to: .50, text: "In the dark, a mirror is nothing.", sub: "Cold glass, waiting for somebody." }, { from: .56, to: .735, text: "And this is yours.", sub: "देवांशी. A part of what shines." }, { from: .80, to: .965, text: "So whatever shines in me, that's you." }],
  magic: [{ from: .10, to: .32, text: "Some old mirrors keep a secret.", sub: "From the front you would never know." }, { from: .38, to: .56, text: "You only have to let light fall on them." }, { from: .72, to: .95, text: "Then they tell the wall everything.", sub: "I'm exactly like that when you walk in." }],
  kaleido: [{ from: .10, to: .30, text: "Three mirrors and a few broken bangles." }, { from: .36, to: .58, text: "Turn it, and everything falls apart", sub: "into something beautiful. Every single time." }, { from: .78, to: .95, text: "That's us on a normal day." }],
  garba: [{ from: .12, to: .34, text: "17 October.", sub: "A thousand little mirrors, all dancing." }, { from: .44, to: .66, text: "Every one of them caught a light." }, { from: .74, to: .93, text: "I caught you." }],
  break: [{ from: .08, to: .20, text: "Some days it breaks.", sub: "Loudly. You know which ones." }, { from: .28, to: .46, text: "Look closer.", sub: "Every single piece still has us in it." }, { from: .52, to: .68, text: "It broke all around us.", sub: "Never between us." }, { from: .80, to: .965, text: "And we put it back together. With gold,", sub: "so that everyone can see it was worth it." }],
  moon: [{ from: .07, to: .20, text: "And when the light goes out?" }, { from: .33, to: .55, text: "The biggest mirror of all hangs outside.", sub: "It has no light of its own, either." }, { from: .66, to: .92, text: "When you miss me, look up.", sub: "I'm looking into it, too." }],
  endless: [{ from: .02, to: .10, text: "Put two mirrors face to face," }, { from: .115, to: .18, text: "and nobody has ever found the end." }, { from: .90, to: .985, text: "I hope we never do." }],
  morning: [{ from: .30, to: .52, text: "The mirrors never kept the night.", sub: "They only waited for you to come in." }, { from: .66, to: 1.01, text: "Good morning, {pet}." }],
};
/** what a finger can do on the way. It is only said until she has done it */
export const tips: Partial<Record<Leg, { from: number; to: number; text: string }[]>> = {
  names: [{ from: .02, to: .11, text: "Carry the light with your finger" }], kaleido: [{ from: .60, to: .72, text: "Swipe sideways to turn it" }], break: [{ from: .22, to: .275, text: "Tap a piece" }], moon: [{ from: .57, to: .65, text: "Tap the moon" }],
};

/** one small line below the greeting, another one every day */
export const days = [
  "The mirrors asked about you.", "Objects in this mirror are even cuter up close.", "I told the wall you were coming. It has been sparkling all day.", "Mirrors can't lie. So, yes. You are.", "Everything in here is facing you. Me too.",
  "No fingerprints today. Please leave some.", "The mirror says hi. It never says hi to me.", "Eight little lamps, one reason.", "I polished everything. It still only shines when you're in it.", "Somebody in here is very pretty. The mirrors won't say who.",
  "You look lovely. The mirror told me.", "Careful, the glass is blushing.", "Small flame, big crush.", "The wall missed you. It wasn't the only one.",
];
/** when she taps the wall itself */
export const waits = ["That tickles.", "You're the only one allowed to touch the glass.", "Tap one of the niches. Or just stay. I like it when you stay.", "The gold is real. Well, the feelings are."];

/** six letters, each for its own moment. photo: what comes with it. own: written by whoever made this page for somebody */
export type Letter = { when: string; text: string[]; photo?: string; own?: boolean };
export const letters: Letter[] = [
  { when: "you miss me", photo: "037", text: ["Find the nearest mirror and look into it. Go on, I'll wait.", "See that face? I've been thinking about it since this morning. Yesterday, too. It's a whole thing.", "Keep looking after it until I'm standing next to it again.", "And then call me. My side of the screen is very empty without you."] },
  { when: "you can't sleep", photo: "016", text: ["Mirrors don't sleep, either. They only stop seeing things once the light is out, and nobody ever tells them off for it.", "So you don't have to sleep. Just stop looking for a while. That's all a mirror does.", "Put your head on my shoulder. I won't move. I have excellent shoulder discipline."] },
  { when: "we had a fight", photo: "060", text: ["A mirror can crack from one side to the other and still show both of us. I checked.", "So let it be cracked for a minute. Be angry. I probably left something stupid lying around in a sentence.", "The gold is already warm over here. Say one word and I'll start mending.", "The word can be \"idiot\". That counts."] },
  { when: "today was too much", photo: "049", text: ["Mirrors never carry anything. Whatever falls into them, they let go of again.", "Try that for ten minutes. Put down the bag, the phone, and what somebody said today.", "Then come here. I'm carrying tonight. I've got two arms and no plans.", "You did enough. You'd done enough by lunchtime."] },
  { when: "you don't feel beautiful", photo: "046", text: ["Then the mirror is wrong, and I'll have a word with it.", "It only knows you standing still, looking for mistakes. Poor thing. It has never seen you laugh at your own joke before the joke is over.", "I have. So I'm the better mirror. Ask me.", "The answer is yes. It has been yes every single time."] },
  { when: "something wonderful happened", photo: "062", text: ["Tell me! Right now, loudly, and in the wrong order.", "Good news is like one small flame in a hall full of mirrors. You carry it in, and suddenly it's everywhere.", "I want to be the first wall it lands on.", "Then we celebrate, and you tell it again from the beginning. With all the voices."] },
];
/** the paper that two people sign on two phones */
export const deed = {
  title: "Two mirrors, one light", intro: "Two mirrors that stand face to face have agreed on this, and there is no end to it:",
  terms: ["Whoever has the light shares it. Nobody sits in the dark alone.", "Grumpy is allowed. Going to sleep angry isn't.", "If something breaks, we both look for the pieces. And we mend it with gold.", "The prettier one gets the better side of every photo. We both know who."],
  valid: "Valid from the second name on. And then again, and again, and again.",
};
/** what stands on the screen while it is held up to a mirror at home. It is read there, next to a face */
export const real = { lines: ["Hi, {me}.", "A bit closer.", "See the one holding me?", "That's who it's all for."], smile: "Now smile.", photo: "{you}'s favourite face", turn: "Now turn me round." };
/** what one can ask the mirror, and what it says. The answer is written on the polaroid. {from} is whoever made this */
export const asks: { q: string; a: string[] }[] = [
  { q: "How do I look?", a: ["Like the reason mirrors were invented.", "Ten out of ten. The scale is broken.", "Careful. I might not give you back.", "Even better than this morning."] },
  { q: "Who's the prettiest?", a: ["You. Next question.", "I've seen a lot of faces. This one wins.", "You really have to ask?", "Still you. It's always you."] },
  { q: "What is {from} thinking?", a: ["About you. It's always about you.", "How to get one more hour with you.", "Nothing but you since breakfast.", "That you should come closer."] },
  { q: "Are we cute?", a: ["Illegally.", "The cutest thing I've held all day.", "I'd show this to the moon.", "Yes. Both of you. Don't fight about it."] },
  { q: "What do we do now?", a: ["Ice cream. Then the long way home.", "Nothing at all. Together. For hours.", "One more photo. With a silly face.", "A kiss on the cheek. Left one first."] },
  { q: "Will it stay like this?", a: ["No. It gets better.", "I looked ahead. You're both laughing.", "Mirrors don't lie. Yes.", "As long as somebody brings the light."] },
];
