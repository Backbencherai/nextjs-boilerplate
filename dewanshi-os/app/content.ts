// ─────────────────────────────────────────────────────────────
//  DewanshiOS: everything personal lives in this file.
//  Only photos with both of them are used.
//  Photos: /public/photos/full/NNN.jpg and /public/photos/thumbs/NNN.jpg
// ─────────────────────────────────────────────────────────────

export const us = {
  from: "Adarsh",
  her: "Dewanshi",
  nickname: "Dewuuu",
  monogram: "A♥D",
  total: 22000,
  languages: 117,
};

export const full = (id: string) => `/photos/full/${id}.jpg`;
export const thumb = (id: string) => `/photos/thumbs/${id}.jpg`;

/** the opening: a gate, the gods, a seed, a storm of words, a flower, and us */
export const opening = {
  aria: "DewanshiOS is starting",
  forHer: "for Dewanshi",
  /** under her name, on the first page */
  inside: "22,000 “I love you”s are waiting inside",
  forWhom: "for",
  only: "it only grows for you",
  tap: "Tap the seed",
  wait: "planting it…",
  first: "I love you",
  second: "once never felt like enough.",
  times: "times I wrote it",
  bloom: "so I grew you something.",
  dive: "every petal says the same thing.",
  photo: "and every single one is about you.",
  /** the word the camera falls into */
  hero: "Gujarati",
  /** before the seed: the gods, their tears, the fall */
  heaven: ["Even the gods heard it, 22,000 times.", "They looked down, and saw us.", "They were so happy that they cried.", "All their tears became one,", "and it fell all the way down to you."],
  /** the first page: the golden gate, still closed */
  begin: "Tap to open",
  /** over the seed, when it hangs above the garden */
  mine: "This one is for you.",
};

/** every photo of the two of them */
export const BOTH = [
  "038", "014", "042", "053", "049", "059", "044", "040", "050", "062",
  "015", "039", "041", "054", "046", "058", "051", "043", "064", "016",
  "047", "060", "052", "061", "055", "063", "069", "056", "048", "057",
];

/** each photo's shape (width ÷ height) and the point between their two faces, so no crop ever cuts one off */
const SHAPE: Record<string, [number, number, number]> = {
  "014": [0.563, 0.57, 0.42], "015": [0.563, 0.57, 0.42], "016": [0.563, 0.57, 0.42],
  "038": [1.508, 0.6, 0.3], "039": [1.547, 0.57, 0.37], "040": [0.75, 0.55, 0.23],
  "041": [0.666, 0.46, 0.47], "042": [0.75, 0.49, 0.34], "043": [1.137, 0.53, 0.44],
  "044": [2.171, 0.55, 0.42], "046": [0.563, 0.68, 0.45], "047": [0.461, 0.6, 0.4],
  "048": [2.171, 0.43, 0.52], "049": [2.171, 0.42, 0.5], "050": [0.563, 0.5, 0.4],
  "051": [0.563, 0.5, 0.4], "052": [0.563, 0.5, 0.4], "053": [0.562, 0.48, 0.58],
  "054": [0.563, 0.5, 0.56], "055": [0.563, 0.5, 0.4], "056": [0.461, 0.46, 0.47],
  "057": [0.461, 0.46, 0.47], "058": [0.461, 0.6, 0.5], "059": [0.461, 0.5, 0.47],
  "060": [0.461, 0.53, 0.5], "061": [0.461, 0.6, 0.44], "062": [0.461, 0.59, 0.48],
  "063": [0.461, 0.6, 0.4], "064": [0.461, 0.63, 0.38], "069": [1.294, 0.43, 0.42],
};
export const ratio = (id: string) => SHAPE[id]?.[0] ?? 0.75;
export const focus = (id: string) => [SHAPE[id]?.[1] ?? 0.5, SHAPE[id]?.[2] ?? 0.42] as const;
/** the part of a photo that fills a page of this shape (x, y, width, height from 0 to 1), with both faces in it */
export function cropFor(id: string, want: number): [number, number, number, number] {
  const r = ratio(id);
  const [x, y] = focus(id);
  const w = r > want ? want / r : 1;
  const h = r > want ? 1 : r / want;
  const at = (f: number, part: number, mid: number) => Math.min(1 - part, Math.max(0, f - part * mid));
  return [at(x, w, 0.5), at(y, h, 0.46), w, h];
}
/** where to hold a photo inside a box of this shape (for object-position) */
export function facePos(id: string, box = 1) {
  const r = ratio(id);
  const [x, y] = focus(id);
  const at = (f: number, big: number) => Math.round(Math.min(1, Math.max(0, (f * big - 0.5) / (big - 1 || 1))) * 1000) / 10;
  return r > box ? `${at(x, r / box)}% 50%` : `50% ${at(y, box / r)}%`;
}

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

