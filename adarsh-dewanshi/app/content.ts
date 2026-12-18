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
