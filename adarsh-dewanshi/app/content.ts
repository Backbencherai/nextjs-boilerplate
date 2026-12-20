// ─────────────────────────────────────────────────────────────
//  Adarsh × Dewanshi — everything personal lives in this file.
//  Only photos with both of them are used.
//  Photos: /public/photos/full/NNN.jpg and /public/photos/thumbs/NNN.jpg
// ─────────────────────────────────────────────────────────────

export const us = {
  him: "Adarsh",
  her: "Dewanshi",
  nickname: "Dewuuu",
  monogram: "A♥D",
  total: 22000,
  languages: 117,
};

export const full = (id: string) => `/photos/full/${id}.jpg`;
export const thumb = (id: string) => `/photos/thumbs/${id}.jpg`;

/** every photo of the two of them */
export const BOTH = [
  "014", "015", "016", "038", "039", "040", "041", "042", "043", "044", "046", "047", "048", "049", "050",
  "051", "052", "053", "054", "055", "056", "057", "058", "059", "060", "061", "062", "063", "064", "069",
];

export const captions: Record<string, string> = {
  "014": "head on my shoulder = home",
  "015": "my favourite place to rest",
  "016": "eyes closed, heart wide open",
  "038": "night out, matching hearts",
  "039": "same night, same smile",
  "040": "garba night: we ate 💃🕺",
  "041": "spin me around again",
  "042": "prettiest pair at garba",
  "043": "blurry, but so are my feelings 🥴",
  "044": "late drives, loud songs",
  "046": "upside down & still in love 🙃",
  "047": "that face 😂",
  "048": "surprise kiss attack 😘",
  "049": "sofa, us, nothing else needed",
  "050": "I love uuu smm 🫶",
  "051": "our little scrapbook",
  "052": "I love uu smm babyyy 🥺",
  "053": "festival lights, festival kisses ✨",
  "054": "hold me like that forever",
  "055": "the note I'll keep forever 💌",
  "056": "you laugh, I melt",
  "057": "caught you smiling",
  "058": "my favourite frame",
  "059": "peace, love, us ✌️",
  "060": "tongues out, hearts out 😛",
  "061": "pretending to be serious",
  "062": "the 'one more' photo",
  "063": "and another one",
  "064": "us, as always",
  "069": "the two of us ♡",
};

/** the photo written in 22,000 i love yous: one for wider screens, one for phones.
    focus = what to keep when the photo is cropped; zoom = where the camera moves in (0..1) */
export const mosaic = {
  wide: { id: "038", focus: [0.5, 0.4], zoom: [0.71, 0.21] },
  tall: { id: "014", focus: [0.5, 0.42], zoom: [0.7, 0.5] },
};

/** polaroids tossed around the names */
export const heroPolaroids = ["042", "014", "056", "053", "069", "048"];

/** hung on the string of fairy lights */
export const story = [
  { id: "014", note: "where it all started: head on my shoulder" },
  { id: "048", note: "surprise kiss attack 😘" },
  { id: "038", note: "night out, matching hearts" },
  { id: "044", note: "late drives, loud songs" },
  { id: "040", note: "garba night: we ate 💃🕺" },
  { id: "053", note: "festival lights, festival kisses ✨" },
  { id: "046", note: "upside down & still in love 🙃" },
  { id: "069", note: "and still, the two of us ♡" },
];

/** the burst of selfies, played as a stop-motion photo booth */
export const booth = ["056", "057", "058", "059", "060", "061", "062", "063", "064"];

/** the little book: each leaf has a front (right page) and a back (left page) */
export type Page = { photo?: string; note: string; kind?: "cover" | "inside" | "end" };
export const book: { front: Page; back: Page }[] = [
  { front: { kind: "cover", note: "our little book" }, back: { kind: "inside", note: "this book belongs to Adarsh & Dewanshi. if found, please return to each other ♡" } },
  { front: { photo: "053", note: "festival lights, festival kisses ✨" }, back: { photo: "054", note: "hold me like that forever" } },
  { front: { photo: "040", note: "garba night: we ate 💃🕺" }, back: { photo: "042", note: "prettiest pair at garba" } },
  { front: { photo: "038", note: "night out, matching hearts" }, back: { photo: "039", note: "same night, same smile" } },
  { front: { photo: "048", note: "surprise kiss attack 😘" }, back: { photo: "049", note: "sofa, us, nothing else needed" } },
  { front: { photo: "050", note: "the pages you made ♡" }, back: { kind: "end", note: "to be continued… we have so many pages left" } },
];

/** the pile of polaroids on the blanket */
export const pile = ["015", "016", "039", "041", "042", "044", "047", "051", "052", "061", "064", "069"];
export const backs: Record<string, string> = {
  "015": "you fell asleep like this. I didn't move for an hour.",
  "016": "my shoulder is yours. forever booked.",
  "039": "the night I couldn't stop looking at you",
  "041": "you, in lights. me, in love.",
  "042": "best dressed couple. obviously.",
  "044": "you choose the songs, I drive. deal.",
  "047": "this face. this exact face. 😂",
  "051": "you made these and I kept every one",
  "052": "I love uu smm babyyy (I mean it more every day)",
  "061": "serious face lasted 0.4 seconds",
  "064": "same pose, every time, never boring",
  "069": "the two of us. my favourite sentence.",
};

