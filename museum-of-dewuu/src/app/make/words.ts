/* What a new museum starts with. Everything can be changed; nobody has to start from nothing. */
export type Reason = { label: string; frames: [string, string][]; letter: string };

export const REASONS: Reason[] = [
  {
    label: "Just because",
    frames: [
      ["The Two of Us", "Experts disagree about everything except this one. It is the best work in the building."],
      ["Your Laugh", "Not for sale. Was never quiet. Can be heard three rooms away."],
      ["An Ordinary Tuesday", "Nothing happened on it. You were there. I would do it again."],
      ["Your Handwriting", "On a shopping list. The museum has refused several offers."],
      ["Us, Slightly Blurry", "Somebody was laughing while it was taken. Both of us, probably."],
      ["The Way You Say My Name", "Sound only. Please close your eyes in front of this one."],
    ],
    letter: "I could have sent you a message. But you deserve a whole building.\n\nPeople build museums for things that are over. I built this one for something that is still going on, and my favourite part of every day is in it: you.\n\nWalk slowly. Touch everything. It is all yours.",
  },
  {
    label: "Anniversary",
    frames: [
      ["The First Day", "Nobody in this picture knew what was coming. Lucky people."],
      ["Every Good Morning", "A very large collection. New ones arrive daily."],
      ["The Fight We Laugh About", "The museum no longer remembers what it was about. Neither do we."],
      ["Us, Last Year", "Same two people. Better every time."],
      ["Your Side of the Bed", "Please do not lean on this work. It is needed tonight."],
      ["The Next One", "On order. Delivery expected in exactly one year."],
    ],
    letter: "Another year, and I would still choose you first.\n\nI counted. It was a lot of good mornings, a lot of good nights, and not one single day I would give back.\n\nThis building is only the first part of the collection. I am planning to add a wing every year.",
  },
  {
    label: "Birthday",
    frames: [
      ["The Birthday Person", "The reason the museum is open today. And every other day."],
      ["One Wish", "It is a secret. If you tell it, the guard has to start again."],
      ["Cake, Unfinished", "Mixed media. The missing piece is under investigation."],
      ["You, Laughing", "The world got a little better on the day this was invented."],
      ["One Year Older", "Restoration was not necessary."],
      ["All the Years to Come", "I asked for a front row seat. Every time."],
    ],
    letter: "Today the world got lucky, and it has not stopped since.\n\nI am not good at wrapping presents, so I built a palace around this one. I hope this year is as kind to you as you are to everybody else.\n\nHappy birthday. I would pick you out of any crowd.",
  },
  {
    label: "Far apart",
    frames: [
      ["Same Sky, Different Windows", "Look up tonight. That is my side of it."],
      ["Good Night, on the Phone", "Neither of them hung up first. The recording goes on for hours."],
      ["One Cup Instead of Two", "On show until you are back."],
      ["The Last Hug at the Station", "Too short, like all of them. Still warm."],
      ["Jokes I Am Saving for You", "Several hundred. Some of them are even good."],
      ["The Next Hello", "Not finished yet. The artist is counting the days."],
    ],
    letter: "There are too many kilometres between us tonight. Not one of them changes anything.\n\nSo I built you a place where I am always in the next room. Come in whenever you miss me. I will be the one who is missing you back.\n\nSee you soon. It is never soon enough.",
  },
  {
    label: "I am sorry",
    frames: [
      ["I Was Wrong", "Oil on canvas. The largest work in the museum, for good reason."],
      ["What I Should Have Said", "Restored with care. It took me too long."],
      ["Your Face When It Is Quiet", "I never want to be the reason for this one again."],
      ["Us, Before Lunch", "We were laughing. I would like to go back there with you."],
      ["Both of My Hands", "Empty, and open. They are for you."],
      ["Tomorrow", "Still white. I would like to paint it with you."],
    ],
    letter: "I was wrong, and I hurt you. I do not have an excuse, only an apology.\n\nYou matter more to me than being right. I will do better, and I will show you instead of only saying it.\n\nTake the time you need. The museum does not close, and I am not going anywhere.",
  },
  {
    label: "The big question",
    frames: [
      ["The Day I Knew", "It was a very normal day. That is how I knew."],
      ["Every Plan I Have", "You are in all of them. I checked twice."],
      ["A Kitchen, Some Years from Now", "Somebody is singing. It is not in tune. It is perfect."],
      ["Old, on a Bench", "Still arguing about the map. Still holding hands."],
      ["Two Toothbrushes", "The most romantic work in the building."],
      ["One Question", "It waits for you at the lake. Or right behind you."],
    ],
    letter: "I have thought about how to say this a hundred times, and every version ended the same way.\n\nWith you. Every plan, every home, every ordinary Tuesday.\n\nSo this museum has only one question, and I would like to ask it myself. Look up from your phone.",
  },
];
