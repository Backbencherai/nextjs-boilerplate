/* Everything personal lives in this file: names, the texts on the walls, the letters. */

export const us = { from: "Adarsh", her: "Dewanshi", pet: "Dewuu", total: "22,000" };

export const museum = {
  sign: "THE MUSEUM OF",
  word: "DEWUU",
  name: "The Museum of Dewuu",
  hours: "Open one night only. Every night.",
};

/** said in the dark, before the palace is there */
export const dark = ["There are museums for kings.", "For wars. For dinosaurs.", "But there was none for you.", "So I built one."];

export type Magic = "bulbs" | "spangles" | "flash" | "snow" | "feathers" | "streaks" | "hearts" | "none";
export type Work = {
  /** its number in the catalogue */
  no: string;
  title: string;
  /** what it is made of, the way museums say it */
  medium: string;
  text: string;
  /** who gave it to the museum */
  credit: string;
  /** the photos on this wall: number, width, height, place (x along the wall, y above the floor) */
  hang: { photo: string; w: number; h: number; x?: number; y?: number; f?: number; lamp?: boolean }[];
  /** what comes out of the picture when it wakes up */
  magic: Magic;
  /** photos that take turns in the first frame */
  flip?: string[];
  /** hung the wrong way round until she fixes it */
  wrong?: boolean;
};

/** the long gallery, one work per bay */
export const works: Work[] = [
  {
    no: "1", title: "The Two of Us, All Lights On", medium: "String lights, mirror work, one held breath. Garba night, 17 October 2026", magic: "bulbs",
    text: "Two people who forgot there was a camera. This whole museum was built around this one.", credit: "Gift of Navratri. Not for sale.",
    hang: [{ photo: "042", w: 1.54, h: 2.05, y: 2.5, lamp: true }],
  },
  {
    no: "2", title: "Study for a Dance, I and II", medium: "Chaniya choli, black kurta, zero practice", magic: "spangles",
    text: "Nobody remembers the steps. Everybody remembers us.", credit: "On loan from the dance floor.",
    hang: [{ photo: "040", w: 1.15, h: 1.53, x: -0.78, y: 2.36, f: 0.13, lamp: true }, { photo: "041", w: 1.02, h: 1.53, x: 0.8, y: 2.36, f: 0.13, lamp: true }],
  },
  {
    no: "3", title: "Flash", medium: "One arm, one phone, no space in between. 17 October 2026", magic: "flash",
    text: "Experts still argue about who is prettier in this one. The curator has no doubt at all.", credit: "Private collection, both of us.",
    hang: [{ photo: "038", w: 2.35, h: 1.56, y: 2.4, lamp: true }],
  },
  {
    no: "4", title: "Same Night, One Second Later", medium: "The same arm, now tired", magic: "flash",
    text: "Proof that the first one was not luck.", credit: "Same collection. Same arm.",
    hang: [{ photo: "039", w: 2.35, h: 1.52, y: 2.4, lamp: true }],
  },
  {
    no: "5", title: "The Two of Us as Shiv and Parvati", medium: "Gold, moon, one stolen kiss on the cheek", magic: "snow",
    text: "We dressed up as forever. It suited us.", credit: "Lent by the gods for one evening.",
    hang: [{ photo: "053", w: 1.15, h: 2.05, y: 2.5, lamp: true }],
  },
  {
    no: "6", title: "The Two of Us as Radha and Krishna", medium: "Peacock feather, forehead kiss, closed eyes", magic: "feathers",
    text: "Some love stories are told for thousands of years. Ours has only just started.", credit: "Feather: property of the peacock.",
    hang: [{ photo: "054", w: 1.15, h: 2.05, y: 2.5, lamp: true }],
  },
  {
    no: "7", title: "Impression, Back Seat", medium: "Street light and shaky hands on phone", magic: "streaks",
    text: "Monet painted light that would not keep still. So did we. Blurry on purpose. (It was not.)", credit: "Courtesy of the longest way home.",
    hang: [{ photo: "043", w: 1.05, h: 0.923, y: 1.9, f: 0.12 }, { photo: "044", w: 1.75, h: 0.806, y: 3.06, f: 0.12, lamp: true }],
  },
  {
    no: "8", title: "The Selfie Period, Nos. 1 to 7", medium: "Seven tries. All of them kept", magic: "hearts",
    text: "Historians call it our happiest period. We call it \u201cok ok one more\u201d.", credit: "Nos. 8 to 400 are in storage.",
    hang: [{ photo: "059", w: 0.95, h: 2.05, y: 2.5, lamp: true }, { photo: "058", w: 0.42, h: 0.91, x: -0.98, y: 2.98, f: 0.07 }, { photo: "061", w: 0.42, h: 0.91, x: -0.98, y: 1.86, f: 0.07 }, { photo: "062", w: 0.42, h: 0.91, x: 0.98, y: 2.98, f: 0.07 }, { photo: "060", w: 0.42, h: 0.91, x: 0.98, y: 1.86, f: 0.07 }],
    flip: ["059", "058", "061", "062", "060", "063", "064"],
  },
  {
    no: "9", title: "Untitled (Hung the Wrong Way)", medium: "The curator was in love and not paying attention", magic: "hearts",
    text: "Tap the frame to fix it. Careful, they get dizzy.", credit: "Please do not tell the director.", wrong: true,
    hang: [{ photo: "046", w: 1.15, h: 2.05, y: 2.5, lamp: true }],
  },
  {
    no: "10", title: "Works on Paper", medium: "Polaroids, tape, handwriting that says I love uuu smm", magic: "hearts",
    text: "The only works in this museum that already say it out loud.", credit: "Tape: original.",
    hang: [{ photo: "050", w: 0.74, h: 1.315, x: -0.98, y: 2.3, f: 0.1, lamp: true }, { photo: "051", w: 0.74, h: 1.315, x: 0, y: 2.42, f: 0.1, lamp: true }, { photo: "052", w: 0.74, h: 1.315, x: 0.98, y: 2.3, f: 0.1, lamp: true }],
  },
];

