/* What a new one starts with. Everything can be changed, and nobody has to start from nothing. */
export type Reason = { label: string; line: string; /** what comes after the first hi: twelve tiles, each almost twice as tall as the one before. A bar is a new line */ chain: string[]; /** five things that fall into place: what the tiles write, and what is said about it */ moments: [string, string][]; /** the very last thing that is said */ last: string; letter: string; /** a greeting for the day itself */ hello?: string };

export const REASONS: Reason[] = [
  {
    label: "Just because", line: "No date, no reason, only the two of you",
    chain: ["hii", "haha", "wait|what", "same!", "still|awake?", "call?", "5 more|minutes", "it's|2 am", "reached|home?", "I saved|you some", "miss you", "I love|you"],
    moments: [["Your laugh", "I fell for this first."], ["A plain Tuesday", "Nothing happened. I'd like it again."], ["The long way home", "I keep taking it. You're on it."], ["Your side of the sofa", "I'm allowed to visit."], ["Whatever comes next", "I'd like to fall into it with you."]],
    last: "It was always you.",
    letter: "There is no occasion. I looked at the calendar, and today is a perfectly normal day.\n\nBut I kept thinking about how small it started. One hi. I nearly didn't send it. Then one thing knocked over the next, and the next one was always bigger, and here we are: my whole life has tipped over in your direction.\n\nI'm not planning to pick any of it up. It looks much better this way.\n\nSo this is for nothing in particular. Just for you.",
  },
  {
    label: "Anniversary", line: "One more year, and nobody got up", hello: "Happy anniversary",
    chain: ["hii", "you're|late", "so are|you", "one more|coffee?", "my place?", "our place", "you take|the window", "who ate|the last one", "not me", "still you", "another|year?", "always"],
    moments: [["The first day", "Nobody warned us."], ["Our table", "They stopped bringing two menus."], ["That one fight", "It was about a curtain. We still have no curtain."], ["Us, this year", "Same two people. More plants."], ["The next one", "Already leaning towards it."]],
    last: "Same again next year?",
    letter: "One more year. I tried to count what was in it: a few big days, two arguments worth mentioning, and a very long row of small evenings that I wouldn't swap for anything.\n\nIt's the small ones that hold up the rest. You on the left, me on the right, nobody in a hurry.\n\nTwo things that lean on each other stand better than one that stands alone. It says so in every book about bridges. I could have told them.\n\nHappy anniversary.",
  },
  {
    label: "Birthday", line: "The day everything started to tip", hello: "Happy birthday",
    chain: ["psst", "wake up", "it's|today", "don't|look", "okay,|look", "one wish", "a secret|one", "more|cake?", "obviously", "make|some noise", "louder", "happy|birthday"],
    moments: [["The birthday face", "All these candles are your fault."], ["One wish", "Don't say it out loud. I think I know."], ["The cake", "There was a whole one. I can explain."], ["You, laughing", "The best thing at any party."], ["All the next ones", "I'd like to be at every single one."]],
    last: "Happy birthday. Make a wish.",
    letter: "Other people get a card. I may have overdone it a little: 22,000 tiles, one desert, and a sun that writes your name.\n\nI'm glad you were born. I'm glad about every single thing that had to fall exactly the way it fell, so that you'd end up where I could find you.\n\nToday everything leans your way, including the big piece of cake and the last word. Tomorrow we share again.\n\nHappy birthday.",
  },
  {
    label: "Far apart", line: "For two people who lean across a map",
    chain: ["hii", "landed", "already?", "too far", "look up", "same|moon", "call me", "you fell|asleep", "I stayed", "12 days", "3 days", "tomorrow"],
    moments: [["The same moon", "Look up tonight. I'm on the other end."], ["Our calls", "You fell asleep first. I stayed a while."], ["One cup", "The other one is waiting in the cupboard."], ["The last hug", "I'd like to complain. It was too short."], ["The next hello", "You'll see me from far away. I'll be running."]],
    last: "Lean this way. I'm here.",
    letter: "There are roads and trains and a lot of weather between us. I looked at the map for a while, and then I closed it.\n\nDo you know what I like about dominoes? The first one and the last one never touch. They can be a whole desert apart. But when one of them moves, the other one feels it.\n\nSo tip something over when you miss me. I'll notice.\n\nIt won't be long. Keep my side of the sofa warm.",
  },
  {
    label: "I'm sorry", line: "For when you knocked over the wrong thing",
    chain: ["hey", "are you|there", "okay", "I was|wrong", "really|wrong", "no but", "no|excuses", "I listened", "I'll do|better", "can I|call?", "can I|come over?", "I'm|sorry"],
    moments: [["What I said", "I'd like to have it back."], ["What I meant", "It was shorter, and kinder."], ["Us, before", "I know the way back. I'm on it."], ["My side of the door", "I'm sitting here. No hurry."], ["Tomorrow", "I'll show you instead of telling you."]],
    last: "I'm sorry. Lean on me again?",
    letter: "I knocked something over, and it wasn't the wind. It was me.\n\nI was wrong, and I hurt you. I don't have a clever explanation, and you don't need one. You need somebody who does it better, so that's what I'm working on.\n\nI'll put the tiles back up, one after the other, for as long as it takes. You don't have to help, and you don't have to forgive me today.\n\nThis time I'll listen first.",
  },
  {
    label: "The big question", line: "For the last tile, the really tall one", hello: "Welcome home",
    chain: ["hii", "nice|shoes", "tomorrow|again?", "and the day|after?", "keep a|drawer", "keep|the keys", "our sofa", "our plants", "our song", "all of it", "always", "one|question"],
    moments: [["The day I knew", "It rained, and you were late. I didn't mind."], ["Every plan I have", "There are two chairs in it."], ["A kitchen, one day", "Somebody sings badly in it. It's me."], ["Two very old people", "Same lean. A little slower."], ["One question", "It's behind the last tile."]],
    last: "Will you marry me?",
    letter: "I've pushed over a lot of tiles today, and I walked behind them the whole time with the same sentence in my pocket.\n\nI don't want to visit you anymore. I want to come home and you're there, or you come home and I'm there, and one of us has burned the rice.\n\nI practised this. There was a longer version. But my hands are shaking now, so this is the short one.\n\nPlease look up from the phone.",
  },
];
