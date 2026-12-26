# Dhak Dhak

A heartbeat makes two sounds. This page happens in the third of a second between them.

A jewelled heart hangs on a chain and only starts for one person. She holds it, it beats once, bursts open,
and time almost stops. The way leads through four chambers, each with a machine inside: a drum that knows
"I love you" in 117 languages and counts to 22,000, a reel that laughs at the same places every time, a hall
of 1,260 mirrors on the last night of garba, and a desk where a pen writes her name. Then time moves again,
and the second beat comes.

Afterwards the photos hang in a gold frame, and six charms open what is left: a heart to feel (it measures a
pulse with the camera), the drum, letters, a gold plate that two people sign from two phones, a photo booth
that takes print orders, and a workshop where somebody builds a heart for their own person and sends it as a link.

Vite, TypeScript, Preact and Three.js with shaders of its own. Every model is made in the browser, from
TypeScript, in a second thread. There is no server: photos, names and orders stay on the device, and a heart
for somebody else travels inside its link.

## Run it

```sh
npm install
npm run dev            # http://localhost:3170
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: dhak-dhak.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`: every
picture as `NNN.webp`, the round picture in the lid as `lid.webp`, and the two drawings in gold wire that appear
in the finale and on the door of the booth as `wire.webp` and `when.webp` (red says how thick, green says when it
is drawn; `studio/wires.py` makes them from a line drawing). Which picture appears where is written in
`src/content.ts` and `src/photos.ts`. The packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `public/music.mp3` is played instead if there is one, and when neither
can start a small music box plays.

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the first page: works by itself, long before the rest has arrived |
| `src/film` | the film: its parts, sentences, clock, and what gets ready when |
| `src/scenes` | the chambers and their machines, the veins between them, letter, mirrors, sparks |
| `src/shape` | the models: heart, clockwork, drum, reel, desk, dancers, frame, plate |
| `src/engine` | the stage: gold, enamel, lens, glow, film curve, and a sharpness that follows the phone |
| `src/home` | frame, gold plate, mirror and workbench that stay afterwards |
| `src/pages` | what opens at a charm |
| `src/flat` | the same heart without depth, for phones that cannot draw in three dimensions |
| `studio` | the Python scripts that painted the enamel and baked the light of the chambers in Blender |
| `scripts` | the packer, and the order in which the film needs its files |

Every phone gets what it can carry. The stage tries out once which picture format really works
(`src/engine/probe.ts`), phones with little memory get smaller surfaces (`src/engine/light.ts`), a page that lost
its picture comes back at the same place, and a phone that keeps losing it gets the version without depth.

Links: `#make` opens the workshop; `#u=`, `#beat=`, `#sign=` and `#order=` are made by the page itself.

## Credits

Fonts: Rozha One, Anek Latin and Kalam (SIL Open Font License). The pen writes with EMS Allure by Sheldon B.
Michaels, a single line version of Allura (SIL Open Font License). The shape of the heart starts from a distance
function by Inigo Quilez. Everything else was modelled, painted and written for this page.
