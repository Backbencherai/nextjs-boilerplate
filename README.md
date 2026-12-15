# 22,000 times "I love you" 💖

A romantic, fully animated website: a 3D flower made of 22,000 "I love you"s in 117 languages,
plus love cards, reasons, a bouquet, our memories, a photo heart, a letter and a song.

## 1. Add the song 🎵
Put your song file in `public/` and name it **`music.mp3`** (e.g. *Jiya Dhadak Dhadak*).
It starts playing when she taps the opening heart, and she can mute/unmute it with the
little vinyl button in the bottom-left corner.
To start the song at a particular moment (like the chorus), set `songStartAt` in `app/content.ts`.

## 2. Personalise ✍️
Everything personal is in **`app/content.ts`**: names (`from`, `to`), the letter, the love cards,
the reasons, and the note under every photo. Photos live in `public/photos/`.

## 3. Put it online (Vercel) 🚀
**Option A: no coding (easiest)**
1. Install Node.js from nodejs.org.
2. Open a terminal in this folder and run:
   ```
   npm install
   npx vercel
   ```
3. Log in when it asks, press Enter for every question. It prints your website link.
   Run `npx vercel --prod` to get the final link.

**Option B: through GitHub**
Upload this folder to a **private** GitHub repo, then on vercel.com click
*Add New → Project*, pick the repo, and press *Deploy*. (Keep the repo private so only you
have the photos.)

**Option C: the ready-made folder**
`npm install && npm run build` creates an `out/` folder: a finished website you can
drag-and-drop onto https://app.netlify.com/drop, or deploy with `npx vercel out`.

## Run it on your computer
```
npm install
npm run dev
```
then open http://localhost:3000

Made with: Next.js · React · Three.js (the flower) · GSAP ScrollTrigger (scroll animations) ·
Lenis (smooth scroll) · canvas-confetti (hearts).

## One file with everything

`npm run build:single` builds `love-website.html`: the whole site, fonts and photos in a single
file (needs Python 3 with Pillow: `pip install pillow`). To embed your own mp3 as well:
`python3 scripts/single-file.py out love-website.html public/music.mp3`.
Drop it in a folder as `index.html` and drag the folder onto Netlify Drop, or run `npx vercel --prod` in it.
