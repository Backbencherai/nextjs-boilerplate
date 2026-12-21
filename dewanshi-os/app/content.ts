// ─────────────────────────────────────────────────────────────
//  DewanshiOS: everything personal lives in this file.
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

/** wallpapers: photos that crop well on a phone (tall) and on a laptop (wide) */
export const wallpapers = [
  { id: "069", label: "the two of us" },
  { id: "014", label: "head on my shoulder" },
  { id: "053", label: "festival lights" },
  { id: "038", label: "night out" },
  { id: "042", label: "garba night" },
  { id: "056", label: "you laugh, I melt" },
];

/** albums in Photos */
export const albums = [
  { id: "cuddles", name: "Head on my shoulder", ids: ["014", "015", "016", "049", "054", "069"] },
  { id: "garba", name: "Garba nights", ids: ["040", "041", "042"] },
  { id: "nights", name: "Nights out", ids: ["038", "039", "043", "044", "053"] },
  { id: "selfies", name: "Selfie spam", ids: ["056", "057", "058", "059", "060", "061", "062", "063", "064"] },
  { id: "silly", name: "Silly us", ids: ["046", "047", "048", "060", "061"] },
  { id: "notes", name: "Little notes", ids: ["050", "051", "052", "055"] },
];

/** Memories: little films made of photos */
export const memories = [
  {
    id: "sofar",
    title: "Us, so far",
    sub: "a film in eight photos",
    cover: "069",
    slides: [
      { id: "014", note: "where it all started: head on my shoulder" },
      { id: "048", note: "surprise kiss attack 😘" },
      { id: "038", note: "night out, matching hearts" },
      { id: "044", note: "late drives, loud songs" },
      { id: "040", note: "garba night: we ate 💃🕺" },
      { id: "053", note: "festival lights, festival kisses ✨" },
      { id: "046", note: "upside down & still in love 🙃" },
      { id: "069", note: "and still, the two of us ♡" },
    ],
  },
  {
    id: "garba",
    title: "Garba nights",
    sub: "spin me around again",
    cover: "042",
    slides: [
      { id: "042", note: "prettiest pair at garba" },
      { id: "040", note: "we ate 💃🕺" },
      { id: "041", note: "spin me around again" },
    ],
  },
  {
    id: "burst",
    title: "Selfie spam",
    sub: "nine photos in four seconds",
    cover: "056",
    fast: true,
    slides: ["056", "057", "058", "059", "060", "061", "062", "063", "064"].map((id) => ({ id, note: "" })),
  },
];

/** Messages: the first thing he says, then how he answers */
export const chat = {
  name: "Adarsh",
  avatar: "014",
  script: [
    { text: "hey you 🙈" },
    { text: "so… I made you something" },
    { text: "it's a whole phone. just for you" },
    { photo: "069" },
    { text: "every app in here is about us" },
    { text: "Photos has every picture of us. Music has our song. Mail has letters for the hard days" },
    { text: "and Translate can say it in 117 languages", link: "translate" },
    { text: "because I said it 22,000 times and it still wasn't enough" },
    { text: "I love you, Dewuuu ♥" },
  ] as { text?: string; photo?: string; link?: string }[],
  quick: ["I love you too ♥", "you made this?? 🥹", "send a photo", "miss you"],
  /** first matching rule answers; {lang} is filled in when she says it in a language */
  rules: [
    { match: ["love you too", "love u too", "luv u too", "love you more"], reply: ["that's 22,001 then 🥹", "no, I love you MORE", "screenshotting this. forever."] },
    { match: ["made this", "you made", "how did you"], reply: ["every single pixel 😌", "took me a while. you're worth every minute"] },
    { match: ["photo", "pic", "picture"], photo: true, reply: ["here 📸", "my favourite one", "look at us 🥹"] },
    { match: ["miss"], reply: ["come here then 🫂", "open Mail, there's a letter for exactly this", "miss you more. always"] },
    { match: ["sorry"], reply: ["already forgiven ♥", "come here"] },
    { match: ["cute", "sweet", "aww"], reply: ["no YOU are", "only for you 🙈"] },
    { match: ["hi", "hey", "hello", "hii"], reply: ["hiii you 🙈", "hey cutie"] },
    { match: ["?"], reply: ["the answer is always you", "yes. whatever it is, yes"] },
  ],
  sayit: ["{lang}?! 🥹 that's one of my 117", "{lang}! say it again, I'll never get bored", "{lang}. my heart went dhadak dhadak"],
  fallback: ["noted ♥ (screenshotting this)", "you're so cute when you text me", "say that again, but in Gujarati 😌", "hehe 🙈", "🥹🥹🥹"],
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
    "So I built you a whole little world instead. Every app in here is us: every silly face, every late drive, every garba night, every festival light. I kept all of it, because every single one is a moment I fell for you again.",
    "Thank you for being my calm, my chaos, my favourite hello and my hardest goodbye. I'm so lucky it's you.",
  ],
  signoff: "forever yours,",
};

