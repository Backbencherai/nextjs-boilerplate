/* Everything personal lives in this file: the names, what the universe says, the letters, the laws. */

export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu", total: "22,000" };
export const universe = { name: "Dewuuverse", rows: [["DEWUU", "VERSE"], ["DEWUUVERSE"]] as [string[], string[]], since: "17 October 2026" };

/** the first page, before there is anything */
export const first = {
  lines: ["Every time you open this, the universe begins again.", "And every time, I find you again."],
  hold: "Press and hold", start: "to start the universe", wait: "Almost. 13.8 billion years take a moment.",
};

/** where a sentence stands on the screen; big: the sentences one remembers */
export type Say = { at: number; for: number; text: string; big?: boolean; top?: boolean; /** as low as possible: the worlds fly past above it */ low?: boolean; /** on wide screens in the right corner */ right?: boolean };
export type Scene = "dawn" | "galaxies" | "hole" | "hall" | "birth" | "landing" | "away";
/** what is said during the film, scene by scene, in seconds of that scene */
export const film: Record<Scene, Say[]> = {
  dawn: [
    { at: 7.6, for: 3.6, text: "Made of light, dust and 22,000 I love yous." },
    { at: 12.6, for: 3.7, text: "First there was only light. No you. No me.", big: true },
    { at: 16.9, for: 3.6, text: "The first star took 200 million years. Good things take time." },
  ],
  galaxies: [
    { at: 3.6, for: 3.6, text: "Two galaxies met. Nobody crashed. They became one.", big: true },
    { at: 8.0, for: 3.4, text: "22,000 stars. One for every I love you." },
    { at: 13.4, for: 3.6, text: "I would know these two from any distance." },
  ],
  hole: [
    { at: 1.0, for: 3.2, text: "Even light cannot get away from you.", big: true },
    { at: 4.7, for: 2.6, text: "I never tried." },
  ],
  hall: [
    { at: 1.2, for: 3.3, text: "In here, every moment with you is still happening.", big: true },
    { at: 7.4, for: 3.3, text: "Near you, time does strange things. A whole evening takes one minute." },
    { at: 14.6, for: 3.3, text: "I went through all of it again. I would go once more.", big: true },
  ],
  birth: [
    { at: 0.6, for: 2.2, text: "Then a sun," },
    { at: 3.5, for: 2.7, text: "so there would be mornings.", big: true },
    { at: 8.4, for: 2.8, text: "Rings. I was already thinking ahead." },
    { at: 12.2, for: 2.4, text: "They are not made of ice. Look closer." },
    { at: 15.6, for: 3.2, text: "22,000 times I love you. In 117 languages.", big: true },
    { at: 21.6, for: 2.6, text: "8 billion people." },
    { at: 27.4, for: 2.8, text: "Two lights.", big: true },
  ],
  landing: [
    { at: 2.2, for: 2.6, text: "All those stars, and I wanted one roof." },
    { at: 14.6, for: 3.0, text: "17 October 2026.", big: true },
    { at: 18.0, for: 3.3, text: "13.8 billion years. All of it, for this.", big: true },
    { at: 24.4, for: 4.4, text: "And if it all started again,", big: true, top: true },
  ],
  away: [{ at: 0.9, for: 4.2, text: "I would find you again.", big: true, low: true }],
};
/** how the story goes: whether there is a roof at the end of it, which photo the stars draw, which ones hang in the halls of light (wide and tall ones in turns), and who dances */
export const plot = { roof: true, drawn: "039", hall: ["042", "053", "049", "061", "041", "054", "044", "014", "046-up", "059", "016", "040"], dancers: ["042", "040", "041"] };
/** the names next to the two galaxies */
export const galaxies = [us.her, us.from];

export type WorldId = "sun" | "garba" | "moments" | "earth" | "moon" | "rings" | "letters" | "laws" | "yours";
/** the way from the sun outwards */
export const order: WorldId[] = ["sun", "garba", "moments", "earth", "moon", "rings", "letters", "laws", "yours"];
export const worlds: Record<WorldId, { name: string; line: string; go: string }> = {
  sun: { name: "You", line: "Everything here turns around you. I only wrote it down.", go: "Come closer" },
  garba: { name: "Garba", line: "One turn takes a whole night. Nobody has ever complained.", go: "Spin it" },
  moments: { name: "Moments", line: "Every photo of us, and you can fly through all of them.", go: "Fly in" },
  earth: { name: "Our roof", line: "8 billion people down there. One roof, one cloth, one film.", go: "Land on it" },
  moon: { name: "The Moon", line: "It has a photo booth now. Gravity is low, so hold on to me.", go: "Take a photo" },
  rings: { name: "The Rings", line: "22,000 I love yous in orbit. You can visit every single one.", go: "Read them" },
  letters: { name: "Letters", line: "Seven letters for seven kinds of days. Take the one you need.", go: "Open one" },
  laws: { name: "The Laws", line: "Every universe has laws. Ours need two signatures.", go: "Read the laws" },
  yours: { name: "Still warm", line: "This one is not finished. Somebody else could live here.", go: "Make a universe" },
};
export const home = { title: "Everything here turns around you.", small: "Touch a world, or swipe from one to the next.", mouse: "Click a world. Drag to turn them all, scroll to come closer." };

