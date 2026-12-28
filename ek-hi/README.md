# Ek Hi (एक ही)

*Ek hi* is a pun. Read as Hinglish it is "one hi", the message everything started with. Read as Hindi it means "the
only one". The page begins with the first meaning and ends with the second.

It starts with one small domino on a white salt desert. It says "hi", and somebody has to push it. It knocks over a
bigger one, and that one a bigger one, until the thirteenth is as tall as a tower. Out of its fall come 22,000 tiles,
one for every "I love you". The way from there is scrolled: a row of tiles that say it in 117 languages, five fields of
tiles that fall and turn out to be photographs, a tile with a name cut out of it through which the low sun writes on the
ground, a garba night of small lamps that turns around two people, and a morning on which 22,000 tiles fall into place
and one is left standing. Then everything has fallen, except for two tall tiles that lean against each other.

Those two stay. They stand in the desert under the sky of whatever time it is outside, and in front of them are eight
tiles that open the rooms: photos, 117 ways to say it, letters, a paper that two people sign from two phones, a mirror
that turns the camera into falling tiles, prints that can be ordered, a place to draw a row of dominoes with a finger,
and a workshop where anybody builds the whole thing for their own person and sends it as a link.

Vite, TypeScript, Preact and Three.js with shaders of its own. The salt, the tiles and every sky were made for this page
(see `studio` and `src/world`); there are no stock models and no stock pictures. There is no server either: photos,
signatures and orders stay on the device, and a desert for somebody else travels inside its link.

## Run it

```sh
npm install
npm run dev            # http://localhost:3190
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: ek-hi.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`, every
picture as `NNN.webp`. Which one falls into place where, and what is said about it, is in `src/content.ts` and
`src/photos.ts`. The packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `music.mp3` next to `index.html` is played instead if there is one, and
when neither can start a small music box plays. Every other sound, from the first click to the last boom, is made on the
spot (`src/app/sound.ts`).

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the first page: works by itself, long before the rest has arrived |
| `src/content.ts` | every word of the film, the letters, which photo is where |
| `src/story` | the opening, the way through the film, the camera, what a finger does on the way |
| `src/act` | the acts: the first carpet, the languages, the photos, the name, the lamps, the last one, the two |
| `src/world` | what everything is made of: tiles by the thousand, enamel, salt, water, lamps, glare |
| `src/sky` | six skies and the light that belongs to each of them |
| `src/home` | the two tiles at any hour of the day, and what is shown behind the windows of the rooms |
| `src/pages` | the rooms, and the links that travel between two phones |
| `src/engine` | the stage: film curve, lens, grain, and a sharpness that follows the phone |
| `studio` | the skies (a path tracer in C), the moon and the salt (Python) |
| `scripts` | the packer, and the order in which the story needs its files |

Every phone gets what it can carry. Phones with little memory get smaller skies and fewer tiles, the picture gets softer
before it gets slow, a page that lost its picture comes back at the same place, and a phone that cannot draw in three
dimensions gets a drawn home with all its rooms. Whoever asked their phone for less movement goes straight home.

## Fonts

Rozha One, Mukta and Over the Rainbow, all under the SIL Open Font License. The pen on the paper writes with EMS Allure
by Sheldon B. Michaels, a single line version of Allura (SIL Open Font License).

The rows of tiles that write by themselves follow one of the Hershey Fonts. They were originally created by
Dr. A. V. Hershey while working at the U. S. National Bureau of Standards; the format of the font data was originally
created by James Hurt, Cognition, Inc.
