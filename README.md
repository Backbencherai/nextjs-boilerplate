# Sports Infra India

The website of Sports Infrastructure India (SII), Mumbai. Built with Next.js, React and Three.js.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # what Vercel runs
```

## Where things are

| What | File |
| --- | --- |
| Phone numbers, WhatsApp, email, addresses, services, questions and answers | `lib/site.ts` |
| Every court: size, run-off, lines, colours, surfaces | `lib/sports.ts` |
| Text of the longer construction guides | `lib/guides.json` |
| Each sport's passage of play: who touches the ball, where and when | `lib/plays.ts` |
| Home page, sport pages | `app/page.tsx`, `app/[slug]/page.tsx` |
| All styling | `app/globals.css` |

The live 3D view starts in `lib/court.ts`. It puts together the stadium (`venue.ts`), the goals, nets and cages (`kit.ts`), the players (`athlete.ts`, `moves.ts`, `direct.ts`) and the match itself (`show.ts`). The opening with the football is `components/Intro.tsx` and `lib/kickoff.ts`.

Devices without 3D, with data saving switched on, or too slow for smooth motion get the pictures in `public/img/courts` instead. Visitors who ask for less motion get a still view and no opening.

## Changing things

- **A phone number or address:** edit `lib/site.ts`. The header, chat, forms, footer, stadium boards and search data all read from it.
- **A court:** edit its entry in `lib/sports.ts`. The 3D court, the drawing and the planner follow. The table of all sizes is in `lib/site.ts`.

Chats and enquiries are not stored anywhere. They open WhatsApp, email or the phone with the message already written.

## Credits

Player bodies are based on the MakeHuman base mesh, released under CC0. The typeface is Archivo, under the SIL Open Font License.