/** why everything turns around her; the sun says another one with every touch */
export const reasons = [
  "You laugh with your whole face.",
  "You say my name like it is a good idea.",
  "You steal my hoodie and it looks better on you.",
  "You remember the small things. I remember that you do.",
  "You danced a whole night and still wanted one more round.",
  "You take seven selfies and like the worst one the most.",
  "You can be quiet with me in a car and it is still a good talk.",
  "You get excited about food before we have even ordered.",
  "You dressed us up as gods and it did not even feel strange.",
  "You hold my arm in photos like I might float away.",
  "Your good morning is the only alarm I like.",
  "You are kind when nobody is counting.",
  "You make plans for next year like it is obvious that I am in them.",
  "You kissed my cheek without a warning. I am still recovering.",
  "You make a sofa feel like a holiday.",
  "You send voice messages longer than films. I listen twice.",
  "You put us on paper, with tape and a felt pen, and kept a page free.",
  "You believe in me on days when I have not started yet.",
  "Bad light, bad angle, bad camera. Still you. Still perfect.",
  "Your hand finds mine without looking.",
  "You turned an ordinary October into the start of everything.",
  "There were 8 billion places to look. I looked at you.",
];

export const sunLetter = {
  photo: "038", hello: "My Dewuu,",
  text: [
    "I looked it up. The universe is 13.8 billion years old. Stars had to be born, burn out and fall apart so that there was enough gold for a ring, enough salt for the sea and enough of everything for you.",
    "All of that happened, and then on one night in October somebody pressed a button on a phone, and there we were. Red light, no space between us, the date in the corner.",
    "People say we are small. Two lights on a planet nobody would notice from far away. But I noticed. Out of all that space, I am in the one spot where you are.",
    "So I built you this one, with 22,000 I love yous in it instead of gravity. It starts again every time you open it, because I would do all of it again. Every star, every wait, every billion years, if you are at the end of it.",
  ],
  sign: "Adarsh", under: "the one who found you",
};

/** what one hears after so many rounds of dancing */
export const dance: [number, string][] = [[0, "Turn it. Slowly first."], [1, "Round one. We had no idea what the steps were."], [3, "Round three. Still no idea. Still excellent."], [7, "Somebody hung up a thousand bulbs that evening. I only saw one light."], [12, "Your bangles were louder than the music."], [22, "Twenty-two. One for every thousand I love yous."], [40, "My feet hurt. Do not stop."], [70, "The drummer looks at us and shakes his head."], [100, "Round one hundred. Again?"]];

/** every photo has a sentence of its own */
export const moments: Record<string, { title: string; text: string }> = {
  "038": { title: "The reason for everything", text: "Red light, one arm, no space between us. The clock of this universe stops here." },
  "039": { title: "One second later", text: "We looked the same and still took it again. Best decision of the night." },
  "042": { title: "All the lights were on", text: "Somebody hung up a thousand bulbs that evening. I only saw one light." },
  "040": { title: "Round one", text: "We had no idea what the steps were. We were excellent." },
  "041": { title: "Round one hundred", text: "Still no idea. Still excellent." },
  "053": { title: "Shiv and Parvati", text: "Two people who also needed a few lifetimes to get it right." },
  "054": { title: "Radha and Krishna", text: "A forehead kiss that could have stopped the traffic on a galaxy." },
  "014": { title: "Close", text: "This is my favourite distance. Zero." },
  "016": { title: "Eyes closed", text: "Nothing to see here. Everything to feel." },
  "015": { title: "Gravity", text: "Your head, my shoulder. No force needed." },
  "044": { title: "Night drive", text: "The lights outside were moving. We were not. We were home already." },
  "043": { title: "Red light", text: "I hoped it would stay red." },
  "059": { title: "Try one", text: "Perfect. So of course we did six more." },
  "058": { title: "Try two", text: "You said: again, my hair. Your hair was fine. It was more than fine." },
  "061": { title: "Try three", text: "The serious one. It lasted for exactly one photo." },
  "062": { title: "Try four", text: "Somebody is about to laugh. It is me." },
  "060": { title: "Try five", text: "This is what happy looks like when it forgets the camera." },
  "063": { title: "Try six", text: "My phone was full. I deleted an app for you. A big one." },
  "064": { title: "Try seven", text: "Last one, you said. That was forty photos ago." },
  "046": { title: "Sideways", text: "In space there is no up. So this one is correct." },
  "047": { title: "Half a face", text: "Half of us is still more than most people get." },
  "049": { title: "Sofa, no plans", text: "The whole world was outside. We let it stay there." },
  "050": { title: "Page one", text: "Tape, felt pen, and your handwriting. Nobody can print that." },
  "051": { title: "Page two", text: "If this universe ever ends, I am taking this page with me." },
  "052": { title: "Page three", text: "You left some space at the bottom. I noticed. I love that you did." },
  "056": { title: "Caught laughing", text: "I would travel light years for that sound." },
  "048": { title: "Surprise landing", text: "One kiss, no warning. All systems failed." },
  "069": { title: "Dressed up", text: "You look like a festival. I am only holding on." },
  "057": { title: "Mid laugh", text: "Taken half a second too early. Which is exactly on time." },
  "055": { title: "The note", text: "I have read it more often than you think." },
};

