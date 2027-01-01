import type { Kind } from "./toys";

/* What a new one starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** five pictures on the way: a photo of two dolls where there is no photo of two people, and what is written below */ moments: [Kind, string][]; /** the very last thing the dot says, when it has found its place */ last: string; letter: string; /** a greeting for the day itself */ hello?: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason. Only a small dot with a big opinion of them",
    moments: [["sun", "The sun's fine. I looked at you."], ["rain", "One umbrella. Excellent planning."], ["table", "The last bite. After you. No, really."], ["home", "Any address, if you're in it."], ["dance", "Nobody's watching. Everybody's watching."]],
    last: "This is where I belong.",
    letter: "There's no occasion. I checked.\n\nI only noticed that I tell everything to you first. The good things, the silly things, the dog I saw with the very serious face. Before it's a story, it's already yours.\n\nI used to think a day was a long line of things to do. Then you came along, and suddenly the line had a point.\n\nSo here it is. It's small, it's red, and it took me all evening to put it in the right place. It's been next to your name the whole time",
  },
  {
    label: "Anniversary", line: "One more year in exactly the right place", hello: "Happy anniversary",
    moments: [["sun", "The first day. I tried to look normal."], ["rain", "The year with all the weather."], ["table", "Our table. Your fork. My food."], ["home", "Still my favourite address."], ["old", "And then all of these years, please."]],
    last: "One more year. Same place.",
    letter: "Another year, and I still look up when you come in.\n\nWe've moved a lot of things since the beginning. The plans, the furniture, once a whole wardrobe, at night, for no good reason. But there's one thing nobody ever had to move. It was right from the first day.\n\nI know how you sound on the stairs. I know the look you give me before you say something terrible and very funny. I'd know you from a single dot.\n\nHappy anniversary. I'm not putting a full stop here",
  },
  {
    label: "Birthday", line: "For the day the world got its point", hello: "Happy birthday",
    moments: [["cake", "The cherry is yours. So is the rest."], ["tower", "Another year on top."], ["dance", "House rule: today you pick the songs."], ["boat", "Somewhere new this year. Both of us."], ["sun", "Good morning, birthday face."]],
    last: "Happy birthday. Here you are.",
    letter: "On the day you were born, somewhere in the world somebody was probably complaining about the weather. They had no idea.\n\nI think about that sometimes. How everything was already there, the sea, the trains, the tea, and it all just stood around and waited for the point.\n\nAnd then there was you. Very small, very loud, and not at all sorry.\n\nEat the cherry first today. It's your birthday, and I've never once seen you wait for anything good",
  },
  {
    label: "Far apart", line: "For two people on two ends of one long line",
    moments: [["far", "You, me, and far too much in between."], ["boat", "I'd row. I'd complain, but I'd row."], ["table", "Your side of the table. Kept free."], ["rain", "It only rains on one of us. Unfair."], ["auto", "On my way. In my head, every day."]],
    last: "Wherever you are, that's my place.",
    letter: "On the map we're two dots. I've measured it with my finger. It's not even as long as my thumb.\n\nI miss the ordinary things. Your keys on the table. You talking through the best part of the film. Your cold feet, and how you pretend it's an accident.\n\nWhen it gets late here I look for one small light somewhere outside and decide that it's yours. I've never been wrong so far, because nobody can prove it.\n\nTwo dots, one line. And the line gets shorter every single day",
  },
  {
    label: "I'm sorry", line: "For when you've put the full stop in the wrong place",
    moments: [["back", "Me, being right. Look how happy I am."], ["rain", "It's been raining since you went quiet."], ["tower", "I knocked it over. I'm building it up again."], ["table", "The last bite is yours. All the last bites."], ["sun", "I'd like to have this one back, please."]],
    last: "I'm sorry. May I come home?",
    letter: "I said something and put a full stop behind it, as if that were the end of it. It was the wrong word, and the wrong place for a full stop.\n\nI've got a very good story about how it happened. It has many details, and I come off quite well in it. But it ends with you being sad, so it isn't a good story.\n\nI'm not asking you to forget it. I'd only like to be there while you're still angry, and do the dishes in the meantime.\n\nTake all the time you need. This sentence can wait, it has no full stop yet",
  },
  {
    label: "The big question", line: "For what you've been wanting to ask for a while",
    moments: [["sun", "The day I knew. You were busy being loud."], ["auto", "Every long way home was too short."], ["home", "A kitchen, one day. Too small. Perfect."], ["old", "Still arguing about the window seat."], ["ring", "There's one thing I'd like to ask."]],
    last: "Will you marry me?",
    letter: "I practised this. There was a long version, with a poem in it. The poem and I have agreed that it's better this way.\n\nI looked for the right moment for months. In the morning you had toothpaste on your chin. In the evening you were hungry. And every time I thought: that's the one. Toothpaste and all.\n\nI don't want one big evening. I want all the small ones. The ones where nothing happens and you fall asleep in the middle of a\n\nNow please put the phone down and look at me. I'm probably very red",
  },
];
