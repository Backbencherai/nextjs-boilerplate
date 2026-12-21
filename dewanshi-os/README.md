# DewanshiOS

A whole operating system made for one person. It boots, she unlocks it with her
heart, and every app on it is about the two of us.

Next.js (static export) · React · GSAP (Draggable, DrawSVG, Physics2D)

## How it works

* **Boot.** A heart draws itself, the A♥D monogram fills in and the system loads
  (tap or press a key to skip; it boots faster the next time).
* **Lock screen.** The time, a greeting and two notifications from Adarsh. **Hold the heart**
  until the ring fills, then let go: the song starts and the phone opens. Enter or Space
  work too, and "unlock without sound" opens it quietly. Tapping a notification unlocks
  straight into it.
* **On a phone** it is a phone: home screen with widgets (photo memories, the song, the
  live 22,000 counter, the weather), app icons and a dock. Apps zoom open out of their icon;
  tap or swipe up on the bar at the bottom to go home (the browser's back button works too).
* **On a computer** it is a desktop: a menu bar (the ♥ menu has About, Settings, Software
  Update, Lock Screen, Restart), files on the desktop, widgets, and windows you can drag by
  their title, minimise into the dock, or double-click to fill the screen. The dock magnifies
  under the mouse.
* **Notifications** from Adarsh drop in while she looks around, like "I love you" in a
  new language. Do Not Disturb (Settings) keeps them quiet.

## The apps

| App | What it does |
|---|---|
| Messages | Adarsh texts her, one message at a time. She can answer in any language: he recognises which one and replies. Quick replies, double-tap a bubble to heart it, links that open the other apps |
| Photos | Library, For You (memories that play as a film with the song, a featured photo, favourites) and Albums, including **Photo booth** with every print from Camera. The viewer swipes, favourites, downloads and sets a photo as the wallpaper |
| Camera | A photo booth: a **polaroid** or a **strip of 4**, five looks (natural, film, rosy, b&w, vintage), a 3-second timer, front or back camera. The print comes out and develops; write a caption on it by hand, save, share or delete. It goes to Photos › Photo booth. No camera? "Use a photo of us" prints one from our photos |
| Music | Jiya Dhadak Dhadak: play, pause, restart, like, share, and a visualiser that moves with it |
| Translate | 117 ways to say "I love you": listen to it (with the phone's own voices), "surprise me", **Say it back** (she writes it in any language and it says which one) and a **Passport** of stamps for every language she has said it in |
| Notes | The letter (it writes itself the first time), reasons I love you, our bucket list (tick them off), little notes, and the 22,000 |
| Mail | Six "open when…" letters, each sealed until she breaks the seal |
| Wallet | Love coupons as passes: hold to redeem, and it remembers each time. One mystery pass to scratch |
| Games | **Memory** (find the six pairs of us), **Guess the language** (ten rounds; right answers add passport stamps) and **Catch my hearts** (thirty seconds; gold hearts are worth three, broken ones cost two) |
| Health | A heart rate that races while the song plays or when she taps the heart (phones that can, buzz). Rings for love, apps explored and water; a water tracker, a mood check-in, and a one-minute breathing exercise |
| Weather | 100% chance of hugs: hourly and 10-day forecasts, and a sky that follows the time of day |
| Flowers | A bouquet of nine flowers. Each one hides a card; "water them" makes them perk up |
| Settings | Light or dark, the wallpaper (any photo of us), sounds, our song, Do Not Disturb, Love (it can't be turned off), About, Lock Screen, Restart, and Erase to start over |
| Software Update | **Forever 1.0**, the question. The "Later" button runs away |
| Trash | On a computer only: the things we threw away. Empty Trash |

**Esc** closes the app on top (the first Esc only leaves a text field) and closes photos,
cards and other things opened inside an app first.

## Kept on her device

Everything she does (replies, favourites, prints, coupons used, best scores, mood, water,
stamps, which letters are open) is kept in the browser on her device (`localStorage`, and
IndexedDB for the camera's prints). Nothing is uploaded anywhere. Settings › Erase clears it
all and starts again.

The camera only works when the site is opened over `https://` (Vercel and Netlify are) or on
`localhost`.

## Make it yours

* Everything personal is in **`app/content.ts`**: names, captions, albums, memories,
  the chat script, reasons, the letter, little notes, the bucket list, the song, coupons,
  the mystery pass, the open-when letters, the bouquet cards, the memory-game photos,
  Forever 1.0 and the notification texts.
* The 117 languages are in `app/data/languages.ts`; typed-out spellings that "Say it back"
  and Messages understand are in `app/data/aliases.ts`.
* Wallpaper crops (where the faces are) are in `app/os/wall.ts`.
* Photos live in `public/photos/full/NNN.jpg` and `public/photos/thumbs/NNN.jpg` (`photos.py`
  makes both from a folder; it is in `adashi/scripts/` in the repository). Only the ids listed
  in `BOTH` are used. They are git-ignored on purpose.
* Song (optional): put an mp3 at `public/music.mp3`. Without it the song streams from
  YouTube, and if that can't play either, a little music box plays instead.

## Run and build

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # static site in out/
npm run build:single   # everything in ONE file: dewanshi-os.html (needs Python + Pillow)
```

`build:single` uses `scripts/single-file.py` from the repository root. Deploy `out/`, or the
single file renamed `index.html` in a folder, to Vercel or Netlify Drop.
