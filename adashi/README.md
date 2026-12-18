# ADASHI

A love story, in motion: a one-page site of photographs, 117 ways to say
"I love you", and a song.

Next.js (static export) · GSAP (ScrollTrigger, SplitText, Draggable, Inertia) · Lenis · three.js

## What's on the page

| | Section | What it does |
|---|---|---|
| | Loader | counts to 100 over flickering photos; **Enter with sound** opens the window into the hero |
| | Hero | full-bleed photo, the name rises letter by letter, parallax on scroll and pointer |
| 01 | The idea | the sentence lights up word by word as you read; numbers count up |
| 02 | Chapters | eleven chapters on a track that slides sideways (stacked on phones) |
| 03 | Around us | 24 photos on a turning 3D ring: scroll turns it, drag spins it, tap opens a photo |
| 04 | Moments | an index; a photo follows the cursor (thumbnails on phones) |
| 05 | Reasons | cards that stack over each other |
| 06 | Frames | all 71 photos as a flipbook driven by scroll |
| 07 | The wall | an endless wall you can drag and throw |
| 08 | A letter | lines reveal as you scroll |
| 09 | Say it back | tap: the words scramble into the next of 117 languages |

Every photo opens in a lightbox (arrows, keys, swipe). The song plays from
`public/music.mp3` if present, otherwise it streams from YouTube; if neither can play,
a small music box plays instead.

## Make it yours

* Everything personal is in **`app/content.ts`**: names, captions, chapters, reasons,
  the letter, the song.
* Photos: `python3 scripts/photos.py path/to/photos` writes `public/photos/full/NNN.jpg` and
  `public/photos/thumbs/NNN.jpg` in name order. They are git-ignored on purpose.
* Song (optional): put an mp3 at `public/music.mp3`.

## Run and build

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # static site in out/
npm run build:single   # everything in ONE file: adashi.html (needs Python + Pillow)
```

Deploy `out/` (or the single file, renamed `index.html`, in a folder) to Netlify Drop or Vercel.
