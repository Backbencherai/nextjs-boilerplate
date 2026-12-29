# Dew

One website about one dewdrop. She is called Dewuu, and the dew was in there all along.

It begins with a misted window at night on which somebody has written her name with a finger. Wiped clear, it is a garden
under the moon: out of thin air, water settles on a heart-shaped leaf until it spells the name again. The sun comes up,
everything runs together into one drop, and the two of them are in it. From there on she scrolls. She lets it fall; it
lands in a spider's web in which every drop holds a photograph; on a lotus leaf two drops, a face in each, become one;
where it hits the pond the water throws up a crown, and time stops until it is gold; the pond gets quiet and somebody
looks out of it; the drop goes up into the clouds, from where a rainbow is a full circle, which is to say a ring; it
comes back as rain through a night full of lights. And in the morning it hangs on the leaf again.

The leaf stays. It has the light of whatever time it is outside, and eight drops lie on it that open the rooms: photos
behind misted glass, letters, a paper that two people sign from two phones, a mirror that mists over and is wiped with
a finger, prints that can be ordered, a window to write on whose words travel in a link, a picture for two phones that
lie next to each other, and a workshop where anybody makes the whole thing for their own person. At the tip of the leaf
hangs one more drop. It falls once every minute, at the same moment on every phone.

Vite, TypeScript, Preact and Three.js with shaders of its own. The garden, the leaf, the lotus and the clouds were made
for this page (see `studio`); there are no stock models and no stock pictures. There is no server either: photos,
signatures and orders stay on the device, and a page for somebody else travels inside its link.

## Run it

```sh
npm install
npm run dev            # http://localhost:3195
npm run check          # types
npm run build          # a folder for any static host: dist/
npm run build:single   # one file with everything inside: dew.html
```

For Vercel, rename the single file to `index.html` and drop it in.

## What is not in this repository

The photos are private and are never committed (see `.gitignore`). The page needs them in `public/photos`, every
picture as `NNN.webp`. Which one is in which drop, and what is said about it, is in `src/content.ts` and
`src/photos.ts`. The packer stops with a message when the folder is empty.

The song comes from YouTube. A file called `music.mp3` next to `index.html` is played instead if there is one, and
when neither can start a small music box plays. Every other sound, from the first tick of the dew to the rain, is made
on the spot (`src/app/sound.ts`).

## How the water is made

A drop is a lens. What is in it is not painted on: a ray goes in at the front, is bent the way water bends light, and
comes out at the back into the picture of the garden that was taken in all directions. That is why the world stands on
its head in every drop on the page, the smallest ones in the web included, and why the sun is at the bottom. The hanging
drop, the two that melt together and the crown are shapes worked out anew for every picture. Everything goes through
one lens at the end that is only sharp where the eye should be.

## Where things are

| Folder | What it holds |
| --- | --- |
| `index.html` | the misted window: works by itself, long before the rest has arrived |
| `src/content.ts` | every word of the film, the letters, which photo is where |
| `src/story` | the opening, the way through the film, the camera, what a finger does on the way |
| `src/world` | what everything is made of: drops, web, crown, pond, leaf, lotus, rain, misted glass |
| `src/engine` | the stage: light in real numbers, the macro lens, film curve, a sharpness that follows the phone |
| `src/home` | the leaf at any hour of the day, its eight drops, and the one that falls every minute |
| `src/pages` | the rooms, and the links that travel between two phones |
| `studio` | the garden, the leaf, the envelopes (Blender, Python) and the clouds (a path tracer in C) |
| `scripts` | the packer, and the order in which the story needs its files |

Every phone gets what it can carry. The picture gets softer before it gets slow, a page that lost its picture comes back
at the same place, and a phone that cannot draw in three dimensions gets a drawn home with all its rooms. Whoever asked
their phone for less movement goes straight home.

## Fonts

Instrument Serif and Instrument Sans (SIL Open Font License), Satisfy by Sideshow (Apache License 2.0). The pen on the
paper writes with EMS Allure by Sheldon B. Michaels, a single line version of Allura (SIL Open Font License).
