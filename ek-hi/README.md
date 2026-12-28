# Hawai Mahal

*Hawai mahal* is Hindi for a castle in the air: something you should stop building. This page builds one.

It starts with one balloon on a morning meadow, and somebody who holds a button to fill it. Then 22,000 of them
arrive, one for every "I love you". A small pink palace builds itself around a door with two names on it, tears
itself out of the ground and flies. The way up is scrolled: past photos that hang on balloons, through a sunset,
a swing below the house, a thunderstorm that costs a few balloons, a night full of lanterns, and out into the
morning, where the balloons turn out to be a heart.

After that the palace stays in the sky, in the light of whatever time it is outside. A brass panel with eight bells
opens its rooms: photos, "I love you" in 117 languages, letters, papers that two people sign from two phones, a
window with a camera, prints that can be ordered, and a workshop where anybody builds a palace for their own person
and sends it as a link.

Vite, TypeScript, Preact and Three.js with shaders of its own. The palace, the light on it and every cloud were made
for this page (see `studio`); there are no stock models and no stock pictures. There is no server either: photos,
signatures and orders stay on the device, and a palace for somebody else travels inside its link.

## Run it

```sh
npm install
npm run dev            # http://localhost:3180
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: hawai-mahal.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`, every
picture as `NNN.webp`. Which one appears where, and what is written under it, is in `src/content.ts` and
`src/photos.ts`. The packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `music.mp3` next to `index.html` is played instead if there is one, and
when neither can start a small music box plays. Every other sound is made on the spot (`src/app/sound.ts`).

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the first page: works by itself, long before the rest has arrived |
| `src/story` | the opening and the flight: camera, photos on balloons, storm, lanterns, sentences |
| `src/bunch` | the 22,000 balloons: how they find their place, their colours, how one pops |
| `src/palace` | the palace, its ropes, the pieces it builds itself from |
| `src/sky` | five skies, the light between them, clouds that fly by |
| `src/home` | the palace that stays: the sun on its slider, what the house says, fireworks |
| `src/pages` | the rooms, and the links that travel between two phones |
| `src/engine` | the stage: film curve, lens, grain, and a sharpness that follows the phone |
| `studio` | the clouds (a path tracer in C) and the palace with its baked light (Python and Blender) |
| `scripts` | the packer, and the order in which the story needs its files |

Every phone gets what it can carry. Phones with little memory get smaller skies, the picture gets softer before it
gets slow, a page that lost its picture comes back at the same place, and a phone that cannot draw in three
dimensions gets the house as a picture, with all its rooms.

## Fonts

Yatra One, Laila and Kalam, all under the SIL Open Font License. In Laila the opening quotation mark had lost one of
its two strokes; the copies here have it back.
