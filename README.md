# Sports Infra India

Next.js site with a real-time 3D court for every sport.

    npm install
    npm run dev

- `lib/site.ts`: name, phone, WhatsApp, email, addresses, client types, surfaces and FAQs. A channel left empty is not shown.
- `lib/sports.ts`: court dimensions, markings and surface layers. The 3D scene, plan drawings and plot planner all read from it.
- `lib/guides.json`: the construction guides, at their original addresses.
- `lib/players.ts`: the animated players. `lib/kit.ts`: nets, goals, hoops and glass.
- `components/Intro.tsx`: the football that opens the site. It plays once per visit.
