/* Everything personal lives in this file: the names, what is said on the way, the letters. */
export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu" };
/** a day to celebrate has its own greeting. Only in pages that were made for somebody */
export const feast = { hello: "" };
/** "Jiya Dhadak Dhadak": /music.mp3 if there is one, otherwise from YouTube, otherwise a small music box */
export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0 };

export type Leg = "hang" | "point" | "fall" | "web" | "lotus" | "crown" | "still" | "up" | "ring" | "rain" | "again";
export type Say = { /** part of this piece of the way, 0 to 1 */ from: number; to: number; text: string; /** quieter, below it */ sub?: string };
/** what is said while the night makes the first drop. In seconds */
export const opening: Say[] = [
  { from: 1.5, to: 4.5, text: "Every night, when nobody is looking," }, { from: 5.0, to: 8.7, text: "the world makes something small and perfect", sub: "out of thin air." }, { from: 10.3, to: 14.4, text: "It even has your name." }, { from: 18.2, to: 21.2, text: "Good morning." },
];
/** photos that hang in the web, the first one in the middle. text: only for the ones the eye goes to */
export type Pearl = { id: string; text?: string; sub?: string };
export const pearls: Pearl[] = [
  { id: "014", text: "Water holds on to water. That's called cohesion.", sub: "We call it this." }, { id: "062", text: "One drop can hold a whole laugh.", sub: "I checked. It's still in there." }, { id: "058", text: "Us, behaving.", sub: "A very rare drop." }, { id: "060", text: "Us, as usual.", sub: "Far more common." },
  { id: "046", text: "Some drops I look into again and again.", sub: "I know exactly why." }, { id: "063" }, { id: "049", text: "And if the sun takes all the others,", sub: "I'm keeping this one." }, { id: "064" }, { id: "059" }, { id: "061" }, { id: "053" }, { id: "054" },
];
/** in which order the eye goes to them */
export const visits = [0, 1, 2, 3, 4, 6];
/** one photo, half of it in each drop: the round piece on the left, the one on the right, and the one with both of them */
export const halves: { id: string; a: [number, number, number]; b: [number, number, number]; both: [number, number, number]; /** its light */ light: number } = { id: "039", a: [.41, .365, .165], b: [.674, .536, .20], both: [.5645, .485, .285], light: 1.14 };
/** the photo that lies in the water once it is quiet */
export const quiet = { tall: "016", wide: "049" };
/** the big ones: the drop in the morning, and the ring. The same picture, because it is the same water */
export const main = { first: "014", ring: "014", home: "038" };
/** the night with all the lights */
export const lights = ["042", "040", "041"];
export const says: Record<Leg, Say[]> = {
  hang: [{ from: .20, to: .50, text: "Nature draws hearts too.", sub: "This one is the leaf of a peepal tree." }, { from: .66, to: 1.01, text: "Some of this water is older than the sun.", sub: "It took its time to get to you. So did I." }],
  point: [{ from: .08, to: .42, text: "There's a point where the air can't keep it to itself any longer.", sub: "It's called the dew point." }, { from: .50, to: .84, text: "Mine was you." }],
  fall: [{ from: .185, to: .40, text: "A falling drop turns the whole world upside down.", sub: "Everything except us." }, { from: .58, to: .86, text: "You did that standing still." }],
  web: [{ from: .115, to: .205, text: "All night long, a web keeps what the air gives it.", sub: "This is what I kept." }, { from: .90, to: .985, text: "It never catches anything better." }],
  lotus: [{ from: .16, to: .38, text: "On a lotus leaf, a drop holds on to nothing." }, { from: .44, to: .60, text: "Until it meets another one." }, { from: .73, to: .95, text: "Now nobody can say where one ends", sub: "and the other begins." }],
  crown: [{ from: .20, to: .40, text: "When a drop lands, the water gives it a crown.", sub: "It's gone in a blink." }, { from: .46, to: .62, text: "So I stopped time for you." }, { from: .70, to: .89, text: "There. Now you can wear it." }],
  still: [{ from: .14, to: .42, text: "When everything in me is loud," }, { from: .62, to: .90, text: "I think of you." }],
  up: [{ from: .11, to: .33, text: "They say dew never stays." }, { from: .42, to: .74, text: "It doesn't leave.", sub: "It goes up." }],
  ring: [{ from: .07, to: .27, text: "From the ground you only ever see half a rainbow." }, { from: .33, to: .50, text: "From up here it's a full circle." }, { from: .56, to: .68, text: "It was never a bow." }, { from: .73, to: .93, text: "It's a ring." }],
  rain: [{ from: .13, to: .27, text: "And then it all comes back." }, { from: .33, to: .52, text: "17 October.", sub: "Every light that night wanted to be near you." }, { from: .57, to: .73, text: "I kept every drop of it." }, { from: .78, to: .92, text: "Yes, this one too." }],
  again: [{ from: .16, to: .40, text: "Every night, out of thin air, it starts again." }, { from: .46, to: .62, text: "So do I." }, { from: .76, to: 1.01, text: "Good morning, {pet}." }],
};
/** what a finger can do on the way. It is only said until she has done it */
export const tips: Partial<Record<Leg, { from: number; to: number; text: string }[]>> = {
  hang: [{ from: .10, to: .19, text: "Tap the drop" }], web: [{ from: .215, to: .27, text: "Tap the web" }], crown: [{ from: .405, to: .455, text: "Swipe to walk around it" }], still: [{ from: .43, to: .58, text: "Touch the water" }], ring: [{ from: .94, to: .99, text: "Tap the ring" }],
};

