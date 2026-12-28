/* What a new palace starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** six things that hang in the sky: what is written on the balloon, and what is said about it */ moments: [string, string][]; /** what is said when the door opens */ last: string; /** the long letter that waits inside */ letter: string; /** a greeting for the day itself */ hello?: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, only the two of you",
    moments: [["Your laugh", "It works better than helium."], ["A plain Tuesday", "Nothing happened. I'd like it again."], ["Exhibit A", "Two people who can't take a normal photo."], ["The long way home", "I keep taking it. You're on it."], ["Your side of the sofa", "I'm allowed to visit."], ["Whatever comes next", "Window seat for you. I'll sit next to it."]],
    last: "It was always you.",
    letter: "There is no occasion. I looked at the calendar, and today is a perfectly normal day.\n\nBut people keep telling me to stop building castles in the air. So I built one. It has a swing with two seats, a door with both our names on it, and a view that changes with the hour, because some days you like mornings and some days you don't.\n\nIt's yours. Come up whenever the ground gets on your nerves. I'll put the kettle on.",
  },
  {
    label: "Anniversary", line: "One more year at the same address", hello: "Happy anniversary",
    moments: [["The first day", "Nobody warned us."], ["Our table", "They stopped bringing two menus."], ["That one fight", "It was about a curtain. We still have no curtain."], ["Us, this year", "Same two people. More plants."], ["The blanket", "Officially, we share it."], ["The next one", "I've already bought the balloons."]],
    last: "Same address next year?",
    letter: "One more year. I tried to count what was in it: a few big days, two arguments worth mentioning, and a very long row of small evenings that I wouldn't swap for anything.\n\nIt's the small ones I built this for. You on the left, me on the right, nobody in a hurry.\n\nHappy anniversary. The house is still up here, and it's still flying. Let's see how far it goes.",
  },
  {
    label: "Birthday", line: "The day the view got better", hello: "Happy birthday",
    moments: [["The birthday face", "All these candles are your fault."], ["One wish", "Don't say it out loud. I think I know."], ["The cake", "There was a whole one. I can explain."], ["You, laughing", "The best thing at any party."], ["One year older", "It looks very good on you."], ["All the next ones", "I'd like to blow up every balloon."]],
    last: "Happy birthday. Make a wish.",
    letter: "Other people get one balloon for their birthday. I may have overdone it a little.\n\nI'm glad you were born. I'm glad about every single thing that had to happen so that you'd end up exactly where I could find you.\n\nToday the whole palace is yours, including the big piece of cake and the last word. Tomorrow we share again.\n\nHappy birthday.",
  },
  {
    label: "Far apart", line: "For two people under the same sky",
    moments: [["The same moon", "Look up tonight. I'm on the other end."], ["Our calls", "You fell asleep first. I stayed a while."], ["One cup", "The other one is waiting in the cupboard."], ["The last hug", "I'd like to complain. It was too short."], ["Saved for you", "Three stories, one song, the window seat."], ["The next hello", "You'll see me from far away. I'll be running."]],
    last: "Up here it's zero kilometres.",
    letter: "Down there are roads and trains and time zones between us. I looked at the map for a while, and then I looked up. There was nothing in the way up there.\n\nSo I put the house in the one place that both of us can see. Whenever you miss me, come up and sit on the swing. I'll do the same. Some evenings we'll be here at the same time, and neither of us will know. I like that.\n\nIt won't be long. Leave the door open.",
  },
  {
    label: "I'm sorry", line: "For when the bad weather was your fault",
    moments: [["The storm", "That was me. I'm sorry."], ["What I said", "I'd like to have it back."], ["What I meant", "It was shorter, and kinder."], ["Us, before", "I know the way back. I'm on it."], ["My side of the door", "I'm sitting here. No hurry."], ["Tomorrow", "I'll show you instead of telling you."]],
    last: "I'm sorry. The door is open.",
    letter: "The storm on the way up here, that one was my fault.\n\nI was wrong, and I hurt you. I don't have a clever explanation, and you don't need one. You need somebody who does it better, so that's what I'm working on.\n\nYou don't have to forgive me today. The house stays up, your name stays on the door, and I'll be on the steps.\n\nTake all the time you want. This time I'll listen first.",
  },
  {
    label: "The big question", line: "For the house you want to live in together", hello: "Welcome home",
    moments: [["The day I knew", "It rained, and you were late. I didn't mind."], ["Every plan I have", "The house in it always has two chairs."], ["A kitchen, one day", "Somebody sings badly in it. It's me."], ["Two very old people", "Same swing. A little slower."], ["Two keys", "I've been carrying the second one around."], ["One question", "It's behind the door."]],
    last: "Will you marry me?",
    letter: "I have a house in the air, and it has everything: a swing, a balcony, 22,000 balloons. It took me a while to notice what was missing.\n\nI don't want to visit you anymore. I want to come home and you're there, or you come home and I'm there, and one of us has burned the rice.\n\nI practised this. There was a longer version. But my hands are shaking now, so this is the short one.\n\nPlease look up from the phone.",
  },
];
