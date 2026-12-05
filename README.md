# Nest Run

**Made by Adarsh Birla**

Nest Run is a relaxed, drop-in 3D multiplayer browser game. One friend creates a private room and shares the link
(for example on WhatsApp). Up to ten players then join the same live world from Android or a PC. You sneak eggs past
their guardian birds, carry them home to your pen in the timber hatchery barn, hatch them, and earn coins to train
your sprint and expand your pen. There's no round timer. Players can join late, and the room stays alive when the
creator leaves.

![Meadow and pond at first light](docs/screenshots/03-meadow-pond.jpg)

| | |
|---|---|
| ![Goose warning pose](docs/screenshots/06-goose-warning-pose.jpg) | ![Finished hatchery pen](docs/screenshots/09-hatchery-pen-finished.jpg) |
| ![Turkey tail-fan warning](docs/screenshots/07-turkey-warning-fan.jpg) | ![Phone landscape controls](docs/screenshots/12-phone-landscape-touch.jpg) |

---

## 1. Run it on Windows (PowerShell)

Requirements: **Node.js 20 or 22 LTS** (https://nodejs.org). Check it in PowerShell:

```powershell
node -v      # v20.x or v22.x
npm -v
```

### Development (hot reload)

```powershell
cd path\to\nest-run
npm ci                 # installs exactly what package-lock.json pins
npm run dev            # game server on :3001 + Vite dev server on :5173 (proxies /socket.io incl. WebSockets)
```

Open **http://localhost:5173**, enter a name and click **Create Room**. The invite dialog shows **Copy Invite** and
the room URL (`http://localhost:5173/r/<room-code>`). Open that URL in a second browser window to join as another
player.

### Production build (same as hosting)

```powershell
npm ci
npm run build          # Vite client -> dist/client, server bundle -> dist/server/index.js
npm start              # Express serves dist/client and Socket.IO on the same port
```

Open **http://localhost:3000**. To use a different port: `$env:PORT=8080; npm start`.
Health check: **http://localhost:3000/healthz** returns JSON (rooms, players, uptime).

### Tests

```powershell
npm test               # 33 automated tests (unit + 10-client Socket.IO integration + first-loop timing)
npm run typecheck      # TypeScript, no emit
npm run measure:loop   # prints the central pen's first-loop timings with live guardian AI
```

The browser scripts need Playwright with Chromium installed (`npx playwright install chromium`). Build first.
`node scripts/screenshots.mjs` captures the screenshots in `docs/screenshots`. `npx tsx scripts/e2e-run.ts` runs
a desktop browser and an emulated phone through a real run over the network.

---

## 2. Play with friends

### A. localhost only works on its own machine

A `http://localhost:...` invite link only opens on the computer that runs the server. Your friends' phones need either
the same Wi-Fi (B) or public HTTPS hosting (C).

### B. Same Wi-Fi (phones and PCs in one house)

1. Find your PC's local IP address:
   ```powershell
   ipconfig    # look for "IPv4 Address" under your Wi-Fi adapter, e.g. 192.168.1.23
   ```
2. Allow inbound connections once (run PowerShell **as Administrator**; private networks only):
   ```powershell
   New-NetFirewallRule -DisplayName "Nest Run" -Direction Inbound -Protocol TCP -LocalPort 3000,5173 -Action Allow -Profile Private
   ```
   Your Wi-Fi network must be set to *Private* in Windows settings.
3. Start the game with `npm start` (or `npm run dev`). On the PC, open it **using the IP address, not localhost**:
   `http://192.168.1.23:3000` (or `:5173` in dev). Invite links use the address you opened, so they now work for
   everyone on the same Wi-Fi.
4. Create a room, tap **Copy Invite** and send it. Phones on the same Wi-Fi open it directly.

Over plain `http://` on a LAN, some phone browsers block the clipboard. The game then selects the link so you can
copy it, and the **WhatsApp** button always works.

### C. Public HTTPS hosting on Render (optional)

Nest Run needs **one long-running Node process**, because rooms live in memory and use WebSockets. A Render *Web
Service* fits that (https://render.com/docs/websocket). Deploying is optional. Hosting can cost money depending on
the plan you pick, and nothing in this repo deploys automatically.

1. Push this repository to GitHub.
2. In Render: **New → Web Service**, then connect the repository.
3. Settings:
   - **Runtime:** Node
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/healthz`
   - **Instance count:** 1. Rooms are in memory, so don't scale to several instances.
   - Environment: `NODE_VERSION=22`. Render sets `PORT` itself, and the server binds `0.0.0.0:$PORT`.
4. Deploy. Your origin looks like `https://nest-run-xxxx.onrender.com`.
   - Health: `https://nest-run-xxxx.onrender.com/healthz`
   - A join link created there looks like `https://nest-run-xxxx.onrender.com/r/Q7m2Kx_d9LpA`
5. Test with **two independent devices**, for example a PC on home internet and a phone on mobile data. Only after
   both join the same room should you call the URL live.

Free instances on some hosts sleep when idle, and restarting the process ends all open rooms. Socket.IO
automatically falls back to HTTP long-polling if a network blocks WebSockets.

`.env.example` lists the variables (`PORT`, `SERVER_PORT` for dev, optional `PUBLIC_ORIGIN`, and `NEST_DEBUG`, which
must stay `0` in production).

---

## 3. How to play

The first objective reads **"Bring a pond egg back to your blue gate."** Your name is on a sign above your pen's blue
gate inside the hatchery. A goose turns straw by the pond.

| | Desktop | Android (landscape) |
|---|---|---|
| Move | WASD / arrows | left thumbstick |
| Look | mouse (click the game to lock the pointer; right-drag also works) | drag on the right half |
| Sprint | hold Shift | **Sprint** button (toggle) |
| Crouch | C (toggle) | **Crouch** button (toggle) |
| Action | E (take egg, deposit, train, open pen) | big **E** button, or tap the egg / prompt |

* Walk 3.6 m/s, sprint 6 m/s, crouch 2 m/s. Sprint drains 20 of your 100 stamina per second. Stamina regenerates at
  12/s once you've stopped sprinting for one second. Carrying an egg (with both hands) multiplies your speed by 0.88.
* **Wait for the guardian to dip its head**, then take the egg. The nest empties for everyone at once and the alarm
  sounds. The direct path home crosses noisy **gravel**: sprinting there is heard within 7 m. The slightly longer
  path behind the **reeds** breaks line of sight.
* Guardians patrol → notice → **warn for 0.9 s** (goose neck rises and it hisses; turkey fans its tail; ostrich looks
  over the grass and stamps) → chase → search your last known spot for 3 s → return. If one catches you, you
  stumble and drop the egg on reachable ground, then get 3 s of immunity. A dropped egg is fair game for anyone
  after 1 s and vanishes after 20 s. Another player can distract a guardian or intercept a fumbled egg. Birds never
  cross the blue-gate line (z ≥ 28).
* Deposit at your own gate. The shell rocks, a hatchling emerges, and it earns coins every 10 s. A full pen offers to
  release a bird (with confirmation). An incoming egg is never thrown away silently.
* Treadmill: your first 3-second session is free (+0.25 m/s sprint). Later sessions cost 6 / 15 / 30 coins, up to
  +1 m/s. Pen slots expand from 3 to 6 for 35 / 70 / 120 coins.
* Every 6 minutes a **speckled egg** appears for 60 s, with its location and a countdown in the HUD. Late joiners
  see it too. Hatch it for a speckled bird with double income.
* Progress is **private-room session progress**: it lives in the room while it's open. If you disconnect, your pen
  is held for 60 s and reconnecting restores everything (a carried egg is dropped once when you disconnect).

| Habitat (X,Z) | Guardian tell | Nests / respawn | Hatch / income | Sight / chase |
|---|---|---|---|---|
| Goose pond (0,10) | Neck rises, hiss, short charge. Reeds block sight. | 8 / 6 s | 5 s / 2 coins per 10 s | 10 m / 4.8 m/s |
| Turkey orchard (−33,−15) | Tail fans open before a rush. Tree rows give cover. | 5 / 10 s | 9 s / 5 coins per 10 s | 13 m / 5.6 m/s |
| Ostrich paddock (23,−44) | Looks over the grass, stamps, then accelerates. Feed bins are solid cover. | 3 / 18 s | 15 s / 12 coins per 10 s | 17 m / 6.4 m/s |

---

## 4. Architecture

TypeScript everywhere. Three.js + Vite on the client. Node.js + Express + Socket.IO 4 on the server, on **one
origin**: Express serves `dist/client`, and Socket.IO attaches to the same HTTP server, bound to `0.0.0.0:$PORT`.

```
shared/constants.ts   all tuning (speeds, stamina, species table, costs, AI timings)
shared/map.ts         world layout + colliders/occluders/terrain, LOS & reach tests (identical on server and client)
shared/movement.ts    deterministic movement step, input sanitising (server sim + client prediction)
shared/protocol.ts    snapshot / event / action types
server/index.ts       Express + Socket.IO, /healthz, /r/:slug SPA route
server/rooms.ts       room registry, socket wiring, per-room broadcasts (io.to(roomId))
server/room.ts        one room: seats + reconnect tokens, 20 Hz fixed step, actions, snapshots (10 Hz)
server/eggs.ts        brief's claimEgg starter + nest respawn, drop, deposit (consume-once)
server/guardians.ts   guardian AI state machine
server/economy.ts     hatching, income ticks, training, pen expansion
client/src/net.ts     Socket.IO client, create/join, tokens in localStorage, acknowledged actions
client/src/game.ts    loop, prediction + reconciliation, 100 ms interpolation, interactions
client/src/render/*   world, birds (procedural rigs + LOD), eggs, avatars, textures
client/src/camera.ts  shoulder camera with collision, sensitivity, reduced motion
client/src/input.ts   keyboard/mouse + touch thumbstick/look/buttons
client/src/hud.ts     HUD; client/src/audio.ts synthesized audio
```

**Netcode**
* The server simulates fixed 20 Hz steps with bounded catch-up (at most 5 steps per update) and publishes snapshots
  at 10 Hz to `io.to(roomId)` only.
* Clients send sanitised, finite direction input (clamped to unit length), sprint/crouch flags and a sequence number
  at 20 Hz. The server drops duplicated or out-of-order sequences, rate-limits to 32 inputs/s, caps the queue and
  zeroes stale input.
* The client predicts the local player with the same `stepMotion` and the same colliders. It reconciles to the
  server's last processed sequence by replaying pending inputs, and smooths any correction. Remote players and birds
  are interpolated about 100 ms behind server time.
* The server never accepts client coordinates, coins or hatch results. It validates collision, movement, range,
  ownership, room, line of reach, action cooldown (150 ms) and input rate. Every timer (respawn, hatch, income,
  immunity, reservations, speckled egg) runs from server time.
* `claimEgg` runs synchronously inside the room's action handler on canonical room-local objects. The nest respawn is
  scheduled only when the pre-claim state was `nest`. Every respawn gets a new instance ID. A deposit consumes the
  held ID exactly once.
* Rooms: cryptographically random 12-character invite slugs (`crypto.randomBytes(9)` → base64url) and a per-seat
  reconnect token (`randomBytes(18)`, compared in constant time). An empty room is deleted after the 60 s reconnect
  grace.

---

## 5. What was tested, and results

See **[docs/TEST-REPORT.md](docs/TEST-REPORT.md)** for the full list of tests that were actually run and their
output, including the first-loop measurement and frame times. The physical phone and PC hardware check is
**pending**. Section 5 of the test report explains how to do it.

## 6. Assets & credits

All models, textures and sounds are original and generated in code. See [ASSETS.md](ASSETS.md), which also covers the
optional Poly Haven (CC0) textures and how to fetch them.

Made by Adarsh Birla.
