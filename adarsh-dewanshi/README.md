# Adarsh × Dewanshi

A scrapbook, in motion: only the photos of the two of us, 117 ways to say
"I love you", the letter, and a song.

Next.js (static export) · GSAP (ScrollTrigger, Draggable, Inertia, Flip, DrawSVG,
MotionPath, Physics2D, SplitText) · Lenis

## What's on the page

| | Chapter | What it does |
|---|---|---|
| | The envelope | a sealed envelope; tap the wax seal, it cracks, the flap opens and the letter slides out |
| | Cover | both names written by hand, polaroids tossed around (drag them; on a computer they lean towards the mouse) |
| 1 | The 22,000 | 22,000 "I love you"s in 117 languages, drawn with WebGL, fly in and develop like a darkroom print into a photo of us; a glint crosses it, it beats like a heart, the camera zooms in until the words read, then the print is pegged up to dry. A magnifying glass shows which language each word is in |
| 2 | The photo booth | the selfie burst plays as a live photo; the big button counts 3-2-1, flashes and prints a new strip |
| ✦ | The live booth | a real photo booth that uses the camera (see below) |
| 3 | Our story, so far | polaroids pegged on a string of fairy lights that slides past; they swing as you scroll |
| 4 | Our little book | a book that opens and turns its own pages as you scroll (page by page on phones) |
| 5 | The pile | polaroids on a picnic blanket: drag, throw, tap to read the back, "tidy up" |
| 6 | Do you remember? | a memory game: 12 face-down polaroids, find the 6 pairs of us. Counts moves and time and remembers the best score |
| 7 | The jar of 117 | tap the jar: a paper heart flies out and unfolds into "I love you" in one of 117 languages |
| 8 | Your turn: say it back | she writes "I love you" on a note in any language (native script or typed out, like "hu tane prem karu chu") and the page says which language it was, stamps it and keeps count: "22,000 me vs N you". A share button sends it to Adarsh |
| 9 | A bouquet of love cards | a wrapped bouquet blooms as you scroll; tap any of the 9 flowers and a little card flies out of it. Opening all nine rains hearts |
| 10 | Things I love about you | a notebook page, ticked off one line at a time |
| 11 | Love coupons | scratch the silver foil (finger or mouse) to find out she won 8 love coupons, then a book of 8 tickets: tap "use this coupon" twice and it gets stamped "redeemed" with the date; "tell Adarsh" shares it |
| 12 | Open when… | six airmail envelopes (open when you miss me, can't sleep, are sad, we've had a fight, need a laugh, feel like you're not enough). The seal cracks, the flap opens and a letter with a photo comes out |
| 13 | A letter | on lined paper, written line by line by a fountain pen, then signed |
| 14 | One question | the "no" button doesn't want to be pressed; "yes" ends in confetti and a lifetime pass, stamped |
| | Footer | every photo of us on one contact sheet; a paper plane back to the top |

Chapters are torn from each other like paper, and every polaroid develops like
instant film the first time it is seen. While the music is on, little sounds are
made on the spot (seal, shutter, pages, pops, a chime).

Nothing on the page sits on top of anything else: the polaroids are placed so no photo
covers another photo or any words until you drag it there. The bar at the top (stamp,
cassette, heart, contents) slides away while you scroll down, so it never covers what you
are reading, and comes back as soon as you scroll up.

**contents** (top right) lists all 15 chapters and jumps to any of them.

### Little surprises

* **double-tap** (or double-click) anywhere quiet: a heart pops out where you tapped,
* **hold the A♥D stamp** at the top for a second: a secret note (a quick tap still goes back to the top),
* **type** `dewuuu`, `iloveyou`, `adarsh` or `dewanshi` anywhere on the page: it rains hearts,
* on Android phones the shutter, the seal, the jar and "yes" give a little buzz (iPhones don't let websites vibrate).

### The live booth

Step inside and the camera turns on (it asks first). Pick **1 polaroid** or a
**strip of 4**, pick a film (natural, film, rosy, b&w, vintage), and press the
shutter: 3, 2, 1, flash. The print comes out of the booth and develops. Write a caption
on it in handwriting, then:

* **keep it**: it goes on the polaroid wall (the three newest are pinned on the page),
* **print now**: the browser's print dialog, with only the photo, at real size
  (classic polaroid 3.5 × 4.2 in, strip 2 × 6 in),
* **download** it as a JPEG,
* **order prints**: size (mini, classic, big; strip or double strip), how many, glossy or
  matte, who it's for and a note.

Orders are listed on their own tab like receipts: order number, date, what was ordered,
and a status track (placed → printing → ready to pick up → delivered) that you move
along. Each order can be printed in full, shared ("send to Adarsh" opens the phone's
share sheet with the photo and the order details) or cancelled.

No camera, or camera blocked? Choose a photo from the phone instead (several at once
make a strip).

Photos and orders are kept **on the device that took them** (IndexedDB in the browser);
nothing is uploaded. Orders placed on her phone show on her phone. A shared order list
between two phones would need a small backend. The camera only works on `https://`
(Vercel and Netlify are) or `localhost`.

The games remember things on the same device too (in `localStorage`, never uploaded):
the best memory score (`us-memory-best`), the languages she has said it in (`us-said`),
the flowers already opened (`us-bouquet`), scratched and redeemed coupons (`us-coupons`)
and opened letters (`us-openwhen`). Clearing the browser's site data starts them over;
the coupons also have a "start again" link.

Every photo opens in a lightbox (arrows, keys, swipe). The song plays from
`public/music.mp3` if present, otherwise it streams from YouTube; if neither can play,
a small music box plays instead. The cassette in the corner mutes it.

## Make it yours

* Everything personal is in **`app/content.ts`**: names, captions, the story, the book,
  the notes on the back of the polaroids, reasons, the letter, the question, the song,
  the memory-game photos (`memory`), the say-it examples (`sayit`), the bouquet cards
  (`bouquet`), the coupons (`coupons`) and the open-when letters (`openWhen`).
* Say-it-back recognises the 117 languages of the 22,000 plus common typed-out forms;
  add more spellings in `app/data/aliases.ts`.
* The photo written in 22,000 words is `mosaic` in `content.ts` (one for wide screens,
  one for phones, with where the faces are).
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
