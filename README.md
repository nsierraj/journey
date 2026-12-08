# journey

Amado Sierra's portfolio: a scroll-driven drive along the route of his career, from León in 1994 to Atlanta today. Each stop is a highway sign, with a printable résumé generated from the same data.

Live at https://nsierraj.github.io/journey/

## Run it

```sh
npm install
npm run dev       # http://localhost:4321/journey/
npm run check     # type-check
npm run build     # static output in dist/
npm run preview   # serve dist/
```

## Edit the content

Everything renders from [`src/data/journey.ts`](src/data/journey.ts): profile, stops, counters, education, certifications and skills.

- **Add a stop:** add an entry to `stops` and pick an existing `scene` (`colonial`, `bajio`, `desert`, `skyline`, `harbor`, `coast`, `suburb`, `atlanta`, `workshop`, `open`). The drive, the route rail and the résumé all update.
- **Before → after numbers:** add `counters` to a stop and an LED message board appears right after it.
- **Backpack:** add `pack` to a stop to list the skills picked up there. They collect in the HUD as you drive past, and screen readers hear them on the sign. Use only words already in that stop's bullets.
- **Clock:** the HUD's "On the road" clock comes from each stop's `dates` (`Mon YYYY – Mon YYYY`), counted from the first stop. It holds after the last dated stop.
- **Sign colors mean something:** green (`guide`) for career stops, brown (`recreation`) for side projects, orange (`construction`) for what's next.

## How it works

- `src/scripts/drive.ts` maps vertical scroll to the camera position, pauses at each sign, flips the message boards and drives the route rail.
- `src/scripts/scene.ts` draws the sky, the scenery themes, the road and the car as pixel art: a low-resolution canvas scaled up by a whole number with `image-rendering: pixelated`, with silhouette edges hardened so curves come out as stair-steps.
- `src/components/Hud.astro` is the heads-up display on the road (experience clock and backpack), updated by `drive.ts`.
- Headings and labels use the Tiny5 pixel font. It blurs below about 20px, so keep numbers at that size or larger; body text stays in Overpass.
- With `prefers-reduced-motion` or without JavaScript, the signs stack on one page with no scroll animation.
- The site is served under the `/journey` base path, so internal links go through `url()` in `src/lib/url.ts`.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which type-checks, builds and publishes to GitHub Pages. In the repo settings, Pages → Source must be set to **GitHub Actions**.

The concept of a career told as a road trip was inspired by Tirush Kumar Dixit's "Next Stop" portfolio. The design, art and code here are original.
