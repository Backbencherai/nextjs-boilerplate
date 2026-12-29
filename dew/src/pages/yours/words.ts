/* What a new one starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** five drops in the web: what is in them, and what is said about it */ moments: [string, string][]; /** the last thing that is said. ring: up in the sky, inside the rainbow; otherwise in the next morning */ last: string; ring?: boolean; letter: string; /** a greeting for the day itself */ hello?: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, just a good morning",
    moments: [["Your laugh", "It fits into one drop. I checked."], ["Sunday, ten o'clock", "Nobody got up. Perfect day."], ["Your cold feet", "They always know where to find me."], ["That one song", "You sing it wrong. Never change it."], ["Tomorrow", "I'd like another one with you."]],
    last: "It was always going to be you.",
    letter: "There is no occasion. I looked at the calendar, and today is a perfectly normal day.\n\nBut did you know that dew doesn't need any rain? Nothing has to happen for it. The night only has to be clear and quiet, and in the morning there's something beautiful on every leaf.\n\nThat's how it is with you. Nothing special has to happen. You're just there, and the whole day shines.\n\nSo this is for nothing in particular. Just for you.",
  },
  {
    label: "Anniversary", line: "One more year of waking up to you", hello: "Happy anniversary",
    moments: [["The first day", "I was early. I pretended I wasn't."], ["Our corner", "The waiter says hello to you first."], ["The big rain", "One umbrella. We both got wet."], ["This year", "Same two people. Better breakfast."], ["The next one", "It's already hanging at the tip of the leaf."]],
    last: "One more year? I'm in.",
    letter: "A year is three hundred and sixty-five mornings. I was there for most of ours, half asleep, and I wouldn't give back a single one.\n\nNone of them was big. That's what I like about them. A cup on the table, your hair in all directions, somebody looking for a sock.\n\nDew works like that, too. One drop is nothing much. But one morning you look out of the window, and the whole garden shines.\n\nHappy anniversary. Let's keep collecting.",
  },
  {
    label: "Birthday", line: "For the day the world got you", hello: "Happy birthday",
    moments: [["You, at seven", "Already the best part of the day."], ["The wish", "Don't tell me. I'll act surprised."], ["The cake", "A piece is missing. I can explain."], ["You, laughing", "Louder than the whole party."], ["Every next one", "Save me a chair."]],
    last: "The garden got up early for you.",
    letter: "Once a year the calendar gets it right and makes a whole day about you.\n\nAll the water in the world goes round and round, up into the clouds and down again. Once, along the way, it tried something new, and it came out as you. It has never managed to do it again. I've looked.\n\nSo today you get the big piece, the last word and the sunny side of the leaf.\n\nHappy birthday. I'm so glad you came.",
  },
  {
    label: "Far apart", line: "For two people under one sky",
    moments: [["The same rain", "It was here yesterday. Now it's on its way to you."], ["Good night, good morning", "We say both at once."], ["Two cups", "One of them is bored."], ["The last hug", "I'm still living on it."], ["The next hello", "I'll be the one who runs."]],
    last: "Same sky. I'm on my way.",
    letter: "There are a lot of kilometres between us, and a lot of weather.\n\nBut here's something I read. The water that dries on my window in the morning goes up, travels for about nine days, and comes down again somewhere else.\n\nSo I breathed on the glass and wrote your name. It should be with you next week.\n\nUntil then, look at your window now and then. If it's misty, that was me.",
  },
  {
    label: "I'm sorry", line: "For when you said the wrong thing",
    moments: [["What I said", "I'd wipe it away if I could."], ["What I meant", "That I need you. It came out crooked."], ["You, quiet", "Worse than any thunder."], ["Your side of the window", "I'm on the other one. Take your time."], ["Tomorrow", "You'll see it, not only hear it."]],
    last: "I'm sorry. Can we be one drop again?",
    letter: "I was wrong, and I hurt you. That's the whole first line, and there's no \"but\" in the second one.\n\nTwo drops can sit next to each other all day and never touch. It only takes one of them to move. So I'm moving.\n\nYou don't have to say anything. You don't have to forgive me today. I'd only like you to know that I've understood it, and that next time I'll listen first.\n\nI'm here, whenever your window clears.",
  },
  {
    label: "The big question", line: "For what is waiting behind the rainbow",
    moments: [["The moment I knew", "You were looking for your keys. That was it."], ["Every plan I have", "There are two toothbrushes in it."], ["A kitchen, one day", "Something is burning. We're laughing."], ["Two very old people", "Still fighting over the window seat."], ["One question", "Look up in a moment. It's in the sky."]],
    last: "Will you marry me?", ring: true,
    letter: "I looked for the right place to ask you this. A beach, a mountain, a restaurant with heavy napkins.\n\nThen I thought of a wet morning, the most ordinary thing in the world. It comes back every day, whatever the day before was like. That's the kind I want. Not one big evening. All the mornings.\n\nI practised this. There was a longer version. My hands are shaking now, so this is the short one.\n\nPlease look up from the phone.",
  },
];