/** the seven stones in the domed room, in the order we look at them: straight ahead, then round to the right */
export const carved = ["016", "049", "058", "048", "015", "056", "069"];
/** the picture that is made of small mirrors */
export const mirrored = "014";

/** the words on the walls of the other rooms */
export type Label = { no?: string; title: string; medium?: string; text: string; credit?: string };
export const labels: Record<string, Label> = {
  ...Object.fromEntries(works.map((w) => [w.no, w])),
  "11": { no: "11\u201317", title: "Carved in Light", medium: "Seven slabs of marble, one lamp behind each", text: "In the dark they are only stone. When the lamp comes on, the stone remembers us.", credit: "Carved by hand. The hand was shaking a little." },
  "11b": { no: "11\u201317", title: "Then it remembers the colours", text: "Nobody told it to. It just could not help itself. I know the feeling." },
  "12": { no: "18", title: "The Hall of 22,000 Mirrors", medium: "One flame, and everything it touches", text: "One flame is enough to fill the whole room. That is how it works with you, too." },
  "12b": { no: "18", title: "22,000 mirrors. One picture.", medium: "One for every time I wrote I love you", text: "Step back far enough and all of them say the same thing." },
  "13": { no: "30", title: "Untitled", medium: "Not finished yet", text: "Go on. Pull the cloth." },
  "13b": { no: "30", title: "The Next One", medium: "You, me, and time", text: "It is empty on purpose. It is waiting for our next picture." },
  "14": { no: "31", title: "Twenty-Two Thousand Lanterns", medium: "Paper, fire, and everything I ever wanted to tell you", text: "Every picture of us went for a walk tonight. Follow them." },
};
/** short lines over the scene, without a label */
export const lines: Record<string, string> = {
  ...Object.fromEntries(dark.map((l, i) => [`dark${i}`, l])),
  name: "Open one night only. Every night.",
  "14b": "22,000 lanterns. One for every I love you.",
  end: "The museum never closes for you.",
};
/** what she can do with her own hands */
export const hands: Record<string, { title: string; text: string }> = {
  flame: { title: "Touch the wick", text: "This room needs one small flame. Yours." },
  cloth: { title: "Pull the cloth", text: "Grab it and drag it off." },
  wish: { title: "This one is yours", text: "Write something on it. It goes up with all the others." },
};

