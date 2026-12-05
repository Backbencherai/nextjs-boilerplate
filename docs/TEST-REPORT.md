# Nest Run — test report

Environment: Linux cloud container, Node 22.23, Chromium (Playwright) with the **SwiftShader software renderer**
(there's no GPU in the container). Everything below was actually run on that machine. Anything that needs real
hardware is marked **pending**.

## 1. Build commands (tested)

| Command | Result |
|---|---|
| `npm ci` | installs from `package-lock.json` |
| `npm run typecheck` | `tsc --noEmit`: 0 errors |
| `npm run build` | Vite client → `dist/client` (≈665 kB JS, 184 kB gzip), esbuild server → `dist/server/index.js` |
| `npm start` | serves the game + Socket.IO on `0.0.0.0:$PORT`. `GET /healthz` → `{"ok":true,"game":"Nest Run",...}` |
| `npm run dev` | Vite on :5173 with `/socket.io` proxied to the game server on :3001. Checked: `/healthz` and Socket.IO polling through the proxy, plus a **websocket-only** client that created a room via `ws://localhost:5173` |
| `npm test` | **33 / 33 passed** (≈10 s) |

## 2. Automated tests (`npm test`, vitest)

`tests/network.test.ts`: real Socket.IO clients against the real server
- ✓ ten distinct clients join one room and move; an **eleventh gets `room_full`**; a second room receives **no
  leaked players or events**
- ✓ expired / unknown invite links are refused with `not_found` (and malformed slugs too)
- ✓ **ten simultaneous network claims on one egg → exactly one owner**, and all ten observers agree on the holder
- ✓ **ten different nest runs proceed concurrently** (10 claims + 10 deposits, all succeed)
- ✓ **disconnect while carrying** drops the egg exactly once (observers see one `drop` and a ground egg). The pen
  is reserved. **Host departure** keeps the room alive and late joiners can still enter. **Reconnect while
  hatching** with the seat token regains the seat, and the egg hatches as theirs. A forged token gets a new seat
  instead.
- ✓ **duplicated inputs** (same sequence number ×5) are applied once

`tests/eggs.test.ts`: egg lifecycle and economy on a fake server clock
- ✓ brief's `claimEgg` starter: success, plus range / stun / availability / reach / already-carrying refusals
- ✓ ten simultaneous claims → one owner
- ✓ the nest respawns on its own timer with a **new instance ID**. Picking up a ground egg never schedules a spawn.
- ✓ **the same successful deposit sent twice → one hatchling**
- ✓ **deposit at a rival pen** is refused (`not_your_pen`) and the egg stays carried
- ✓ **full pen** → `pen_full` + `offerRelease`. Release needs `confirm: true`, and the egg is never discarded.
- ✓ dropped eggs expire after 20 s
- ✓ free first training session, then 6 coins, paid by three starter goose income ticks (2 × 3)
- ✓ pen expansion 35 / 70 / 120. The speckled bird pays double.

`tests/world.test.ts`: movement, map, guardian AI
- ✓ walk 3.6 m/s, sprint 6 m/s, stamina −20/s, +12/s after a 1 s delay. Carrying ×0.88. Walls stop the runner.
- ✓ hostile input (NaN, Infinity, oversized vectors, bad sequence numbers) is sanitised
- ✓ 10 pens at X = −24…24, Z = 34/46. Nests: 8 goose, 5 turkey, 3 ostrich.
- ✓ **route test for every pen** from every nest (A* on the shared colliders). Each pen is reachable **down either
  side of its row** (each neighbouring lane blocked in turn), and every treadmill is reachable.
- ✓ the centre lane and centre aisle are clear. The gravel strip registers as gravel.
- ✓ reeds break line of sight. The reed route home is longer than the direct gravel route, but < 1.7×.
- ✓ sight cone and range, blind while dipping, gravel sprint heard within 7 m
- ✓ patrol → notice → warn (0.9 s) → chase → catch
- ✓ never enters z ≥ 28, and drops a target that reaches the safe zone
- ✓ chase-target hysteresis. A nearby second player draws attention before pickup.
- ✓ **guardian catch during pickup**: one drop, a stumble, 3 s immunity, no second drop
- ✓ 600-step chaotic six-player simulation: no guardian ever at z ≥ 28

`tests/loop.test.ts`
- ✓ central-pen first loop median between 22 and 38 s across 8 seeds (see §3)

## 3. First-loop duration (central pen, live guardian AI): `npm run measure:loop`

The loop runs spawn → pond egg → home → deposit → hatch (5 s) → first income tick (+10 s) → treadmill session
(3 s), on the server simulation clock with A* routing.

| Runner model | Median | Range (8 seeds) |
|---|---|---|
| Optimal (takes the egg as soon as no goose is looking its way) | 26.0 s | 26.0 – 28.0 s |
| Cautious (waits until no goose could see it at all, e.g. head dipped) | **27.8 s** | 27.1 – 40.3 s |

Tuning change made because of this: the first layout put two goose nests on the pond's south shore, about 13 m
from the gate. That gave a 23.1 s loop, so those nests moved to the flanks and far shore.

## 4. Browser runs (Playwright, headless Chromium, SwiftShader)

- `node scripts/screenshots.mjs docs/screenshots`: captured lobby, invite dialog, first-light spawn, meadow/pond,
  orchard, paddock, **goose / turkey / ostrich warning poses**, **finished hatchery pen** (full pen, lamps, a runner
  on the moving belt), barn interior and exterior, and the phone layout. A second, phone-emulated client joined via
  the invite URL and the host saw both players. The phone claimed a pond egg and deposited it, and the host saw
  the phone's pen fill (`docs/screenshots/report.json`). No page errors or console errors.
- `npx tsx scripts/e2e-run.ts`: **desktop (keyboard W/Shift/E) and emulated Pixel 7 landscape (touch thumbstick +
  Sprint + E buttons)** each joined the same room over Socket.IO and completed a full pond run with guardians
  active. Desktop deposited after 48.6 s. The phone took 90.0 s: it was caught twice, recovered the dropped egg and
  then deposited. Both clients showed the same pen state afterwards. (Times are slow because two browsers shared a
  software renderer at about 3.5 fps.)
- I inspected the screenshots and fixed what I found: a gable wall rotated onto the wrong side (it floated in the
  sky), a gap at the roof ridge, near-black wet rocks, star-shaped UV artifacts on feathers, an interior that was too
  dark (added warm fill lights plus subtle emissive bounce on timber and straw), and the compass overlapping the
  HUD on narrow screens.

**Median frame time measured here:** about 280 ms/frame at 800×450 low quality, and about 590 ms at 1600×900 high
quality. These come from **CPU software rendering (SwiftShader)** and don't predict GPU devices. The targets
(30 fps on Android with ten players, 60 fps desktop) remain **pending measurement on real hardware**. Open any
room with `?perf=1` in the URL to show the median frame time on screen.

Performance measures in the build: instanced grass/reeds/trees/fence posts, merged static timber geometry, a
single shadow-casting light that follows the player (1024² map on Low), LOD birds, pixel ratio capped (1.0 on Low
phones, 1.5 on High phones), and Low quality picked by default on touch devices.

## 5. Hardware check: **PENDING**

No physical Android phone or second PC was available to this build. To complete the check:
1. Host per README §2B (same Wi-Fi) or §2C (HTTPS). Open with `?perf=1`.
2. PC: Create Room → Copy Invite → send it on WhatsApp. Phone (landscape): open the link → Join Room.
3. Each device completes a pond run (take egg → deposit → hatch).
4. Record here: device model, browser, quality setting, players in the room, and the median frame time shown by
   `?perf=1`.

| Device | Browser | Quality | Players | Median frame time | Run completed |
|---|---|---|---|---|---|
| _pending_ | | | | | |
| _pending_ | | | | | |

## 6. Not verified here

- Poly Haven textures. The download was blocked by this environment's network policy, so the procedural fallback
  is what's shipped. `npm run fetch-textures` is written against the public Poly Haven API but couldn't be run here.
- Render deployment. Nothing was deployed and no live URL is claimed.
