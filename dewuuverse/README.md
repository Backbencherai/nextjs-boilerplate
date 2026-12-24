# Dewuuverse

A universe that starts when she holds her finger on it. It explodes into being, two galaxies meet and
become a heart of 22,000 stars, the stars draw two faces, a black hole opens into a corridor of every
photo there is, a sun is born, planets gather around it, and 13.8 billion years later the camera falls
through the clouds of the Earth onto one roof, where one photo is showing on a cloth.

Afterwards the system stays: eight worlds that turn around her, each with a place of its own. A ring made
of 22,000 "I love you"s in 117 languages that one can fly along, word by word. The roof, with a sky one can
write in. A dancing world. Letters. A photo booth on the moon that prints and takes orders. Seven laws that
two people sign from two phones. And a world that is still warm, where somebody builds a whole universe for
their own person and sends it as a link.

Vite, TypeScript, Preact and Three.js with shaders of its own. Everything a visitor makes stays on their
own device; a universe for somebody else travels inside its link and is never uploaded.

## Run it

```sh
npm install
npm run dev            # http://localhost:3170
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: dewuuverse.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`:
every picture as `NNN.webp`, and next to it a depth map `NNN-d.webp` (near is bright). Which picture appears
where is written in `src/content.ts` and `src/photos.ts`. The packer stops with a message when the folder is
empty.

The song comes from YouTube. A file called `music.mp3` next to the page is played instead if there is one,
and when neither can start a small music box plays.

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the first page: a small shader of its own that runs before anything else has loaded |
| `src/film` | the film: its parts, sentences, clock, and what each phone can take |
| `src/space` | dust, galaxies, black hole, corridor, sun, worlds, ring of words, Earth |
| `src/roof` | the roof in the evening, and the fall down to it |
| `src/places` | the system one lives in afterwards, and the worlds one can stand in |
| `src/pages` | what opens at a world: letters, moon, laws, languages, the workshop |
| `src/engine` | the stage: textures, noise, bloom and film curve, sharpness that follows the phone |
| `studio` | the Python scripts that painted the surfaces, built the roof and baked its light in Blender |
| `scripts` | the packer, and the order in which the film needs its files |

Every phone gets what it can carry. The stage tries out once which picture format really works (`src/engine/probe.ts`).
Phones with little memory, and those that have lost a picture before, get the same film on smaller surfaces
(`src/engine/light.ts`). Phones without WebGL 2 get the same story with flat pictures instead of a blank page.

Links: `#make` opens the workshop; `#u=`, `#sign=` and `#order=` are made by the page itself.

## Credits

Day, night, water and cloud maps of the Earth: NASA imagery as packaged in
[three-globe](https://github.com/vasturiano/three-globe) (MIT), reduced and recoloured here.
Fonts: Unbounded, Figtree and Kalam (SIL Open Font License). Everything else was painted, modelled and
written for this page.
