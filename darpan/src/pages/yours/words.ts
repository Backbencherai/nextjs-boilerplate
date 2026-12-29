/* What a new one starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** five pictures between the two mirrors: what the light writes where there is no photo, and what is said about it */ moments: [string, string][]; /** the last thing that is said, when the sun comes in. ring: it is a question, and before that it hangs between the two mirrors, without an end */ last: string; ring?: boolean; letter: string; /** a greeting for the day itself */ hello?: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, just a little light",
    moments: [["Your laugh", "The brightest thing in any room."], ["Sunday morning", "Your hair had plans of its own."], ["That one look", "You know which one. Do it again."], ["Us, in a shop window", "I always look. We're so cute."], ["Tomorrow", "I'd like to see you in it."]],
    last: "You're my favourite thing to look at.",
    letter: "There's no occasion. I checked.\n\nBut I walked past a mirror today and fixed my hair, and then I noticed that I'd done it for you, and you weren't even there.\n\nThat happens a lot. I see something funny, and I look to the side to find out if you're laughing. I hear a good song, and I wonder what face you'd make.\n\nSo this is for nothing in particular. I only wanted you to walk into a dark room and have everything in it light up. That's what it's like when you walk into mine.",
  },
  {
    label: "Anniversary", line: "One more year of looking at you", hello: "Happy anniversary",
    moments: [["The first day", "I tried very hard to look normal."], ["Our table", "The waiter doesn't even ask any more."], ["The big fight", "It was about a door. We mended it."], ["This year", "Same two people. Better jokes."], ["The next one", "I've kept the place beside me free."]],
    last: "One more year? Yes. And one more.",
    letter: "A year ago I already thought it couldn't get any better. The mirror and I were both wrong.\n\nWe've had cracks. Some of them were loud. But I've learned something about cracks: fill them with gold, and people come closer to look.\n\nI know your face when you're tired, when you're hungry, and when you're about to say something terrible and very funny. I still look up every time you come in.\n\nHappy anniversary. Let's see what we look like next year.",
  },
  {
    label: "Birthday", line: "For the day the world got brighter", hello: "Happy birthday",
    moments: [["You, very small", "Already the boss of the whole house."], ["The candles", "One breath. I saw you cheat."], ["The cake", "A piece is missing. The mirror saw nothing."], ["You, dancing", "Nobody told you that we can see you."], ["Every next one", "I'm bringing the matches."]],
    last: "The whole hall lit up for you.",
    letter: "Once a year there's a small fire on a cake, everybody goes quiet, and they all look at one face.\n\nThat's the best second of the whole day. Not the presents. That face, with the light on it, trying to think of a wish.\n\nI don't need one. Mine is sitting right behind the candles.\n\nHappy birthday. Blow hard. I'll get the plates.",
  },
  {
    label: "Far apart", line: "For two people under one moon",
    moments: [["The same moon", "It saw you first today. Unfair."], ["Bad connection", "You froze. Still beautiful."], ["Your empty chair", "Very polite. Never steals my food."], ["At the station", "I waved until it got embarrassing."], ["The next hello", "Don't you dare fix your hair first."]],
    last: "Look up. I'm looking, too.",
    letter: "The moon is a mirror. It has no light of its own, it only passes on what it gets from the other side.\n\nSo when it's dark at my place, I look up and think: somebody over there has just sent me some light. It's probably you. It's usually you.\n\nI miss ordinary things. Your keys on the table. You talking through the best part of the film.\n\nUntil I'm back, look into any mirror. Whoever looks back at you is the person I miss.",
  },
  {
    label: "I'm sorry", line: "For when you've said the wrong thing",
    moments: [["What I said", "I'd pull it back if words had a string."], ["What I meant", "That I need you. It came out backwards."], ["You, quiet", "The loudest thing I've ever heard."], ["The crack", "I can see it. I made it."], ["The gold", "It's warm. I'll start whenever you say."]],
    last: "I'm sorry. May I mend this?",
    letter: "I broke something, and I know exactly what it was. You don't have to explain it to me.\n\nI could tell you how it happened. I've got a very good story with many details. But it ends with me hurting you, so it isn't a good story.\n\nWhen a bowl breaks, some people sweep it up. Others sit down on the floor, look for every single piece, and put it back together with gold. It takes a while, and you can always see where it was.\n\nI'm already sitting on the floor. Take all the time you need.",
  },
  {
    label: "The big question", line: "For what waits at the end of two mirrors",
    moments: [["The moment I knew", "You were telling the waiter about a duck."], ["Two toothbrushes", "They moved in together before we did."], ["A kitchen, one day", "Too small. Somebody's dancing in it."], ["Two very old faces", "Still arguing about who's cuter."], ["One question", "Look closely. It's coming towards you."]],
    last: "Will you marry me?", ring: true,
    letter: "I practised this in front of the mirror. It's a good audience. It never laughs, and it never says no.\n\nThere was a long version with a poem in it. The mirror and I agreed to drop the poem.\n\nHere's what's left. Put two mirrors face to face, and nobody has ever found the end. That's what I want. Not one big evening. You and me, opposite each other, again and again and again.\n\nNow please put the phone down and look at me. I'm probably very red.",
  },
];