/** wallpapers: her flower, then photos that crop well on a phone (tall) and on a laptop (wide) */
export const wallpapers = [
  { id: "flower", label: "your flower" },
  { id: "014", label: "head on my shoulder" },
  { id: "038", label: "night out" },
  { id: "053", label: "festival lights" },
  { id: "042", label: "garba night" },
  { id: "049", label: "sofa, us, nothing else needed" },
];

/** the "featured photo", a different one every day */
export const best = ["038", "042", "014", "053", "059", "040", "049", "054", "039", "062", "041", "064"];

/** albums in Photos */
export const albums = [
  { id: "cuddles", name: "Head on my shoulder", ids: ["014", "015", "016", "049", "054", "069"] },
  { id: "garba", name: "Garba nights", ids: ["040", "041", "042"] },
  { id: "nights", name: "Nights out", ids: ["038", "039", "043", "044", "053"] },
  { id: "selfies", name: "Selfie spam", ids: ["059", "058", "060", "061", "062", "063", "064", "056", "057"] },
  { id: "silly", name: "Silly us", ids: ["046", "047", "048", "060", "061"] },
  { id: "notes", name: "Little notes", ids: ["050", "051", "052", "055"] },
];

/** Memories: little films made of photos */
export const memories = [
  {
    id: "sofar",
    title: "Us, so far",
    sub: "a film in eight photos",
    cover: "053",
    slides: [
      { id: "014", note: "where it all started: head on my shoulder" },
      { id: "049", note: "sofa, us, nothing else needed" },
      { id: "038", note: "night out, matching hearts" },
      { id: "044", note: "late drives, loud songs" },
      { id: "040", note: "garba night: we ate 💃🕺" },
      { id: "053", note: "festival lights, festival kisses ✨" },
      { id: "046", note: "upside down & still in love 🙃" },
      { id: "054", note: "and still, the two of us ♡" },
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
    cover: "059",
    fast: true,
    slides: ["058", "059", "060", "061", "062", "063", "064", "056", "057"].map((id) => ({ id, note: "" })),
  },
];

/** Messages: the first thing Adarsh says, and the answers after that */
export const chat = {
  name: "Adarsh",
  avatar: "014",
  script: [
    { text: "hey you 🙈" },
    { text: "so… I made you something" },
    { text: "it's a whole phone. just for you" },
    { photo: "038" },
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
  { text: "simply because you’re you", id: "039" },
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
  art: "038",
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
      "Just remember that you're the best thing that ever happened to me, and I'm not going anywhere.",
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
    photo: "042",
    note: ["You are enough. You are 117 languages of enough, 22,000 times over.", "You're not a page in my story. You're the whole book."],
  },
];

/** Flowers: a bouquet that never wilts. every flower hides a card */
export const bouquet = {
  tag: "for Dewanshi ♡",
  /** the nine flowers and what each one says in the old language of flowers */
  flowers: [
    ["Red rose", "I love you"],
    ["Peony", "a long, happy life together"],
    ["Daisy", "loyal love"],
    ["Peach ranunculus", "you dazzle me"],
    ["Blush rose", "how gentle you are"],
    ["Pink rose", "thank you for being you"],
    ["Cream ranunculus", "you still dazzle me"],
    ["Tulip", "perfect love"],
    ["Little daisy", "every petal says yes"],
  ],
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
  warn: "Do not turn off your heart.",
  /** what the film says while the words fly */
  beat: "dhadak dhadak. that one is yours.",
  road: "no expiry date. no end.",
  title: "Forever 1.0 is installed.",
  done: "There is no uninstall option ♥",
  /** and then they both sign for it, each on their own phone */
  sign: {
    ask: "One last thing",
    where: "It lives in Software Update, whenever you want to look at it.",
    chat: "and you SIGNED it 🥹 I’m framing this. no take-backs.",
  },
  /** what Adarsh writes when she comes back to her phone */
  chat: "wait. you installed Forever 1.0?? 🥹 there’s no uninstall option. I checked.",
  gift: "look in the 22,000 app too. it learned a new shape 👀",
  ping: "you installed Forever 1.0?? 🥹",
  paper: {
    top: "Certificate of",
    title: "Forever",
    says: "This is to certify that",
    text: ["installed Forever 1.0 in each other’s hearts.", "It runs every day, in 117 languages,", "and it cannot be uninstalled."] as [string, string, string],
    no: "No. 22,000",
    /** under Adarsh's name, and under Dewanshi's */
    under: ["who wrote it 22,000 times", "who said yes"],
  },
};

/** thirty photos in the shape of a heart: the ones first in this list sit in the middle */
export const heartPhotos = "038 014 042 053 049 059 040 054 039 062 044 041 016 064 058 015 060 056 057 047 046 043 050 052 051 055 069 048 061 063".split(" ");

/** the little messages that pop up while she looks around */
export const pings = {
  hello: "hey you 🙈 I made you something ♥",
  update: "Forever 1.0 is ready to install.",
};

/** the 22,000 app: the same words, in every shape they can take */
export const words = {
  title: "22,000",
  sub: "I love yous, in 117 languages",
  shapes: [
    { id: "flower", label: "Flower", line: "I grew it for you. it never needs water." },
    { id: "world", label: "World", line: "every one of them, where people really say it" },
    { id: "heart", label: "Heart", line: "this is what mine is made of" },
    { id: "names", label: "A♥D", line: "our names, spelled in I love yous" },
    { id: "photo", label: "Us", line: "look closely. it’s all words." },
    // only there once Forever 1.0 is installed
    { id: "forever", label: "Forever", line: "it just keeps going. like us." },
  ],
  hint: "drag to turn it, pinch to get closer, tap any word",
  hintDesk: "drag to turn it, scroll to get closer, click any word",
  /** photos the words can turn into, on a phone (tall) and on a computer (wide) */
  tall: ["014", "054", "053", "042", "016", "040", "059"],
  wide: ["038", "039", "049", "043", "044"],
};

/** Adarsh calls once while she is looking around, and she can call back from the Phone app.
    Put a recording called call.mp3 next to the site and the call plays that voice instead of the words. */
export const call = {
  file: "/call.mp3",
  name: "Adarsh",
  photo: "014",
  incoming: "is calling you ♥",
  outgoing: "ringing one happy heart…",
  script: ["hi. wait, don’t say anything yet.", "okay. so I wrote I love you 22,000 times…", "and I still had to call.", "you looked really pretty today, by the way.", "how do I know? you always do."],
  chips: [
    { say: "I love you", back: ["22,001.", "say it again? I wasn’t recording."] },
    { say: "are you okay? 😂", back: ["no. I’m in love. there’s no cure.", "don’t call a doctor. call me."] },
    { say: "come over", back: ["putting my shoes on.", "basically already at your door."] },
    { say: "say it in Gujarati", back: ["હું તને પ્રેમ કરું છું", "it means you’re stuck with me ♥"] },
  ],
  idle: ["…still here.", "no, you hang up first.", "I can hear you smiling."],
  muted: "you’re on mute, but I can still hear your heart",
  declined: "you declined me?? 😤 okay, calling again",
  missed: "missed you. literally. call me back?",
  ended: "I’ll call again in five minutes. or now.",
};

/** voicemails in the Phone app */
export const voicemails = [
  { title: "just wanted to hear your voice", secs: 14, text: "hey, it’s me. you’re probably busy. I just wanted to hear your voicemail because it’s your voice. okay bye. okay wait. I love you. okay bye." },
  { title: "about the garba step", secs: 21, text: "so I practised that one step at home. alone. in front of the mirror. it went very badly. you have to teach me again, and you’re not allowed to laugh. okay, you can laugh a little." },
  { title: "goodnight", secs: 9, text: "you fell asleep before I could say it, so I’m saying it here. goodnight, Dewuuu. dream about something nice. or about me. same thing." },
];

/** Our Story: a film she plays by scrolling. every scene opens like a line in a screenplay.
    "us" is the little original from the scrapbook note, the same moment as 053 and 054. */
export const story = {
  by: "a film by Adarsh",
  starring: "starring Dewanshi",
  hint: "scroll to play it",
  auto: "Play the film",
  shoulder: { slug: "Int. My shoulder", act: "She leans in. Adarsh forgets how words work.", note: "head on my shoulder = home" },
  sofa: {
    slug: "Int. Sofa",
    act: "Things we needed for a perfect day:",
    list: ["a plan", "a reservation", "good weather", "wifi"],
    note: "sofa, us, nothing else needed",
  },
  drive: {
    slug: "Ext. Road. Late.",
    act: "Nobody asks where we are going.",
    road: ["you pick", "the songs", "I take", "the long", "way home"],
    note: "late drives, loud songs",
  },
  garba: {
    slug: "Ext. Garba. Everyone is spinning.",
    act: "Adarsh only sees one person.",
    pics: ["040", "042", "041"],
    notes: ["garba night: we ate", "prettiest pair at garba", "spin me around again"],
  },
  lives: {
    slug: "Every lifetime",
    act: "Same kiss. Different centuries.",
    pics: ["053", "054", "us"],
    notes: ["as Shiv & Parvati", "as Radha & Krishna", "as us"],
    last: "in every lifetime, it’s you.",
  },
  selfies: {
    slug: "Int. Front camera",
    act: "Just one photo. That was the plan.",
    pics: ["058", "059", "060", "061", "062", "063", "064"],
    notes: ["one.", "one more.", "okay, last one.", "okay NOW the last one.", "you moved.", "you moved AGAIN.", "…one more?"],
    last: "seven photos. zero serious ones.",
  },
  flip: { slug: "The world, sideways", act: "Something about this one feels tilted.", note: "upside down & still in love 🙃" },
  night: { slug: "Ext. Night. Flash on.", act: "10 17 ’26", notes: ["the night I couldn’t stop looking at you", "same night, same smile"] },
  letter: { slug: "A note, folded twice", act: "Too much to say out loud. So it got written down.", cover: "Dewuuu", note: "the note I’ll keep forever" },
  credits: [
    { k: "starring", v: "Dewanshi" },
    { k: "also starring", v: "Adarsh" },
    { k: "directed by", v: "the way she laughs" },
    { k: "music", v: "Jiya Dhadak Dhadak" },
    { k: "at the wheel", v: "Adarsh, the long way home" },
    { k: "in charge of the songs", v: "Dewanshi, always" },
    { k: "stunts", v: "one garba step, attempted" },
    { k: "costumes", v: "three lifetimes" },
    { k: "photographs", v: "30" },
    { k: "languages", v: "117" },
    { k: "I love yous", v: "22,000" },
  ],
  harmed: "No hearts were harmed in the making of this film. One was stolen.",
  next: { title: "The next scene", empty: "this one is still empty", newest: "the newest one of us", take: "Take it now", again: "Watch it again" },
  /** the scenes menu */
  scenes: [
    { id: "shoulder", name: "My shoulder", pic: "014" },
    { id: "sofa", name: "The sofa", pic: "049" },
    { id: "drive", name: "Late drive", pic: "044" },
    { id: "garba", name: "Garba", pic: "042" },
    { id: "lives", name: "Every lifetime", pic: "053" },
    { id: "selfies", name: "One more", pic: "060" },
    { id: "flip", name: "Sideways", pic: "046" },
    { id: "night", name: "Flash on", pic: "038" },
    { id: "letter", name: "The note", pic: "055" },
    { id: "credits", name: "Credits", pic: "016" },
  ],
};
