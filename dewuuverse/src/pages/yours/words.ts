/* What a new universe starts with. Everything can be changed; nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** its little planet: light, colour, shadow, and whether it has a ring */ ball: [string, string, string, boolean]; frames: [string, string][]; letter: string; /** the last two sentences of the film */ end: [string, string] };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, only you", ball: ["#ffd9c2", "#ff6f61", "#7a1f3d", false],
    frames: [
      ["The two of us", "Out of 8 billion people. I checked the numbers twice."],
      ["Your laugh", "Sound cannot travel through space. This one did."],
      ["An ordinary Tuesday", "Nothing happened on it. You were there. I would circle that day forever."],
      ["Us, slightly blurry", "We were moving at the speed of laughing."],
      ["The way you say my name", "Nobody else pronounces it right."],
      ["What comes next", "It is not on any map of the stars yet. I would like to find out with you."],
    ],
    letter: "I could have sent you a message. But you deserve a whole universe.\n\nSo here is one. It has a sun, a moon, a ring made of 22,000 I love yous, and you in the middle of it. Everything in it turns around you. I did not have to build that part, it was like that before.\n\nTake your time. Touch everything. It is all yours.",
    end: ["And if it all started again,", "I would find you again."],
  },
  {
    label: "Anniversary", line: "Once more around the sun, together", ball: ["#fff3cf", "#eeae48", "#74400f", true],
    frames: [
      ["Day one", "Two people who had no idea what was coming. Look at them."],
      ["Every good morning", "One for every time the sun came up since then."],
      ["The fight we laugh about", "It was a supernova. Nobody remembers what it was about."],
      ["Us, last year", "Same two people. One more trip around the sun."],
      ["Your half of the blanket", "Only a theory. Nobody has ever seen it."],
      ["The next one", "Already on its way. Arrives in exactly one year."],
    ],
    letter: "We went around the sun once more, you and I. That is 940 million kilometres, and I did not notice a single one of them.\n\nI would still choose you first. I would still take the long way home. I would still give you the last bite, most of the time.\n\nHappy anniversary. Same time next year?",
    end: ["One more time around the sun.", "Every single round with you."],
  },
  {
    label: "Birthday", line: "The day the world got lucky", ball: ["#ffe3ef", "#f2669b", "#6d1a55", false],
    frames: [
      ["The birthday star", "The reason this whole thing is turning."],
      ["One wish", "It is a secret. Not even the universe knows it."],
      ["Cake, before", "There is no picture of after. It went very fast."],
      ["You, laughing", "The brightest thing anybody has measured so far."],
      ["One year older", "The stars behind you are billions of years old. You look better."],
      ["All the years to come", "I asked for the seat next to you. For all of them."],
    ],
    letter: "Some of the light in your sky tonight started its way on the day you were born. It travelled all these years to be here for your birthday. In a way, so did I.\n\nI am not good at wrapping presents, so I wrapped a universe around this one. I hope this year is as kind to you as you are to everybody else.\n\nHappy birthday. I would find you in any crowd, on any planet.",
    end: ["13.8 billion years of work,", "and then it made you."],
  },
  {
    label: "Far apart", line: "For two people under the same sky", ball: ["#dcecff", "#4b86e8", "#152a70", false],
    frames: [
      ["Same sky, other window", "Look up tonight. That is my side of it."],
      ["Good night, on the phone", "Nobody hung up first. The signal is still travelling."],
      ["One cup instead of two", "In orbit around the kettle until you are back."],
      ["The last hug", "Too short, like all of them. Still warm."],
      ["Jokes I am saving for you", "Several hundred. Some of them are even good."],
      ["The next hello", "Arrival time: soon. It is never soon enough."],
    ],
    letter: "There is a lot of space between us tonight. I have looked at it from all sides and I still do not like it.\n\nBut I learned something while I built this for you. Two things can be very far from each other and still belong together, for billions of years, and nobody has to hold them. It is called an orbit.\n\nSee you soon. I am the light that stays on.",
    end: ["It looks far on a map.", "From up here, we are touching."],
  },
  {
    label: "I am sorry", line: "When saying it once is not enough", ball: ["#ece6ff", "#8d7bd0", "#332463", false],
    frames: [
      ["I was wrong", "The biggest thing in this universe, for a good reason."],
      ["What I should have said", "Light is fast. I was not. I am sorry it took so long."],
      ["Us, before that day", "We were laughing. I would like to go back there with you."],
      ["The quiet after it", "Space is this quiet. I never want us to be."],
      ["Both of my hands", "Empty, and open. They are for you."],
      ["Tomorrow", "Not written yet. I would like to write it with you."],
    ],
    letter: "I was wrong, and I hurt you. I do not have an excuse, only an apology.\n\nIn here I can start a whole universe again with one finger. I cannot do that with that day, and I would give all of these stars for it.\n\nYou matter more to me than being right. Take the time you need. I am not going anywhere.",
    end: ["If I could start it again,", "I would say sorry sooner."],
  },
  {
    label: "The big question", line: "13.8 billion years led to this", ball: ["#e2fff7", "#3fb8a5", "#0d4a52", true],
    frames: [
      ["The day I knew", "It was a very normal day. That is how I knew."],
      ["Every plan I have", "You are in all of them. I checked twice."],
      ["A kitchen, years from now", "Somebody is singing out of tune. It is perfect."],
      ["Old, on a bench", "Still arguing about the map. Still holding hands."],
      ["Two toothbrushes", "The smallest solar system there is."],
      ["One question", "It took 13.8 billion years to get here."],
    ],
    letter: "I thought about how to say this a hundred times, and every version ended in the same place.\n\nWith you. Every plan, every home, every ordinary Tuesday, until the sun goes out. They say that takes another five billion years. I would still ask for more.\n\nSo this whole universe has only one question in it, and I would like to ask it myself. Look up from your phone.",
    end: ["All of it led to one question.", "Look up."],
  },
];

/** why everything turns around somebody: true for every person worth a universe */
export const REASONS_WHY = [
  "You laugh with your whole face.",
  "You say my name like it is a good idea.",
  "You remember the small things. I remember that you do.",
  "You can be quiet with me and it is still a good talk.",
  "You get excited about food before we have even ordered.",
  "Your good morning is the only alarm I like.",
  "You are kind when nobody is counting.",
  "You make plans for next year like it is obvious that I am in them.",
  "You believe in me on days when I have not started yet.",
  "Bad light, bad angle, bad camera. Still you. Still perfect.",
  "Your hand finds mine without looking.",
  "There were 8 billion places to look. I looked at you.",
];
export const DANCE: [number, string][] = [[0, "Turn it. Slowly first."], [1, "Round one. We had no idea what the steps were."], [3, "Round three. Still no idea. Still excellent."], [7, "There were a thousand lights that evening. I only saw one."], [12, "Your laugh was louder than the music."], [22, "Twenty-two. One for every thousand I love yous."], [40, "My feet hurt. Do not stop."], [70, "The band looks at us and shakes its head."], [100, "Round one hundred. Again?"]];
export const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
