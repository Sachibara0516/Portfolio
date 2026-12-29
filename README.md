# Meco E. Buendia: portfolio

The portfolio of Meco E. Buendia, a BS Information Technology graduate working in UI/UX design and IT network support, with experience in financial advisory and English teaching.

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
| `npm run capture` | Retakes project screenshots, the CarePath layers in the 3D scene, the social image and the touch icon from the current build |

The tests need Playwright's Chromium once: `npx playwright install chromium`.

## Where things are

```text
src/data/         All content: profile, skills, experience, credentials, projects, contact topics
src/components/   One component per home page section, plus the case study dialog and the guide
src/pages/        Home, project case studies, 404, sitemap and robots
src/scripts/      site.js (theme, menu, filters, dialogs, guide, clock), motion.js (background, scroll, carousels), studio-scene.js (3D scene)
src/lib/          Base-path helper
src/styles/       Design tokens for the light and dark themes, base styles
public/demos/     Browser versions of PyreWall and StudySync (plain HTML, CSS and JavaScript)
tests/            Playwright and axe tests
tools/            Screenshot capture
```

The site is static. It has no backend, database, analytics or environment variables.

## Change the content

- **Text, dates, skills, certificates:** edit the matching file in `src/data/`.
- **Email address:** `email` in `src/data/profile.ts`. It is blank, so the contact section points to GitHub only. Fill it in to show the email and copy buttons.
- **A project:** edit `src/data/projects.ts`. If its interface changes, run `npm run build && npm run capture`. Capturing needs a connection, because CarePath, FinWell and Resolve are captured from their own sites.
- **Portrait:** replace `src/assets/portrait.jpg` and update the photo credit in `src/components/Footer.astro`.
- **Guide answers:** `src/data/answers.ts`. The guide matches keywords in the browser. It is not an AI and sends nothing.
- **Colours:** the tokens at the top of `src/styles/global.css`, one set per theme. The 3D scene has its own copies in `src/scripts/studio-scene.js`, and the background in `src/scripts/motion.js`.

## Projects

Each project has a case study at `/projects/<name>/`. Every thumbnail shows the project's own interface with sample data.

| Project | Source | Opens | Screenshots |
| --- | --- | --- | --- |
| PyreWall | [Desktop application](https://github.com/Sachibara/Pyrewall) in Python, PyQt6, SQLite and WinDivert | `/demos/pyrewall/`, a separate browser version | Taken by hand from the desktop app |
| StudySync | [Sachibara0516/StudySyncRemod](https://github.com/Sachibara0516/StudySyncRemod) | `/demos/studysync/`, the same interface with simulated sign-in | `npm run capture` |
| CarePath | [Sachibara0516/CarePath](https://github.com/Sachibara0516/CarePath) | [Its own site](https://sachibara0516.github.io/CarePath/) | `npm run capture` |
| FinWell | [Sachibara0516/FinWell](https://github.com/Sachibara0516/FinWell) | [Its own site](https://sachibara0516.github.io/FinWell/) | `npm run capture` |
| Resolve | [Sachibara0516/Resolve](https://github.com/Sachibara0516/Resolve) | [Its own site](https://sachibara0516.github.io/Resolve/) | `npm run capture` |

To retake the PyreWall images, run the app against an empty `PYREWALL_DB_DIR` filled with sample data, in a 1280 × 820 window at 200% scale. Never use a real database: it holds accounts and activity.

## Privacy

Phone number, home address, reference contacts, the NC II certificate number and the learner ID stay out of this site. The NC II image is cropped for that reason. Keep it that way when adding files.

## Still to confirm

- A public way to contact Meco. The email address was removed on request, so the contact section links to GitHub only.
- The TESOL certificate's issuer, date and image. The CV lists only its name.
- Any collaborators on PyreWall and StudySync, so the case studies can credit them.
- A LinkedIn address and a downloadable CV, if either should be linked.

## The design

The interface is adapted from another portfolio at its owner's request, recoloured and rewritten with this site's content. three.js draws a studio of the real project screens and Lenis smooths the scroll; both load only when they are used. With reduced motion turned on, the animation stops and everything stays readable. Without WebGL a drawn laptop takes the scene's place. Without JavaScript the page is still complete.

Fonts: Chakra Petch, Red Hat Text and Red Hat Mono (SIL Open Font License). Tool logos: Simple Icons (CC0) and Devicon (MIT); logos belong to their owners.