/** the backs of the polaroids, kept as little notes */
export const littleNotes = [
  "you fell asleep on my shoulder once. I didn't move for an hour.",
  "my shoulder is yours. forever booked.",
  "the night I couldn't stop looking at you",
  "you, in lights. me, in love.",
  "you choose the songs, I drive. deal.",
  "serious face lasted 0.4 seconds",
  "same pose, every time, never boring",
  "the two of us. my favourite sentence.",
];

export const music = {
  file: "/music.mp3",
  youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"],
  title: "Jiya Dhadak Dhadak",
  sub: "our song · on repeat",
  art: "069",
  why: "because my heart goes dhadak dhadak every single time your name lights up my phone",
  startAt: 0,
};

/** Notes: a list we make together; she ticks them off */
export const bucket = [
  "a road trip with no plan at all",
  "learn one garba step I can actually do",
  "watch the sunrise together, awake for once",
  "cook something together that doesn't burn",
  "a photo of us in every new city",
  "slow dance in the kitchen",
  "a letter from me, every single year",
  "build a home that feels like us",
];

/** Wallet: love coupons, redeemable forever */
export const coupons = [
  { icon: "🤗", title: "One long hug", small: "No time limit. I’m not letting go first.", tone: "rose" },
  { icon: "🚗", title: "A late night drive", small: "Your playlist, windows down, loud songs.", tone: "night" },
  { icon: "💃", title: "A garba night", small: "I dance all night. Zero complaints.", tone: "gold" },
  { icon: "🥞", title: "Breakfast in bed", small: "Made by me. Edible, probably.", tone: "peach" },
  { icon: "🙇", title: "I say sorry first", small: "Even if you started it 😤", tone: "sky" },
  { icon: "✅", title: "A whole day of yes", small: "Anything you want. (Within reason. Mostly.)", tone: "mint" },
  { icon: "🎬", title: "Movie night", small: "You pick the movie. I stay awake.", tone: "plum" },
];
export const mystery = { icon: "🎁", title: "A surprise date", small: "Planned by me. You just show up cute.", tone: "rose" };

/** Mail: open when… six letters for six moments */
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
    note: ["If you're reading this, I'm probably being stupid. I'm sorry.", "I'd rather lose every argument than lose one minute with you. Come here."],
  },
  {
    when: "you need a laugh",
    photo: "047",
    note: ["Exhibit A: this face. 😂 You're welcome.", "Now open Photos and find the one where someone tried to look serious. It lasted 0.4 seconds."],
  },
  {
    when: "you feel like you’re not enough",
    photo: "069",
    note: ["You are enough. You are 117 languages of enough, 22,000 times over.", "You're not a page in my story. You're the whole book."],
  },
];

/** Flowers: a bouquet that never wilts. every flower hides a card */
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

/** Games: six pairs for Memory, each from a different day so no two cards look alike */
export const memoryPairs = ["015", "041", "049", "054", "059", "038"];

/** Software Update: the question */
export const forever = {
  name: "Forever 1.0",
  by: "Adarsh",
  size: "22,000 I love yous",
  ask: "Dewanshi, will you keep making memories with me?",
  news: [
    "Me, every single day",
    "Unlimited hugs, no daily limit",
    "More garba nights, late drives and selfie spam",
    "A lifetime warranty on my love",
    "Fixes the bug where you ever doubted it",
  ],
  steps: ["Copying 30 photos of us", "Translating into 117 languages", "Writing 22,000 I love yous", "Installing forever"],
  later: ["Later", "are you sure?", "try again 😤", "nope", "wrong button", "not an option", "nice try", "🙅‍♀️"],
  done: "Forever 1.0 is installed. There is no uninstall option ♥",
};

/** the little messages that pop up while she looks around */
export const pings = {
  hello: "hey you 🙈 I made you something. open Messages ♥",
  update: "Forever 1.0 is ready to install.",
};