/** every picture of the collection, for the catalogue */
export const catalogue: Record<string, { title: string; medium: string; text: string }> = {
  "042": { title: "The Two of Us, All Lights On", medium: "String lights, mirror work, one held breath", text: "Two people who forgot there was a camera. The whole museum was built around this one." },
  "040": { title: "Study for a Dance, I", medium: "Chaniya choli, black kurta, zero practice", text: "Nobody remembers the steps." },
  "041": { title: "Study for a Dance, II", medium: "The same two, slightly more confident", text: "Everybody remembers us." },
  "038": { title: "Flash", medium: "One arm, one phone, no space in between", text: "Experts still argue about who is prettier in this one. The curator has no doubt at all." },
  "039": { title: "Same Night, One Second Later", medium: "The same arm, now tired", text: "Proof that the first one was not luck." },
  "053": { title: "The Two of Us as Shiv and Parvati", medium: "Gold, moon, one stolen kiss on the cheek", text: "We dressed up as forever. It suited us." },
  "054": { title: "The Two of Us as Radha and Krishna", medium: "Peacock feather, forehead kiss, closed eyes", text: "Some love stories are told for thousands of years. Ours has only just started." },
  "044": { title: "Impression, Back Seat", medium: "Street light and shaky hands on phone", text: "Monet painted light that would not keep still. So did we." },
  "043": { title: "Impression, Red Light", medium: "The same drive, one crossing later", text: "Not one sharp line in it. I still know exactly how it felt." },
  "059": { title: "Selfie No. 1", medium: "First try", text: "It was already perfect. We did not stop." },
  "058": { title: "Selfie No. 2", medium: "Just to be sure", text: "A safety copy, in case the first one gets lonely." },
  "061": { title: "Selfie No. 3", medium: "Two serious people", text: "The serious part lasted 0.4 seconds." },
  "062": { title: "Selfie No. 4", medium: "The one called \u201cone more\u201d", text: "There was one more after this." },
  "060": { title: "Selfie No. 5", medium: "No dignity, on purpose", text: "The most honest portrait in the building." },
  "063": { title: "Selfie No. 6", medium: "And another one", text: "By now the phone was asking for a break." },
  "064": { title: "Selfie No. 7", medium: "The last one. (It was not the last one.)", text: "Us, exactly as always. My favourite way to be." },
  "046": { title: "Untitled (Hung the Wrong Way)", medium: "The curator was in love and not paying attention", text: "Turn it, turn yourself, or leave it. Works from every side." },
  "050": { title: "Works on Paper, I", medium: "Polaroids, tape, felt pen", text: "It says it out loud, so I do not have to. I will anyway." },
  "051": { title: "Works on Paper, II", medium: "The same pen, more courage", text: "If the building is on fire, save this wall first." },
  "052": { title: "Works on Paper, III", medium: "Last page, no ending", text: "There was still room at the bottom. That was the plan." },
  "016": { title: "Eyes Closed", medium: "Marble, lamp, two people breathing", text: "Nothing happens in this picture. I would not trade it for any other." },
  "049": { title: "Sofa, Evening", medium: "One sofa, no plans", text: "The most expensive evening of my life could not beat this one. It cost nothing." },
  "015": { title: "The Place I Rest", medium: "One shoulder, used daily", text: "Some people have a holiday house." },
  "047": { title: "That Face", medium: "Nobody was hurt", text: "Look at it for five full seconds. I will wait." },
  "056": { title: "You, Laughing", medium: "Sound not included, sadly", text: "I hear it every time I look at it." },
  "048": { title: "Surprise Attack", medium: "One kiss, no warning", text: "The guard saw it. The guard said nothing." },
  "069": { title: "The Two of Us, Again", medium: "A subject the museum keeps returning to", text: "Critics call it repetitive. The museum calls it the point." },
  "014": { title: "22,000 Mirrors", medium: "One mirror for every time I wrote I love you", text: "Close up you only see light. Step back, and it is us." },
  "057": { title: "Caught Smiling", medium: "Taken half a second too early", text: "This is what you look like when you think nobody is looking. Somebody was." },
  "055": { title: "The Note", medium: "Ink on paper. Insured for everything I have", text: "Never on display anywhere else. Read it slowly." },
};

