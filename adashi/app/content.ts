// ─────────────────────────────────────────────────────────────
//  ADASHI — everything personal lives in this one file.
//  Photos are /public/photos/full/NNN.jpg and /public/photos/thumbs/NNN.jpg
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "ADASHI",
  tagline: "A love story, in motion",
  from: "Me",
  to: "You",
  total: 22000,
  languages: 117,
};

export const full = (id: string) => `/photos/full/${id}.jpg`;
export const thumb = (id: string) => `/photos/thumbs/${id}.jpg`;

// Little notes for the photos that have one (shown in the lightbox, the flipbook and the lists)
export const captions: Record<string, string> = {
  "000": "you + every plushie in the store 🧸",
  "004": "holding them like babies 🥹",
  "005": "that café pout… still cute 😤",
  "008": "arcade date, Stitch approved 💙",
  "014": "head on my shoulder = home",
  "017": "auto rides & that smile",
  "021": "lost in thought, I was lost in you",
  "022": "sips & sunshine ☀️",
  "029": "best seat in the world: next to you",
  "031": "golden hour looks good on you",
  "033": "main character walk 🎬",
  "035": "sleepy-head mornings",
  "037": "miles apart, still on call 📞",
  "038": "night out, matching hearts",
  "040": "garba night: we ate 💃🕺",
  "042": "prettiest pair at garba",
  "043": "blurry, but so are my feelings 🥴",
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
  "058": "my favourite frame",
  "060": "tongues out, hearts out 😛",
  "064": "us, as always",
  "067": "silly is our love language",
  "069": "the two of us ♡",
  "070": "pink light, prettier you 🌸",
};

export const ALL = Array.from({ length: 71 }, (_, i) => String(i).padStart(3, "0"));

export const hero = { wide: "038", tall: "042" };

export const loaderFlicker = ["004", "014", "022", "031", "040", "046", "048", "053", "056", "060", "069", "070"];

export const manifesto = {
  pills: ["014", "056", "049"],
};

export const chapters = [
  { id: "004", title: "The plushie aisle", note: "you + every plushie in the store 🧸" },
  { id: "008", title: "Arcade date", note: "Stitch approved, obviously 💙" },
  { id: "014", title: "Head on my shoulder", note: "the exact feeling of home" },
  { id: "017", title: "Auto rides", note: "the bumpiest roads, the best smile" },
  { id: "022", title: "Sips & sunshine", note: "you, a cold drink, a warm day ☀️" },
  { id: "031", title: "Golden hour", note: "it looks good on you. everything does" },
  { id: "037", title: "Miles apart", note: "still on call, still yours 📞" },
  { id: "038", title: "Night out", note: "matching hearts, matching smiles" },
  { id: "042", title: "Garba night", note: "prettiest pair in the whole place 💃🕺" },
  { id: "053", title: "Festival lights", note: "festival lights, festival kisses ✨" },
  { id: "069", title: "Us, as always", note: "and the best part: it's only chapter one" },
];

export const ring = [
  "000", "005", "008", "014", "017", "022", "030", "033", "034", "038", "040", "042",
  "045", "046", "048", "049", "050", "053", "054", "056", "060", "064", "069", "070",
];

export const moments = [
  "005", "021", "035", "033", "043", "046", "047", "048", "049", "054", "056", "060", "067", "070",
];

export const reasons = [
  { text: "The way you laugh at everything", id: "056" },
  { text: "Your “I’m fine” pout", id: "005" },
  { text: "How you hug plushies like babies", id: "004" },
  { text: "Garba nights with you", id: "042" },
  { text: "Your voice on late-night calls", id: "037" },
  { text: "Your sunshine energy", id: "031" },
  { text: "How every place feels like home with you", id: "049" },
  { text: "Simply because you’re you", id: "069" },
];

export const letter = {
  photo: "055",
  greeting: "My love,",
  body: [
    "I couldn't find one way to tell you how much you mean to me, so I found 117 of them. Then I wrote them 22,000 times, because once never feels like enough.",
    "This little website is every photo we have, every silly face, every late-night call, every festival light. I kept all of it, because every single one is a moment I fell for you again.",
    "Thank you for being my calm, my chaos, my favourite hello and my hardest goodbye.",
  ],
  signoff: "Forever yours",
};

export const music = {
  file: "/music.mp3",
  youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"],
  title: "Jiya Dhadak Dhadak",
  startAt: 0,
};