/** six letters, each for its own moment. photo: what comes with it */
export type Letter = { when: string; text: string[]; /** may be empty */ photo: string; /** the one that somebody wrote for this page */ own?: boolean };
export const letters: Letter[] = [
  { when: "you miss me", photo: "037", text: ["Go to the nearest window and breathe on it. Not the phone. The window.", "Now write something in it. My name, your name, a very bad drawing.", "It'll be gone in a minute, and it'll still be there. The next time that glass gets misty, whatever you wrote comes back.", "That's what missing you is like, {pet}. Wiped away all day long, and back with the first cup of tea."] },
  { when: "you can't sleep", photo: "016", text: ["Outside, it's working hours. The whole garden is being covered in tiny perfect things, and nobody applauds.", "You're awake for it. That makes you the only witness.", "Listen to how quiet it is when something beautiful is being made.", "And if that doesn't help, call. I'll be boring on purpose until you're asleep."] },
  { when: "we had a fight", photo: "060", text: ["Two drops can sit next to each other for a very long time. Nearly touching. Both far too proud.", "Then somebody bumps the leaf, and it's over in a hundredth of a second.", "So consider this letter a bump.", "I'd rather be one big drop with you than right all by myself."] },
  { when: "today was too much", photo: "049", text: ["A drop is round because it pulls itself together from all sides at once. You don't have to do that today.", "You can be a puddle. Puddles are fine. The whole sky fits in one.", "Come here, bring the blanket, say nothing at all.", "Tomorrow the sun does the lifting."] },
  { when: "you don't feel beautiful", photo: "046", text: ["Dew never saw itself either.", "It thinks it's a bit of cold water that got stuck on a leaf. Meanwhile people get up at five in the morning to look at it.", "I'd get up at five for you. You know what that means, coming from me.", "Trust the ones who look. I'm looking."] },
  { when: "something wonderful happened", photo: "062", text: ["Tell me before you tell anyone else. I'll pretend that isn't a rule.", "Start at the beginning. Do all the voices.", "Then we're going to be unbearable about it for a whole day.", "The world made one more good thing out of thin air. I'm not even surprised. It knows where you live."] },
];

/** the paper that both of them sign */
export const deed = {
  title: "A paper about two drops", intro: "This paper says that two drops on the same leaf have touched, and that nobody will be able to take them apart again:",
  terms: ["Whoever is in a cloud gets fetched. Whoever is on cloud nine takes the other one along.", "One good morning every day, before the dew is gone. Yes, that's early.", "Nobody dries up in silence. We say it, even when it's silly.", "Half of every blanket, half of every fry, all of every hug."],
  valid: "Valid from the second signature on, in any weather.",
};

/** one small line below the greeting, another one every day */
export const days = [
  "The garden made you something again.", "One of these drops is blushing. Guess which.", "Humidity: high. Missing you: higher.", "I saved you the sunny side of the leaf.", "All of this is water. The good part is you.", "The leaf asked about you.", "Careful, it's slippery. That's how I fell, too.",
  "The sun came up. You still did it better.", "Small things, big crush.", "You're the only weather I check.", "If the window is misty, I was here.", "Fresh this morning. Like your attitude.", "Whatever the weather says, I vote for you.", "Please don't lick the screen. I know you.",
];
/** when the drop at the tip has fallen: the same moment on both phones */
export const minutes = ["That one was for both of us.", "Same drop, same second.", "Did you see it, too?", "One minute closer to you.", "Somewhere, I just looked up as well.", "And the next one is already on its way."];
/** when somebody is impatient */
export const waits = ["Not yet. It's still making up its mind.", "Good things take a minute.", "It only falls when it's ready. Like I did."];
