# Darpan

One website about a mirror and a light. *Adarsh* is an old word for mirror, *Dewanshi* means a piece of what shines, and
*darpan* is the glass one looks into. The idea was in both names all along.

It begins in complete darkness, with one match. Struck, it is a flame that stays at the tip of her finger for the rest of
the story, and it is the only light there is: a small mirror answers it, then the one beside it, then a hall of
thousands of them that builds itself outwards from her hand, until every single one turns and shows the two of them. From
there on she scrolls. A hand mirror writes its name on the wall in light, a mirror that looks like plain metal turns out
to have a picture inside it, broken bangles become a pattern that never comes back, the mirrors on a garba skirt catch a
few faces, one mirror breaks (time nearly stops, and there is a photograph in every splinter) and is mended with gold,
the flame goes out and the moon, which is a mirror too, takes over, two mirrors stand face to face and do not end. And
then it is morning.

What stays is a wall with an arch and eight niches, in the light of whatever time it is outside: photos that turn round
and have a note on the back, letters in mirror writing, a paper that two people sign from two phones, a mirror that
answers questions and takes polaroids, prints that can be ordered, a kaleidoscope whose pattern can be sent, words that
go over the moon, a page that is only right in a real mirror, and a workshop where anybody makes the whole hall for
their own person.

Vite, TypeScript, Preact and Three.js with shaders of its own. The hall, the frames, the niches, the letters and the
hand mirror were made for this page (see `studio`); there are no stock models and no stock pictures. There is no server
either: photos, signatures and orders stay on the device, and a hall for somebody else travels inside its link.

## Run it

```sh
npm install
npm run dev            # http://localhost:3197
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: darpan.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`, every
picture as `NNN.webp`. Which one hangs where, and what is said about it, is in `src/content.ts` and `src/photos.ts`. The
packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `music.mp3` next to `index.html` is played instead if there is one, and when
neither can start a small music box plays. Every other sound, from the match to the last echo between two mirrors, is
made on the spot (`src/app/sound.ts`).

## How the light is made

The flame is a real source of light in every scene: it follows the finger, and everything in the hall is lit by it and by
nothing else (`src/world/hall.ts`). Every small mirror is a piece of its own that is tilted a little, so it finds the
flame, a lamp or the dark by itself when she moves. What is in focus and what is not is worked out for every dot, the
way a lens would do it (`src/engine/lens.ts`). The first page works by itself, long before the rest has arrived, and
borrows its fire from the same file.

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the dark and the match |
| `src/content.ts` | every word of the film, the letters, which photo is where |
| `src/story` | the opening, the way through the film, the camera |
| `src/acts` | the places on the way: hall, hand mirror, kaleidoscope, moon, two mirrors |
| `src/world` | what everything is made of: mirrors, lacquer, gold, flames, glass, niches |
| `src/home` | the wall with the arch, and what time it is there |
| `src/pages` | the rooms |
| `src/engine` | the picture itself: light, lens, pieces, loading |
| `scripts/pack.mjs` | puts everything into one file that can be used while it is still arriving |
| `studio` | the Python and Blender scripts that made the ornament, the niches and the letters |