export const reasons = [
  { text: "the way you laugh at everything", id: "056" },
  { text: "your “I’m fine” pout", id: "060" },
  { text: "garba nights with you", id: "042" },
  { text: "your head on my shoulder", id: "014" },
  { text: "festival lights in your eyes", id: "053" },
  { text: "how every place feels like home with you", id: "049" },
  { text: "our silly, endless selfies", id: "064" },
  { text: "simply because you’re you", id: "069" },
];

export const letter = {
  photo: "055",
  greeting: "My Dewuuu,",
  body: [
    "I couldn't find one way to tell you how much you mean to me, so I found 117 of them. Then I wrote them 22,000 times, because once never feels like enough.",
    "This little scrapbook is every photo of us: every silly face, every late drive, every garba night, every festival light. I kept all of it, because every single one is a moment I fell for you again.",
    "Thank you for being my calm, my chaos, my favourite hello and my hardest goodbye. I'm so lucky it's you.",
  ],
  signoff: "forever yours,",
};

export const question = {
  photo: "054",
  ask: "Dewanshi, will you keep making memories with me?",
  yes: "Yes ♡",
  noes: ["No", "are you sure?", "try again 😤", "nope", "wrong button", "not an option", "nice try", "🙅‍♀️"],
  after: "I knew it 🥹",
};

export const music = {
  file: "/music.mp3",
  youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"],
  title: "Jiya Dhadak Dhadak",
  startAt: 0,
};

/** chapter: do you remember? six pairs of photos to match */
export const memory = ["015", "041", "049", "054", "059", "062"];

/** chapter: your turn. she says it back */
export const sayit = {
  prompt: "type it here…",
  examples: ["te amo", "je t'aime", "saranghae", "hu tane prem karu chu", "main tumse pyar karti hoon", "aishiteru", "ti amo", "ich liebe dich"],
};

/** chapter: a bouquet that never wilts. every flower hides a card */
export const bouquet = {
  tag: "for Dewanshi ♡",
  cards: [
    "my heart goes dhadak dhadak for you",
    "you’re my favourite notification",
    "I’d pick you in every universe",
    "home is wherever you are",
    "you make normal days feel like garba nights",
    "still can’t believe I get to love you",
    "you’re the best thing I ever took a photo of",
    "my favourite place is right next to you",
    "I’ll love you in 117 languages, and in the ones nobody has invented yet",
  ],
};

/** chapter: love coupons. redeemable forever */
export const coupons = [
  { icon: "🤗", title: "one long hug", small: "no time limit. I’m not letting go first." },
  { icon: "🚗", title: "a late night drive", small: "your playlist, windows down, loud songs." },
  { icon: "💃", title: "a garba night", small: "I dance all night. zero complaints." },
  { icon: "🥞", title: "breakfast in bed", small: "made by me. edible, probably." },
  { icon: "🙇", title: "I say sorry first", small: "even if you started it 😤" },
  { icon: "✅", title: "a whole day of yes", small: "anything you want. (within reason. mostly.)" },
  { icon: "🎬", title: "movie night", small: "you pick the movie. I stay awake." },
  { icon: "🎁", title: "a surprise date", small: "planned by me. you just show up cute." },
];

/** chapter: open when… six letters for six moments */
export const openWhen = [
  {
    when: "you miss me",
    photo: "014",
    note: [
      "Close your eyes. Feel that on your shoulder? That's where my head goes when I miss you too.",
      "Look at this photo and count to 22,000. I'll be there before you finish.",
    ],
  },
  {
    when: "you can’t sleep",
    photo: "044",
    note: [
      "Put the phone down after this one, okay? Think of our late drives: windows down, your song on, my hand in yours.",
      "You're safe. You're loved. Goodnight, Dewuuu.",
    ],
  },
  {
    when: "you’re sad",
    photo: "016",
    note: [
      "You don't have to be okay right now. You don't have to explain anything.",
      "Just remember there's someone who thinks you're the best thing that ever happened to him, and he isn't going anywhere.",
    ],
  },
  {
    when: "we’ve had a fight",
    photo: "049",
    note: [
      "If you're reading this, I'm probably being stupid. I'm sorry.",
      "I'd rather lose every argument than lose one minute with you. Come here.",
    ],
  },
  {
    when: "you need a laugh",
    photo: "047",
    note: [
      "Exhibit A: this face. 😂 You're welcome.",
      "Now go find the polaroid in the pile where someone tried to look serious. It lasted 0.4 seconds.",
    ],
  },
  {
    when: "you feel like you’re not enough",
    photo: "069",
    note: [
      "You are enough. You are 117 languages of enough, 22,000 times over.",
      "You're not a page in my story. You're the whole scrapbook.",
    ],
  },
];
