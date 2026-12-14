# Personal site & portfolio

A Next.js portfolio + blog. Built with the App Router, interactive React articles, and a
small CSS-variable design system you can re-skin in one place.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Writing** as interactive React articles (`src/components/articles/`), pre-rendered at build time

## Run it locally

You need Node 18.18+ (Node 20+ recommended).

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To build for production:

```bash
npm run build
npm start
```

## Make it yours

Start with these, in order:

1. **`src/app/layout.tsx`** — set `SITE_NAME` and `SITE_TAGLINE` at the top.
2. **`src/app/page.tsx`** — edit the hero copy (name, role, company).
3. **`src/components/footer.tsx`** — replace the GitHub / LinkedIn / email links.
4. **`src/data/projects.ts`** — swap in your real projects. Mark your best 3–5
   as `featured: true` to show them on the home page.
5. **`src/app/about/page.tsx`** — write your about page.
6. **`src/lib/posts.ts`** — the list of articles shown under Writing.

### Re-theming

All colors and fonts live as variables at the top of
`src/app/globals.css`. Change `--color-accent` (and the dark-mode block right
below it) to recolor the whole site. Fonts are set in `layout.tsx` via
`next/font` — swap Inter / Fraunces / JetBrains Mono for whatever you like.

## Adding an article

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

## Design checks (Impeccable)

The open-source [Impeccable](https://github.com/pbakaus/impeccable) skill
(Apache 2.0, v4.13.8) lives in `.claude/skills/impeccable`, so Claude Code
picks it up in this repo. Try `/impeccable audit the home page` or
`/impeccable critique the about page`. Its deterministic detector also runs
without an agent:

```bash
npm run build && npm start   # in one terminal
.claude/skills/impeccable/scripts/impeccable detect http://localhost:3000/
```

The launcher downloads a checksummed engine binary from the project's GitHub
releases on first run, and the skill sends anonymous usage data to
impeccable.style unless you run `impeccable telemetry off`.

## Deploying

The easiest path is **Vercel**: push this repo to GitHub, import it at
vercel.com, and it deploys on every push. **Netlify** and **Cloudflare Pages**
work the same way. Add a custom domain in the host's dashboard once you're
happy with it.

## Ideas for next steps

- An RSS feed for the blog
- A dark/light toggle (currently follows the OS setting)
- Syntax highlighting for code blocks (e.g. `rehype-pretty-code`)
- Per-project case-study pages with screenshots
