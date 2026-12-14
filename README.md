# rowan.bithal.net

The source for my personal site: a portfolio, a blog, and a handful of
projects you can actually use in the browser rather than just read about.
It's a Next.js app, deployed at [rowan.bithal.net](https://rowan.bithal.net).

## What's on the site

| Route | What it is |
| --- | --- |
| `/` | Home: intro, featured projects, and what I'm working on now |
| `/projects` | Every project, with filters and short write-ups |
| `/projects/firewall` | My C firewall coursework server, ported to TypeScript and running in an in-page terminal, with a concurrency visualiser |
| `/projects/house-prices` | A Random Forest trained on HM Land Registry sales, exported to JSON and run in the browser |
| `/projects/notespace` | A working rebuild of the Music Room Booking System, backed by Postgres (or memory, locally) |
| `/projects/marketroom` | My dissertation app, an Expo / React Native build served at `/demos/marketroom/` in mock mode |
| `/toolbox` | A graph of the tools I use, linked to the projects that use them |
| `/fde` | An interactive essay on forward-deployed engineering |
| `/blog` | Writing: interactive articles built as React components |
| `/about` | About me, career timeline and skills |

A few things hide in the corners. Press ⌘K, Ctrl+K or `/` for the command
palette (which also has a small terminal). The grid game in the home hero
plays itself until you click in. There's also an accent colour picker and a
light/dark toggle.

## Stack

- **Next.js 16** (App Router), **React 19** and **TypeScript**
- **Tailwind CSS v4**, with all colours as CSS variables so the accent picker
  and dark mode re-colour everything
- **Writing** as interactive React articles (`src/components/articles/`), pre-rendered at build time
- **Postgres** (via `postgres`) for the NoteSpace demo only
- Link-preview images generated per route with `opengraph-image.tsx`

## Running it locally

You need Node 22 or newer (the test script uses `--experimental-strip-types`).

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests for the firewall engine, grid game and palette
npm run build && npm start   # production build
```

Nothing needs configuring to run locally. These environment variables are
optional:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres for NoteSpace. Without it bookings live in memory and the page shows a "Demo mode" badge. |
| `NOTESPACE_RESET_TOKEN` | Turns on `POST /api/notespace/reset` (404 otherwise). |
| `NEXT_PUBLIC_SITE_URL` | Overrides the canonical origin, e.g. to test link previews on a preview deploy. |

## Repo layout

```
src/
  app/              routes, including each project's page and the NoteSpace API
  components/       shared UI, plus folders for articles, the palette, grid game, FDE essay, previews
  data/             projects.ts and about.ts: the content behind most pages
  lib/              site metadata, theme/accent, posts, and the logic behind the demos
docs/               STYLE_GUIDE.md and research notes
public/             static files, the trained house-price model, the MarketRoom web build
c-reference/        the original C firewall server and client (not deployed)
ml/house-prices/    training script and data sample for the house-price model
demos/marketroom/   source of the MarketRoom web demo
```

## Editing content

- **Site name, tagline and description:** `src/lib/site.ts`
- **Projects:** `src/data/projects.ts`. Set `featured: true` to show one on
  the home page.
- **About page:** `src/data/about.ts` and `src/app/about/page.tsx`
- **Colours and fonts:** tokens at the top of `src/app/globals.css`. Read
  [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) before building a new page.

### Adding an article

Articles are interactive pages, not static Markdown:

1. Add an entry to `ARTICLES` in `src/lib/posts.ts` (`slug`, `title`, `date`,
   `summary`, `kind`, `minutes`). Set `href` only if the article has its own
   route, like the FDE essay at `/fde`.
2. Create `src/components/articles/<slug>/article.tsx`, a server component
   built from `ArticleShell`, `ArticleSection`, `P`, `Figure` and `Aside` in
   `src/components/article/kit.tsx`. Put widgets in `"use client"` files
   beside it.
3. Map the slug to the component in `src/components/articles/index.tsx`.

It then appears on `/blog`, the home page, the sitemap and the command
palette, and renders at `/blog/<slug>`.

## The demos, in more depth

Each demo that has its own build or data steps documents them next to its
code:

- **NoteSpace:** [src/lib/notespace/README.md](src/lib/notespace/README.md)
  covers the schema, booking rules, seeding and the reset endpoint.
- **MarketRoom:** [demos/marketroom/README.md](demos/marketroom/README.md)
  covers the mock API and how to rebuild the static export into
  `public/demos/marketroom/`.
- **House prices:** `ml/house-prices/train.py` retrains the model into
  `public/models/house-prices.json`. Check that the browser code still matches
  scikit-learn with
  `node --experimental-strip-types ml/house-prices/verify.mjs`.
- **Firewall:** `cd c-reference/firewall && make` builds the original C server
  and client. The browser version is `src/app/projects/firewall/lib/firewall.ts`.

## Design checks

The open-source [Impeccable](https://github.com/pbakaus/impeccable) skill
(Apache 2.0) lives in `.claude/skills/impeccable`, so Claude Code picks it up
in this repo. Try `/impeccable audit the home page`. Its detector also runs on
its own against a running build:

```bash
.claude/skills/impeccable/scripts/impeccable detect http://localhost:3000/
```

On first run it downloads a checksummed engine binary from the project's
GitHub releases. It sends anonymous usage data to impeccable.style unless you
run `impeccable telemetry off`.

## Deploying

Any Next.js host works. On Vercel, import the repo and set `DATABASE_URL`
(and optionally `NOTESPACE_RESET_TOKEN`) so the NoteSpace demo shares data
across instances. `next.config.mjs` already rewrites MarketRoom's deep links
to its `index.html`.

House price data: contains HM Land Registry data © Crown copyright and
database right 2024, licensed under the Open Government Licence v3.0.
