/* What a new heart starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** six moments: a title, and what is said about it */ moments: [string, string][]; /** what the machine in the fourth chamber writes before the name, and after it */ before: string; after: string; /** the long letter that waits in an envelope */ letter: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, only you",
    moments: [["The two of us", "Look at these two. No idea how lucky."], ["Your laugh", "I would know it in a full stadium."], ["An ordinary Tuesday", "Nothing happened. You were there. Perfect day."], ["Slightly blurry", "We were laughing. The camera tried."], ["The way you say my name", "Nobody else gets it right."], ["What comes next", "No idea. With you, please."]],
    before: "I asked this machine to write something clever for you. It only knows one word. So here it is:", after: "It writes that all day, and all night. So do I.",
    letter: "There's no occasion. I checked the calendar, and today is not special at all, except that you're in it.\n\nI wanted you to have something that keeps going when I'm not around. It ticks, it counts, it dances a little. Mostly it beats, and you already know who for.\n\nKeep it somewhere close. It works best near you.",
  },
  {
    label: "Anniversary", line: "One more year of the same heartbeat",
    moments: [["Day one", "Nobody told us it would be us."], ["Our place", "They know our order by now."], ["The fight we laugh about", "I was right. You were righter."], ["Us, this year", "Same two people. More snacks."], ["Your half of the blanket", "Only a rumour. I've never seen it."], ["The next one", "I already saved the date."]],
    before: "One more year. I asked the machine to count what I loved about it. It gave up and wrote this:", after: "Same again next year? I already said yes.",
    letter: "A heart beats about 37 million times in a year. This year I listened to mine a little, and it got faster at the same places every time: your key in the door, your name on my phone, you laughing in the next room.\n\nThank you for this one. For the good days, and for the ones we had to talk about until two in the morning.\n\nHappy anniversary. I'd like another one, please. And then all the others.",
  },
  {
    label: "Birthday", line: "The day mine got a reason to beat",
    moments: [["The birthday face", "The reason for all the candles."], ["One wish", "I know what I'd take. I already have it."], ["Cake, before", "There is no photo of after."], ["You, laughing", "The best present in the room."], ["One year older", "It suits you. Everything does."], ["All the years to come", "I'd like the seat next to you."]],
    before: "Happy birthday! The machine was told to write a wish. It only knows one, and here it is:", after: "It came true already. I checked this morning.",
    letter: "On the day you were born, somebody listened to your heart for the first time and smiled. I know how they felt.\n\nI'm glad you arrived. I'm glad about every year that made you who you are, even the ones with the terrible haircuts. I've seen the photos. I love them.\n\nHappy birthday. Take the big piece. You may have mine too.",
  },
  {
    label: "Far apart", line: "For two hearts in two different places",
    moments: [["Same moon", "Look up tonight. I'm looking too."], ["Good night, on the phone", "Nobody ever hangs up first."], ["One cup instead of two", "It looks wrong on the table."], ["The last hug", "Too short. They all are."], ["Stories I'm saving for you", "Some of them are even true."], ["The next hello", "I'll be the one who is running."]],
    before: "There are too many kilometres between us tonight. The machine knows what I miss:", after: "Read it slowly. At the last line I'm a little closer.",
    letter: "Put your hand on your chest for a moment. Mine does the same thing, at about the same speed, only further away.\n\nI count the days, and I'm not even pretending not to. I save you the good stories and the window seat. When something funny happens, I still turn to the side to look at you.\n\nIt won't be long. And until then, this one keeps beating for both of us.",
  },
  {
    label: "I'm sorry", line: "For when a heart skips a beat",
    moments: [["I was wrong", "Three words. I should have said them sooner."], ["What I should have said", "It was shorter, and it was kinder."], ["Us, before that day", "I'd like to get back there."], ["The quiet after it", "I don't like it without your voice."], ["Both of my hands", "Open. They're for you."], ["Tomorrow", "I'll do it better. Watch me."]],
    before: "I was wrong. I asked for a good excuse. The machine refused, and wrote what matters:", after: "I'm sorry. I mean it, every single letter.",
    letter: "I was wrong, and I hurt you. I don't have a good reason, only a bad feeling and a lot of respect for how you deserve to be treated.\n\nI don't want you to forget it quickly so that I feel better. I want to do it better, so that you don't have to forget anything.\n\nTake the time you need. I'm here. And this time I'm listening.",
  },
  {
    label: "The big question", line: "For the beat that changes everything",
    moments: [["The day I knew", "It was a completely normal day."], ["Every plan I have", "You're in all of them. I checked."], ["A kitchen, years from now", "Somebody is singing out of tune. It's me."], ["Old, on a bench", "Still arguing about the map."], ["Two toothbrushes", "The smallest house there is."], ["One question", "I've been carrying it for a while."]],
    before: "I have a question. My hands are shaking, so the machine writes it for me. It starts with:", after: "For the rest, please look up. I'm right here.",
    letter: "I've practised this in front of the mirror, in the shower and once, by mistake, in front of the man who sells the vegetables. He said yes, by the way.\n\nEverything good in my life has your name somewhere in it. I want to get old and ridiculous with you. I want to argue about curtains.\n\nSo now please stop reading and look at me. There's something I want to ask you.",
  },
];
