// ─────────────────────────────────────────────────────────────
//  Everything personal lives here. Edit names, words and photos
//  in this one file — the whole site updates.
// ─────────────────────────────────────────────────────────────

export const content = {
  // Who it's from / who it's for
  from: "Me",
  to: "You",

  // How many times "I love you" was written (the flower is built from exactly this many)
  total: 22000,

  heroLine: "I wrote “I love you” 22,000 times…",
  heroSub: "Each one in one of 117 languages, and every single one placed, word by word, into a flower that grows only for you.",

  quote: ["Love has no language,", "yet every language knows how to express it."],

  // The story timeline
  story: [
    {
      n: "01",
      title: "One sentence",
      body: "It started with three small words I couldn't stop thinking: I love you.",
    },
    {
      n: "02",
      title: "117 languages",
      body: "English wasn't enough, so I learned to say it in 117 languages. Hindi, Japanese, Swahili, Welsh, Quechua…",
    },
    {
      n: "03",
      title: "22,000 times",
      body: "Then I kept writing it, again and again, until the words added up to 22,000.",
    },
    {
      n: "04",
      title: "One flower",
      body: "And I placed every single one, word by word, into a flower that blooms only for you.",
    },
  ],

  // Love cards: front shows a language, back shows your message + photo
  cards: [
    { lang: "Bengali", text: "আমি তোমাকে ভালোবাসি", message: "You are my favourite place to be.", photo: "/photos/038.jpg" },
    { lang: "French", text: "Je t'aime", message: "Every day with you feels like the first page of a love story.", photo: "/photos/042.jpg" },
    { lang: "Japanese", text: "愛してる", message: "You make the ordinary feel like magic.", photo: "/photos/049.jpg" },
    { lang: "Spanish", text: "Te amo", message: "Thank you for every laugh, every hug, every 'I'm here'.", photo: "/photos/056.jpg" },
    { lang: "Korean", text: "사랑해", message: "If I had to choose again, I'd choose you, in every language.", photo: "/photos/069.jpg" },
    { lang: "Italian", text: "Ti amo", message: "My heart learned 117 ways to say it, but it only ever means you.", photo: "/photos/014.jpg" },
  ],

  // Memory wall: every photo gets a little handwritten note
  photos: [
    { src: "/photos/000.jpg", caption: "you + every plushie in the store 🧸" },
    { src: "/photos/004.jpg", caption: "holding them like babies 🥹" },
    { src: "/photos/008.jpg", caption: "arcade date, Stitch approved 💙" },
    { src: "/photos/005.jpg", caption: "that café pout… still cute 😤" },
    { src: "/photos/014.jpg", caption: "head on my shoulder = home" },
    { src: "/photos/017.jpg", caption: "auto rides & that smile" },
    { src: "/photos/021.jpg", caption: "lost in thought, I was lost in you" },
    { src: "/photos/022.jpg", caption: "sips & sunshine ☀️" },
    { src: "/photos/029.jpg", caption: "best seat in the world: next to you" },
    { src: "/photos/031.jpg", caption: "golden hour looks good on you" },
    { src: "/photos/033.jpg", caption: "main character walk 🎬" },
    { src: "/photos/035.jpg", caption: "sleepy-head mornings" },
    { src: "/photos/037.jpg", caption: "miles apart, still on call 📞" },
    { src: "/photos/038.jpg", caption: "night out, matching hearts" },
    { src: "/photos/040.jpg", caption: "garba night: we ate 💃🕺" },
    { src: "/photos/042.jpg", caption: "prettiest pair at garba" },
    { src: "/photos/043.jpg", caption: "blurry, but so are my feelings 🥴" },
    { src: "/photos/046.jpg", caption: "upside down & still in love 🙃" },
    { src: "/photos/047.jpg", caption: "that face 😂" },
    { src: "/photos/048.jpg", caption: "surprise kiss attack 😘" },
    { src: "/photos/049.jpg", caption: "sofa, us, nothing else needed" },
    { src: "/photos/053.jpg", caption: "festival lights, festival kisses ✨" },
    { src: "/photos/054.jpg", caption: "hold me like that forever" },
    { src: "/photos/050.jpg", caption: "I love uuu smm 🫶" },
    { src: "/photos/051.jpg", caption: "our little scrapbook" },
    { src: "/photos/052.jpg", caption: "I love uu smm babyyy 🥺" },
    { src: "/photos/055.jpg", caption: "the note I'll keep forever 💌" },
    { src: "/photos/056.jpg", caption: "you laugh, I melt" },
    { src: "/photos/058.jpg", caption: "my favourite frame" },
    { src: "/photos/060.jpg", caption: "tongues out, hearts out 😛" },
    { src: "/photos/064.jpg", caption: "us, as always" },
    { src: "/photos/067.jpg", caption: "silly is our love language" },
    { src: "/photos/069.jpg", caption: "the two of us ♡" },
    { src: "/photos/070.jpg", caption: "pink light, prettier you 🌸" },
  ],

  // Scratch card: a hidden photo and line revealed by scratching
  secret: {
    photo: "/photos/048.jpg",
    line: "Every version of my future has you in it.",
  },

  // "Say it back": what pops out each time she holds the heart
  sayItBack: "Hold the heart to say it back.",

  // Heart mosaic: how many thumbnails are in /public/photos/mosaic (named 000.jpg, 001.jpg, …)
  mosaicCount: 71,

  // The letter inside the envelope
  letter: [
    "My love,",
    "I couldn't find one way to tell you how much you mean to me, so I found 117 of them. Then I wrote them 22,000 times, because once never feels like enough.",
    "Every word in that flower is a moment I thought of you. Every petal is a promise. Some of the words I can't even pronounce, but I know what they mean, because they all mean you.",
    "Thank you for being my calm, my chaos, my favourite hello and my hardest goodbye.",
  ],
  signoff: "Forever yours",

  // Background song. If /public/music.mp3 exists it is used; otherwise the song streams
  // from YouTube, trying these videos in order until one allows embedding.
  music: "/music.mp3",
  youtube: ["XzYriUsG7Ro", "iasxMdSu7Jo", "lAGux3uoGco", "I6ZHmeT_8rQ"],
  songTitle: "Jiya Dhadak Dhadak",
  songStartAt: 0, // seconds: set e.g. 45 to start straight at the chorus

  // Opening screen
  introTitle: "For you",
  introHint: "Tap anywhere to open. Sound on.",

  // "Reasons I love you": one per scroll step, each with a photo behind it
  reasons: [
    { text: "the way you laugh at everything", photo: "/photos/056.jpg" },
    { text: "your 'I'm fine' pout 😤", photo: "/photos/005.jpg" },
    { text: "how you hug plushies like babies", photo: "/photos/004.jpg" },
    { text: "garba nights with you", photo: "/photos/042.jpg" },
    { text: "your voice on late night calls", photo: "/photos/037.jpg" },
    { text: "your sunshine energy ☀️", photo: "/photos/031.jpg" },
    { text: "how every place feels like home with you", photo: "/photos/049.jpg" },
    { text: "simply because you're you", photo: "/photos/069.jpg" },
  ],
};