/** behind glass: break it when it is needed */
export const cases: { when: string; short: string; photo: string; text: string[] }[] = [
  { when: "you miss me", short: "Missing me", photo: "014", text: ["Then we have the same problem.", "Your place is still free. Same shoulder, same height, same person. I have not rented it to anybody.", "Close your eyes and count to ten. I am doing the same thing, wherever I am. Then call me. I will pretend I was not already holding the phone."] },
  { when: "you cannot sleep", short: "Wide awake", photo: "044", text: ["Lie down. I will tell you the most boring story I know.", "Once there was a car with two people in it, and nowhere to be. The street lights went past. One. And one more. And one more. Nobody talked, and it was not awkward. It was the best part.", "One more light. One more. You are in that car now. Go to sleep, Dewuu."] },
  { when: "you are sad and do not know why", short: "Sad, no reason", photo: "016", text: ["You do not need a reason. Museums close on some days too, and nobody asks them why.", "You do not have to be funny today, or okay, or pretty (too late, you are). Drink some water. Put on something soft.", "I am not here to fix it. I am here to sit next to you until it stops."] },
  { when: "we had a fight", short: "We had a fight", photo: "049", text: ["If you are reading this, I am probably being an idiot somewhere nearby.", "Whatever it was about, it is smaller than us. I would rather lose this one, and the next one, and stay.", "I am sorry for my part. Also for the part I do not understand yet. Explain it to me. Slowly. With snacks. Come here."] },
  { when: "you need to laugh", short: "Need a laugh", photo: "047", text: ["Please look at this picture for five full seconds.", "We took it. Then we looked at it and said: yes. This one. Keep it.", "That is us. That is who you picked. It is far too late for a refund."] },
  { when: "you think you are not enough", short: "Not enough", photo: "042", text: ["Go back to Room 1 and look at the big one with all the lights.", "Everybody else sees the lights. I see who is standing in front of them.", "I built a whole palace and had nothing to put in it except you, and it was full. You are not \u201cenough\u201d. Enough is a word for salt. You are the whole museum."] },
];

export const curator = {
  title: "A word from the curator",
  text: [
    "My Dewuu,",
    "People build museums for things that are over. I built this one for something that is still going on.",
    "Nothing in here is worth much to anybody else: blurry cars, bad angles, the same two faces thirty times. To me it is the most valuable collection in the world, and I was there for all of it.",
    "I wrote I love you 22,000 times and it still felt like too few. So I turned every one of them into a mirror, and then into a lantern, just to see how much it really is. It is a lot. It is not enough.",
    "One frame is still empty. I left it for whatever we do next.",
  ],
  sign: "Adarsh",
  under: "curator, night guard, biggest fan",
};

/** the paper both of them sign, each on their own phone */
export const deed = {
  top: "Deed of the Museum",
  title: "Ours",
  text: "This museum, every picture in it and the empty frame at the end belong to both of us in equal parts, forever. It may not be sold, closed or divided. Visiting hours: always.",
  under: ["founder and curator", "founder and reason"] as [string, string],
  no: "No. 22,000",
};

export const song = { box: false, file: "/music.mp3", youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"], title: "Jiya Dhadak Dhadak", startAt: 0, why: "My heart goes dhadak dhadak every time your name lights up my phone. This is the only correct background music." };

export const rules = ["Please touch everything.", "Flash is allowed. Kisses too.", "No running, unless it is towards me.", "The exit is hard to find on purpose."];
