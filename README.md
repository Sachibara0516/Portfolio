# Meco E. Buendia: portfolio

The portfolio of Meco E. Buendia, a BS Information Technology graduate working in IT network support and UI/UX design, with experience in financial advisory and English teaching.

- Production: https://sachibuendia.vercel.app/ (Vercel deploys `main`)
- Mirror: GitHub Pages, built by `.github/workflows/pages.yml`

## Run it

Requires Node.js 22.12 or later.

```bash
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 4321 |
| `npm run build` | Static build in `dist/` |
| `npm run preview` | Serves the build |
| `npm run check` | Type check for Astro and TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Builds, then runs the browser, accessibility and link tests |
| `npm run capture` | Retakes project screenshots, the social image and the touch icon from the current build |

The tests need Playwright's Chromium once: `npx playwright install chromium`.

## Where things are

```text
src/data/         All content: profile, skills, experience, credentials, projects, contact topics
src/components/   One component per home page section
src/pages/        Home, project case studies, 404, sitemap and robots
src/scripts/      Home page scenes: satin shader, pearl strand, project gallery and the loop that runs them
src/lib/          Flower generator (SVG stitches drawn at build time) and base-path helper
src/styles/       Design tokens for the light and dark themes, base styles
public/demos/     Five standalone interactive prototypes (plain HTML, CSS and JavaScript)
tests/            Playwright and axe tests
tools/            Screenshot capture
```

The site is static. It has no backend, database, analytics or environment variables.

## Change the content

- **Text, dates, skills, certificates:** edit the matching file in `src/data/`.
- **Email address:** `email` in `src/data/profile.ts`. Leave it blank to remove the address and the contact form; the section then points to GitHub only.
- **A project:** edit `src/data/projects.ts`. If its prototype changes, run `npm run build && npm run capture`.
- **Portrait:** replace `src/assets/portrait-cutout.webp` (background removed, 1200 × 1440) and update the photo credit in `src/components/Footer.astro`.

The contact form does not send anything itself. It checks the fields and opens a prepared message in the visitor's email app.

## Projects

Each project has a case study at `/projects/<name>/` and a prototype at `/demos/<name>/`. The prototypes use sample data only. Search engines index the case studies, not the prototypes.

| Project | Source |
| --- | --- |
| PyreWall | [Desktop application](https://github.com/Sachibara/Pyrewall) in Python, PyQt6, SQLite and WinDivert |
| StudySync | `public/demos/studysync` |
| CarePath | [Sachibara0516/CarePath](https://github.com/Sachibara0516/CarePath) |
| FinWell | [Sachibara0516/FinWell](https://github.com/Sachibara0516/FinWell) |
| Resolve | [Sachibara0516/Resolve](https://github.com/Sachibara0516/Resolve) |

## Privacy

Phone number, home address, reference contacts, the NC II certificate number and the learner ID stay out of this site. The NC II image is cropped for that reason. Keep it that way when adding files.

## Still to confirm

- The email address is meant for public display.
- Canon Business Machine Philippines start date: June 2021 is shown; the previous site said July 2021.
- Meco's role and any collaborators on PyreWall and StudySync, so the case studies can credit them.
- A LinkedIn address and a downloadable CV, if either should be linked.

## Motion and 3D

- `src/scripts/live.ts` maps scroll position to scenes. The pearl arrangements are in `src/scripts/shapes.ts`; the words beside them are in `src/data/acts.ts`.
- Three.js loads after the page has painted, and only on the home page.
- Visitors who ask for reduced motion get still pearls and a plain project list. Browsers without WebGL get the same page on a plain wine background.
- The header has a pause button. Slow devices draw fewer pixels, then only draw while someone is scrolling or pointing.
