# The Museum of Dewuu

One night, one visitor. A palace builds itself around golden letters, the frames come alive, a room of
marble slabs lights up from behind, one flame fills a hall of 22,000 mirrors, and 22,000 lanterns rise
into a heart over a lake. Afterwards the museum stays open: a map, the collection, letters in glass
cases, a portrait studio, a gift shop, a deed that two people sign from two phones, an archive of
22,000 "I love you"s, and a workshop that builds a museum for somebody else and packs it into a link.

Vite, TypeScript, Preact and Three.js. Everything a visitor makes stays on their own device.

## Run it

```sh
npm install
npm run dev            # http://localhost:3150
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: museum-of-dewuu.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The museum needs them in
`public/photos`: every picture as `NNN.webp`, and for the ones that hang in the hall a depth map
`NNN-d.webp` (near is bright). Which picture hangs where is written in `src/content.ts` and
`src/photos.ts`. The packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `music.mp3` next to the page is played instead if there is
one, and when neither can start a small music box plays.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/show` | the evening: opening, hall, domed room, night, each a part with marks, cues and holds |
| `src/rooms` | what stands in the rooms: gallery, works, magic around the pictures, rotunda, curtain, empty frame, lake |
| `src/engine` | the stage: textures, shapes, golden letters, mirrors in the floor, bloom and film curve, sharpness that follows the phone |
| `src/app` | ticket, labels, map, collection, and every screen that opens from it |
| `src/app/make` | the workshop, the sealed links, and what a visitor of such a link sees |
| `studio` | the Python scripts that painted the textures, built the palace and baked its light |
| `scripts` | the packer, and the order in which the walk needs its files |

Links: `#make` opens the workshop, `#sign=`, `#order=` and `#for=` are made by the museum itself.
