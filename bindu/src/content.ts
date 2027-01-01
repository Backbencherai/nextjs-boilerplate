/* Everything personal lives in this file: the names, the letters, what the paper says. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu", /** how the name is written in wood. The dot above it is the whole story */ sign: "देवांशी" };
/** a day to celebrate has its own greeting. Only in pages that were made for somebody */
export const feast = { hello: "" };
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small wooden music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };

/** which photo is where: on the board and under its pieces; then in the film, from the first page of the book to the wall behind the name */
export const main = {
  board: "062", under: { letters: "016", deed: "060", booth: "061", prints: "063", carrom: "058", beads: "041", tune: "064", yours: "015" } as Record<string, string>, /** what the cubes on the board show, one after the other */ turns: ["062", "014", "060", "015", "061", "058", "063", "016", "064", "059"],
  book: "038", /** standing on the way from one place to the next */ between: ["049", "062", "039"] as (string | null)[], /** in the dolls' house, from the left to the right and from the top down */ walls: [["015", "046"], ["063", "044"], ["037", "061"], ["060", "043"]], /** three that dance along */ dance: ["040", "042", "041"], /** what was there in the rain, the whole time */ rain: "hands", /** behind the name */ end: "014", /** the very last thing that is said */ last: "This is where I belong.",
  /** which two of the dolls are meant (see pages/yours/toys.ts) */ pair: [0, 4] as [number, number],
};

/** one small line below the greeting, another one every day */
export const days = [
  "Everything is in its place. Especially you.", "Pick a piece. I made them all for you.", "The dot says hi. It's a bit shy.", "You're the point. Of all of it.", "Somebody polished the dot. It wanted to look nice for you.",
  "I tried to write your name without the dot. Never again.", "The dolls asked when you'd be back.", "I kept your spot warm.", "I go exactly this red when you laugh.", "Small dot, big news: you look lovely today.",
  "Every good story has a point. Mine has your face.", "Today's plan: you. Tomorrow's plan: see above.", "Nobody is missing in here. You came.", "One dot walked all the way here for you.",
];
/** when she taps the wood itself */
export const waits = ["That's the board. It's ticklish.", "Glued. I checked.", "Tap a piece. Or just stay. I like it when you stay.", "Solid wood. Like my opinion of you."];

/** six letters, each for its own moment. They have no full stop at the end: none of them is the end. photo: what comes with it */
/** what one can do with a letter, apart from reading it */
export type Extra = "hold" | "night" | "dot" | "todo" | "name" | "party";
export type Letter = { when: string; text: string[]; /** for a name that has no dot of its own */ plain?: string[]; photo?: string; own?: boolean; has?: Extra };
export const letters: Letter[] = [
  { when: "you miss me", photo: "037", has: "hold", text: ["Put one finger on this page. Anywhere you like.", "Done? I've had mine on it since I wrote this. So technically we're holding hands right now.", "Missing somebody is only love that has nowhere to sit down. Give it my side of the sofa.", "And then call me. I pick up before the first ring is over, it's honestly a little embarrassing"] },
  { when: "you can't sleep", photo: "016", has: "night", text: ["Close your eyes and look for one small dot in the dark. Don't chase it. It comes to you.", "Now let it roll. Slowly. Over your forehead, down your nose, along your arm, into your hand. Every place it has passed is allowed to sleep now.", "It's in no hurry. It has the whole night.", "And when it gets to your toes, I'm already there, stealing the blanket"] },
  { when: "we've had a fight", photo: "060", has: "dot", text: ["I'm on your side. I was just standing on it badly.", "Here's my idea: nobody wins today. Two losers, one blanket, something fried.", "You don't have to say sorry first. You don't have to say anything at all. Just send me one dot. This is all it takes:  .", "I'll know what it means, and I'll come running"] },
  { when: "everything is too much", photo: "049", has: "todo", text: ["Then don't do everything. Do one dot of it.", "Pick one from down there. Then look at it and be proud, because that's a whole dot more than nothing.", "The rest can lie around for a while. Things that lie around are very patient. I should know.", "And tonight you don't carry anything. I have two hands, and both of them are free"] },
  { when: "you feel small", photo: "046", has: "name", plain: ["Small isn't the same as unimportant. Ask any sentence.", "Take away one dot, the smallest thing on the whole page, and everything runs into everything else and nobody knows where to breathe.", "That's what a day without you looks like, by the way. Everything is there. None of it means anything.", "So be as small as you like today, you're still the point"], text: ["Small isn't the same as unimportant. Ask your own name.", "Take away one dot, the smallest thing on the whole page, and the big letters just stand there and have no idea who they are.", "That's what a day without you looks like, by the way. Everything is there. None of it means anything.", "So be as small as you like today, you're still the point"] },
  { when: "something wonderful happened", photo: "062", has: "party", text: ["Stop! Don't type it. I want to hear the voice that goes with it.", "I want all of it, in the wrong order, with the part you forgot and the part where you jump up and show me.", "I was already proud of you at breakfast. Now it's getting out of hand.", "We're celebrating. You pick the place, I pick you"] },
];
/** one dot of everything, for the day when everything is too much */
export const todo = ["One glass of water", "One sock", "One reply, the short one"];
/** the paper with two thumbs on it, from two phones */
export const deed = {
  title: "Two thumbs, one heart", intro: "We, the owners of these two thumbs, agree on this:",
  terms: ["Whoever is cold gets the bigger half of the blanket.", "“I'm fine” only counts if it's true. “Not fine, hug please” is a whole sentence.", "Nobody takes the last bite without looking up first.", "Wherever one of us is, there's a place kept free for the other one."],
  valid: "Valid from the second thumb on. There's no full stop at the end, because there is no end",
};
/** what the camera says while it counts, and what it writes below */
export const poses = ["Closer.", "Even closer.", "Now look at each other.", "Silly faces. Go.", "Like nobody's looking.", "Cheek to cheek.", "Think of food.", "One of you is not smiling. We both know who."];
export const captions = ["Exhibit A.", "These two again.", "Nobody blinked. A miracle.", "Proof.", "The good side is both sides.", "Do not disturb.", "We were told to look normal.", "Same two. Every time."];