/** seven kinds of days */
export const letters: { when: string; short: string; photo: string; text: string[] }[] = [
  { when: "you miss me", short: "Missing me", photo: "014", text: ["Look up. Wherever you are, that is the same sky I have. It is a bad replacement for a hug, I know.", "Here is what I do when it gets bad: I count from ten to zero and imagine you walking in at zero. It has never worked. I still do it, because for ten seconds you are on your way.", "Call me. Even if you have nothing to say. Especially then."] },
  { when: "you cannot sleep", short: "Wide awake", photo: "044", text: ["Everybody in this universe is asleep except you and a few stars. They do this every night, they are used to it.", "Put the phone on the other side of the pillow after this. Breathe in like you are about to tell me something long. Breathe out like you decided to tell me tomorrow.", "Tomorrow I want to hear all of it. Good night, Dewuu. The stars can take over now."] },
  { when: "you are sad and do not know why", short: "Sad, no reason", photo: "016", text: ["Some days have less light in them. It is not your fault. Even the sun goes away for half of every day, and nobody asks it for a reason.", "You do not have to explain it to me and you do not have to be over it by dinner. Put on my hoodie. Drink some water. Let me sit next to it with you.", "I am not in a hurry. I have about 13.8 billion years of patience."] },
  { when: "we had a fight", short: "After a fight", photo: "049", text: ["Two galaxies can run into each other and not a single star gets hurt, because there is so much space between them. I think that is the trick. Give it some space, but do not leave.", "I am sorry for the part that was mine. If you are not sure which part that was, I probably am not either, so please tell me. Slowly.", "I would rather be wrong next to you than right without you. Come here."] },
  { when: "you need to laugh", short: "Need a laugh", photo: "060", text: ["Fact number one: in space nobody can hear you scream. Fact number two: nobody can hear you chew either. You would be the perfect astronaut.", "Fact number three: this photo exists. We took it on purpose. Then we looked at it and said: yes, keep it.", "If you smiled just now, I win. If you did not, look at the photo again. I have time."] },
  { when: "you think you are not enough", short: "Not enough", photo: "042", text: ["I built a universe and I could have put anything in the middle of it. A black hole. A second sun. A very big samosa.", "I put you there, and everything started turning. That is not me being nice. That is how gravity works: whatever matters most ends up in the middle.", "You are not enough. You are far, far more than that. Enough is for sugar in tea."] },
  { when: "you are really, really happy", short: "So happy", photo: "041", text: ["Stop everything. Do not do the dishes. Do not answer anybody. Turn the song up.", "I want you to remember this one exactly as it is: where you are, what you are wearing, what just happened. We will need it one day when it rains.", "And then call me and tell me far too fast, so that I have to say: wait, wait, start again. I love that part."] },
];

/** the paper both of them sign, each on their own phone */
export const laws = {
  title: "The laws of this universe", top: "Valid everywhere, for all time",
  list: [
    "Two hands that are close will find each other. It cannot be stopped.",
    "Time runs faster when we are together. This is unfair and stays that way.",
    "Nothing we had ever gets lost. It only turns into a story.",
    "Whoever says sorry first wins.",
    "The last bite belongs to Dewuu.",
    "No fight is allowed to see two sunsets.",
    "This universe has no edge and no end.",
  ],
  under: ["started it", "the reason for it"] as [string, string], no: "No. 22,000",
};

export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0, why: "This is the sound the universe makes when your name lights up my phone." };
