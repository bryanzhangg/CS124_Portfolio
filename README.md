# Personal Portfolio v.1

## Homepage and TLDR

The split-flap intro covers the homepage while its images, fonts and PCB load.
It replays on browser reloads at any URL, including section links, projects and
`/tldr`. Reduced-motion reloads show the finished tiles briefly. Navigation
within the site and direct links to sections or other pages skip the intro.

The PCB renderer loads Three.js on demand. Its texture worker and WebGL renderer
have independent canvas fallbacks. `/tldr` presents the same projects, roles
and contact links in a condensed layout.

The PCB and gallery use the short names and artwork in `src/data/featured.js`.
The current board has six project pads and four experience pads. Run
`node --test tests/pcb.test.mjs` to check the marker locations, pad endpoints
and trace clearance in both orientations. The gallery's `pace` in
`src/components/sections/gallery.js` sets the vertical scroll distance per
pixel of sideways travel at every screen size. In `Projects.css`, the grid
uses the space left below the title and above the controls to scale its tiles.
Tall screens stack the aircraft and avionics cards. Wide screens give the
avionics card a full column. Very short or exceptionally wide windows use a
single row with the same tile proportions.

Experience uses the order in `src/data/experience.js`. Each role gets an equal
share of the pinned scroll distance. The rows, page numbers and scroll length
all follow the number of displayed entries. Adjust `--role-distance` in
`src/components/sections/Experience.css` to change the pace. The full-height
desktop sheet shares Contact’s top-right cut. When the title switches to
horizontal, employer logos become tabs above the sheet. Four fit across the
row. Additional tabs scroll horizontally, and the selected logo stays in
view as the reader scrolls through the roles.

## Project pages

Every project uses `/projects/:slug`. Shared metadata and homepage ordering live in
`src/data/projects.js`. `src/pages/ProjectDetail.jsx` looks up that data, resets scroll
on navigation, and selects a custom page or `projects/DefaultProjectPage.jsx`.
The existing default layout uses `src/pages/ProjectDetail.css`.

To customize a project:

1. Create a folder under `src/pages/projects/` with a JSX component and scoped CSS.
2. Export a default component accepting `{ project }`. Return a single `<main>` and
   include a React Router `Link` to `/#projects`. App already supplies the navbar and footer.
3. Register its existing slug in `src/pages/projects/customProjectPages.js` with
   `lazy(() => import("./YourProject/YourProject"))`.

The FSAE dashboard is registered as a working starter. It currently renders the
default template, so its appearance is unchanged. Replace that return value with
its custom layout when ready; comments mark future 3D and interactive features.
Projects without a registry entry continue using the default template. Remove an
entry to revert a custom page without changing its URL or homepage card.

Custom pages load on demand. Import heavy interactive features from their own page,
and defer loading large model assets until needed.
Provide static fallbacks and keyboard-accessible alternatives for interactive media.

Scope CSS under a unique page class. Project sections grow naturally instead of
inheriting the homepage's fixed viewport height and clipped overflow. For deliberately
full-height scenes, use the space below the navbar. Orbitron text should always be
uppercase; use `var(--font-title)` with `text-transform: uppercase`.

Run `npm run dev` to preview, `npm run build` for a production build, and
`npm run lint` for lint checks.
