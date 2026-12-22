/* The words a new site starts with. Everything can be changed; nobody has to start from nothing. */

export type Reason = { id: string; label: string; head: string[]; text: string[]; ask: string };

export const OCCASIONS: Reason[] = [
  {
    id: "just",
    label: "Just because",
    head: ["I made you something", "This whole page is about you", "Hi. It’s me, thinking of you"],
    text: [
      "I could have sent you a text. But you deserve a whole website.\n\nSo here it is: a small corner of the internet with only one visitor in mind. You.\n\nThank you for being my favourite part of every day.",
      "There is no special date today. Nothing to celebrate, except that you exist and I get to know you.\n\nThat is more than enough for me.",
      "If I had to explain you to someone, I would run out of words in every language.\n\nYou make ordinary days feel like something worth remembering. I just wanted you to have proof of that, somewhere you can open whenever you like.",
    ],
    ask: "Will you keep making memories with me?",
  },
  {
    id: "years",
    label: "Anniversary",
    head: ["Happy anniversary, my love", "Another year of us", "Look how far we came"],
    text: [
      "Another year, and I would still choose you first.\n\nThank you for the late nights, the inside jokes, the arguments we laugh about now, and every quiet moment in between.\n\nHere is to the next one. And all the ones after that.",
      "I counted. It was a lot of good mornings, a lot of good nights, and not a single day I would give back.\n\nHappy anniversary. You are still my favourite plan.",
    ],
    ask: "Same time next year, and every year after?",
  },
  {
    id: "birthday",
    label: "Birthday",
    head: ["Happy birthday, you", "Today is my favourite day", "The world got lucky today"],
    text: [
      "Today the world got a little better, and it has not stopped since.\n\nI hope this year is as kind to you as you are to everyone else. I hope you laugh until it hurts. And I hope I am there for all of it.\n\nHappy birthday.",
      "I am not great at wrapping presents, so I wrapped this website instead.\n\nHappy birthday to the person I would pick out of any crowd, every time.",
    ],
    ask: "Can I spend your next birthday with you too?",
  },
  {
    id: "valentine",
    label: "Valentine’s Day",
    head: ["Be my Valentine?", "Roses are red, this one is digital", "One question, one answer"],
    text: [
      "I had a whole speech ready. Then I thought of your smile and forgot it.\n\nSo I will keep it simple: every love song makes sense since I met you.",
      "Flowers fade and chocolate disappears in a day (we both know why).\n\nThis one stays. Open it whenever you want to remember how much I love you.",
    ],
    ask: "Will you be my Valentine?",
  },
  {
    id: "far",
    label: "Long distance",
    head: ["Close, even from here", "Same sky, different windows", "One day closer to you"],
    text: [
      "There are too many kilometres between us tonight. None of them change a thing.\n\nWe look at the same moon. I say goodnight to it and trust it to pass it on.\n\nSee you soon. It is never soon enough.",
      "I miss you in small ways all day long: one cup instead of two, an empty seat, a joke I have to save for later.\n\nI am saving all of them for you.",
    ],
    ask: "Will you wait for me?",
  },
  {
    id: "sorry",
    label: "I’m sorry",
    head: ["I’m sorry", "I got it wrong", "You were right"],
    text: [
      "I was wrong, and I hurt you. I don’t have an excuse, only an apology.\n\nYou matter more to me than being right. I will do better, and I will show you instead of only saying it.\n\nTake the time you need. I am here.",
    ],
    ask: "Can we start again?",
  },
  {
    id: "big",
    label: "The big question",
    head: ["I have something to ask you", "Read this one slowly", "This is about the rest of our lives"],
    text: [
      "I have thought about how to say this a hundred times, and every version ended the same way.\n\nWith you. Every plan, every home, every ordinary Tuesday.\n\nSo, one question.",
    ],
    ask: "Will you marry me?",
  },
];

export const WHYS = [
  "the way you laugh at your own jokes",
  "you remember the smallest things I say",
  "silence is never awkward with you",
  "how you say my name",
  "your voice notes that are basically podcasts",
  "you make every place feel like home",
  "the face you make when the food arrives",
  "you still say goodnight when you are half asleep",
  "you see the good in people first",
  "my hand fits in yours",
  "you are brave even when you don’t feel like it",
  "you dance when you think nobody is looking",
  "you make me want to be better",
  "you are my first thought and my last text",
  "nobody makes me laugh like you do",
  "because it’s you. it was always you",
];

export const ASKS = ["Will you keep making memories with me?", "Will you be mine?", "Will you be my Valentine?", "Will you marry me?", "Can we start again?", "Dinner on Friday?"];

export const some = <T,>(a: readonly T[], n: number, seed = Math.random()) => {
  const all = [...a];
  const out: T[] = [];
  let r = seed;
  while (out.length < n && all.length) {
    r = (r * 9301 + 0.49297) % 1;
    out.push(all.splice(Math.floor(r * all.length), 1)[0]);
  }
  return out;
};
