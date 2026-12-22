# DewanshiOS 2

A whole operating system made for one person. It grows out of a flower written in
22,000 "I love you"s, she unlocks it with her heart, and every app on it is about the two of us.

Next.js (static export) · React · GSAP · the flower and the film are raw WebGL2, no 3D library

## How it works

* **The opening.** She taps a seed. 22,000 real "I love you"s in 117 languages fly in and build a
  rose, with a live counter of the words and the languages. It blooms, the camera dives in until
  the words can be read, and the words turn into a photo of us. Then they build the phone. Skip is
  always there, and the next visits start much faster. Settings can play it again.
* **Lock screen.** The rose, the time (the words write it), a greeting and two notifications.
  **Hold the heart** until the ring fills, then let go: the song starts and the phone opens.
  Enter or Space work too, and "unlock without sound" opens it quietly.
* **On a phone** it is a phone: home screen with widgets (photo memories, the song, the live
  counter), app icons and a dock. Apps zoom open out of their icon; tap or swipe up on the bar at
  the bottom to go home. The phone's back button works everywhere.
* **On a computer** it is a desktop: a menu bar, files, widgets, a magnifying dock, and windows
  you can drag, minimise and zoom.
* **The island.** Whatever happens by itself (a message, a call, the song, prints coming out) stays
  in the black pill at the top. Nothing ever drops on top of what she is looking at.
* **Adarsh calls.** Once a day, while she is looking around. She can answer, talk back, make the
  call small, or decline and hear about it.

## The apps

| App | What it does |
|---|---|
| Our Story | A film in ten scenes that plays as she scrolls (or press play): photos with real depth, a night drive, garba lights, the credits, and an empty frame for the next photo |
| 22,000 | Every single one of the words, live in 3D. Turn it, pinch into it, tap a word. The words become a flower, the world (each one where people say it), a heart, our names, a photo of us or ∞. Find any language and fly to it; save it as a picture |
| Print Shop | Order real polaroids of our photos or of the booth's: size, how many, glossy or matte, a note. The printer prints them one by one, **My orders** follows every step, "Print on paper" makes a sheet at true size with cutting lines, and an order can be sent to Adarsh |
| Phone | Call Adarsh, three voicemails, and the call history |
| Messages | Adarsh texts her, one message at a time. She can answer in any language and it knows which one it is. Quick replies, double-tap a bubble to heart it, links that open the other apps |
| Photos | Library, For You (memories that play as a film with the song, favourites) and Albums, including **Photo booth** with every print from Camera |
| Camera | A photo booth: a **polaroid** or a **strip of 4**, five looks, a timer, front or back camera. The print comes out and develops; write a caption, then save, order prints or delete. No camera? It can print one from our photos |
| Music | Jiya Dhadak Dhadak: play, pause, restart, like, share, and a visualiser that moves with it |
| Translate | 117 ways to say it: listen (with the phone's own voices), **Say it back** and a **Passport** of stamps |
| Notes | The letter, reasons I love you, our bucket list, little notes, and the 22,000 |
| Mail | Six "open when…" letters, each sealed until she breaks the seal |
| Wallet | Love coupons as passes: hold to redeem. One mystery pass to scratch |
| Games | **Memory**, **Guess the language** and **Catch my hearts** |
| Health | A heart rate that races while the song plays, rings, water, a mood check-in, a breathing exercise |
| Weather | 100% chance of hugs, and a sky that follows the time of day |
| Flowers | A bouquet of nine flowers. Each one hides a card |
| Settings | Light or dark, the wallpaper, sounds, our song, Do Not Disturb, **Send a love note** (a link that arrives on the other phone as a message), **put it on the home screen** as a real app, the opening again, and Erase |
| Software Update | **Forever 1.0**, the question. The "Later" button runs away. Saying yes plays the ending: the words build a heart, then ∞, then our photos, and there is a certificate to sign and save |
| Trash | On a computer only: the things we threw away |

**Esc** closes the thing on top first. With "reduce motion" on, or on a phone that can't draw the
3D flower, everything still works with still pictures.

## Kept on her device

Everything she does (replies, favourites, prints, orders, coupons, scores, the signature) is kept in
the browser on her device (`localStorage`, and IndexedDB for the camera's prints and the orders).
Nothing is uploaded anywhere. Love notes and orders travel inside the link itself, after the `#`,
which is never sent to a server. Settings › Erase clears it all and starts again.

The camera only works when the site is opened over `https://` (Vercel and Netlify are) or on
`localhost`.

## Make it yours

* Everything personal is in **`app/content.ts`**: names, captions, albums, memories, the film, the
  calls and voicemails, the chat, reasons, the letter, the bucket list, the song, coupons,
  the open-when letters, the bouquet cards, Forever 1.0 and the notification texts.
* The 117 languages are in `app/data/languages.ts`; typed-out spellings that "Say it back"
  and Messages understand are in `app/data/aliases.ts`.
* Photos live in `public/photos/full/NNN.jpg` and `public/photos/thumbs/NNN.jpg` (`photos.py`
  makes both from a folder; it is in `adashi/scripts/` in the repository). Only the ids listed
  in `BOTH` are used. The film also uses `us.jpg` and the depth maps in `public/photos/depth/`.
  They are git-ignored on purpose.
* **The song** (optional): put an mp3 at `public/music.mp3`, or `music.mp3` next to the finished
  `index.html`. Without it the song streams from YouTube, and if that can't play either, a little
  music box plays instead.
* **A real voice on the call** (optional): put a recording at `public/call.mp3`, or `call.mp3` next
  to the finished `index.html`. Without it the call is written out word by word.

## Run and build

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # static site in out/
npm run build:single   # everything in ONE file: dewanshi-os.html (needs Python + Pillow)
```

`build:single` uses `scripts/single-file.py` from the repository root. Deploy `out/`, or the
single file renamed `index.html` in a folder, to Vercel or Netlify Drop.

## Where things are

* `app/lib/flower/`: the flower. Words, shapes, shaders and the engine that draws all 22,000.
* `app/os/`: the opening, lock screen, phone, desktop, island, calls and the ending.
* `app/apps/`: one file per app; `apps/story/` is the film.
