# Adarsh × Dewanshi

A scrapbook, in motion: only the photos of the two of us, 117 ways to say
"I love you", the letter, and a song.

Next.js (static export) · GSAP (ScrollTrigger, Draggable, Inertia, Flip, DrawSVG,
MotionPath, Physics2D, SplitText) · Lenis

## What's on the page

| | Chapter | What it does |
|---|---|---|
| | The envelope | a sealed envelope; tap the wax seal, it cracks, the flap opens and the letter slides out |
| | Cover | both names written by hand, polaroids tossed around (drag them on a computer) |
| 1 | Our story, so far | polaroids pegged on a string of fairy lights that slides past; they swing as you scroll |
| 2 | The photo booth | the selfie burst plays as a live photo; the big button flashes and prints a new strip |
| 3 | Our little book | a book that opens and turns its own pages as you scroll (page by page on phones) |
| 4 | The pile | polaroids on a picnic blanket: drag, throw, tap to read the back, "tidy up" |
| 5 | The jar of 117 | tap the jar: a paper heart flies out and unfolds into "I love you" in one of 117 languages |
| 6 | Things I love about you | a notebook page, ticked off one line at a time |
| 7 | A letter | on lined paper, writing itself line by line |
| 8 | One question | the "no" button doesn't want to be pressed; "yes" ends in confetti |
| | Footer | every photo of us on one contact sheet; a paper plane back to the top |

Every photo opens in a lightbox (arrows, keys, swipe). The song plays from
`public/music.mp3` if present, otherwise it streams from YouTube; if neither can play,
a small music box plays instead. The cassette in the corner mutes it.

## Make it yours

* Everything personal is in **`app/content.ts`**: names, captions, the story, the book,
  the notes on the back of the polaroids, reasons, the letter, the question, the song.
* Photos live in `public/photos/full/NNN.jpg` and `public/photos/thumbs/NNN.jpg`
  (`photos.py` makes both from a folder: it is in `adashi/scripts/` in the repository and in
  `scripts/` in the source download). Only the ids listed in `BOTH` are used.
  They are git-ignored on purpose.
* Song (optional): put an mp3 at `public/music.mp3`.

## Run and build

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # static site in out/
npm run build:single   # everything in ONE file: adarsh-dewanshi.html (needs Python + Pillow)
```

Deploy `out/` (or the single file, renamed `index.html`, in a folder) to Netlify Drop or Vercel.
