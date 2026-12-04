# Style guide

How to build a page that looks like it belongs on this site. The base is the
site's own system: monospaced type, a warm off-white page, white cards with
hairline borders, numbered section headings. On top of that sit a few
borrowed components: an eyebrow label, an accent-split headline, a soft chip,
a selected-card state, action cards, a panel band and a pixel-grid
decoration. They are all set in the site's own fonts and tokens.

## Principles

1. **Quiet base, one accent.** Neutrals do the structure. The accent (teal
   by default) marks what matters: the current item, the key phrase, the
   next action. If everything is accent, nothing is.
2. **Monospace is the voice.** Everything is set in iA Writer Mono. Hierarchy
   comes from size, weight and colour, never from a second typeface.
3. **Tokens only.** Every colour is a `--color-*` token, so the accent picker
   and dark mode recolour the whole page. Never hard-code a hex value in a
   component.

## Colour

Tokens live in `src/app/globals.css`. Light values are in `@theme`. Dark
values override the same variables on plain selectors outside `@theme`.
Don't nest `@theme` in a media query: Tailwind v4 merges every `@theme`
block, so dark values would leak into light mode.

### Light / dark (the theme rule)

The page follows the system (`prefers-color-scheme`) until the visitor
uses the nav's theme toggle, which sets `data-theme="light"` or `"dark"` on
`<html>` and saves it in `localStorage` under `theme` (no key = follow the
system). The rule everywhere is:

> **Dark** when `html[data-theme="dark"]`, **or** when the system is dark
> and `data-theme` isn't `"light"`. Otherwise light.

So every dark block in `globals.css` comes as a pair with identical
contents: `:root[data-theme="dark"] { … }` and
`@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { … } }`.
That goes for the base tokens, the `--swatch-*` dots and each dark
`[data-accent=…]` block (written `:root[data-theme="dark"][data-accent="pink"]`
and so on, so they outrank both the light accent blocks and the dark base).
`color-scheme` follows the same rule.

- Tailwind `dark:` utilities use the same rule through
  `@custom-variant dark` in `globals.css`; write `dark:` as usual.
- In JS, never read `matchMedia("(prefers-color-scheme: dark)")` directly.
  Use `useResolvedTheme()` from `src/components/theme-toggle.tsx` (or
  `readResolvedTheme()` / `subscribeTheme()` from `src/lib/theme.ts`).
- No flash: the inline script in `<head>` (`THEME_INIT_SCRIPT` +
  `ACCENT_INIT_SCRIPT`, `src/app/layout.tsx`) sets `data-theme` and
  `data-accent` before first paint.
- The MarketRoom demo (same origin) reads the same `theme` key: while its
  own in-app setting is "System" it follows the site's forced theme, live
  via the `storage` event. An explicit in-app choice wins. The phone frame
  around it uses `dark:` classes, so it follows too.

Use them as `bg-(--color-surface)`, `text-(--color-muted)` and so on. The
theme also generates short names (`bg-surface`, `border-line`,
`text-accent`), which existing code uses too.

| Token | Role | Light | Dark |
|---|---|---|---|
| `--color-bg` | Page background | `#faf5f6` | `#131313` |
| `--color-surface` | Cards, panels, popovers | `#ffffff` | `#1b1b1b` |
| `--color-panel` | Light band behind a row of cards | `#f3eef0` | `#171717` |
| `--color-ink` | Body and heading text (the "text" token) | `#252525` | `#faf5f6` |
| `--color-muted` | Secondary text, meta, descriptions | `#6b6b6b` | `#9a9a9a` |
| `--color-line` | Hairline borders and dividers | `#e5e0e1` | `#3a3636` |
| `--color-faint` | Decoration only (pixel-grid cells), never text | `#ebe4e6` | `#262323` |
| `--color-accent` | Accent: links, current item, key phrase | `#197664` | `#3db19a` |
| `--color-accent-soft` | Accent tint: chips, tags, active nav pill | `#e0f4ef` | `#0d2621` |
| `--color-on-accent` | Text on a solid accent fill | `#ffffff` | `#131313` |
| `--color-green` | Success states only (e.g. firewall demo "Connection accepted"); section numbers and timeline dates use `--color-accent` | `#117f3a` | `#91ff91` |
| `--color-blue` | Occasional secondary highlight | `#0275b0` | `#90d5ff` |

`--color-panel` and `--color-faint` are new with this guide. Everything else
was already there.

### Accent

Teal is the default accent and has no attribute. The navbar picker sets
`data-accent` on `<html>` to `pink`, `blue`, `amber` or `purple`, and each
`[data-accent=…]` block overrides only `--color-accent` and
`--color-accent-soft`. The choice is saved in `localStorage` under `accent`
and applied by an inline script in `<head>` before first paint, so there is
no flash. Teal itself is never stored.

To add an accent: add it to `ACCENTS` in `src/lib/accent.ts`, add a
`--swatch-<id>` and a `[data-accent="<id>"]` block for light and dark in
`globals.css`, and check the contrast pairs below.

### Contrast (WCAG 2.1)

| Pair | Light | Dark |
|---|---|---|
| ink on bg / surface | 14.2 / 15.3 | 17.2 / 16.0 |
| muted on bg / surface / panel | 4.94 / 5.33 / 4.64 | 6.60 / 6.12 / 6.37 |
| teal accent on bg / surface / panel | 5.10 / 5.50 / 4.79 | 7.04 / 6.52 / 6.79 |
| teal accent on accent-soft (chips, tags) | 4.81 | 6.04 |
| on-accent on accent (filled button) | 5.50 | 7.04 |

Every other accent meets 4.5:1 on bg and surface in both modes. Pink is the
tightest: 4.64 on the light bg, and 4.37 on the light panel. So **don't put
accent text directly on `--color-panel`**. Accent text goes on cards
(surface) inside the band, and the band's own text is ink or muted.

## Typography

One family, already loaded: **iA Writer Mono** (400 and 700, roman and
italic), from `@font-face` rules at the top of `globals.css`.
`--font-sans` and `--font-serif` both point at it, so `font-serif` on
headings is a no-op kept for history. `--font-mono` is JetBrains Mono (loaded
with `next/font` in `layout.tsx` as `--font-jetbrains-mono`), falling back to
iA Writer Mono. Since both are monospaced, `font-mono` is used for small meta
text and code without changing the feel.

| Role | Classes | Size / line-height | Weight | Tracking |
|---|---|---|---|---|
| Display (home hero h1) | `font-serif text-2xl sm:text-[2.5rem] sm:leading-[1.15] font-semibold tracking-tight` | 24px → 40px / 1.15 | 600 (renders 700) | -0.025em |
| Page title (h1) | `font-serif text-3xl font-semibold tracking-tight` | 30px / 36px | 600 | -0.025em |
| Section heading (h2) | `font-serif text-2xl font-semibold` | 24px / 32px | 600 | 0 |
| Card or panel title (h3) | `font-serif text-lg`–`text-2xl font-semibold` | 18–24px | 600 | 0 |
| Lead / hero body | `text-lg leading-relaxed text-(--color-muted)` | 18px / 1.625 | 400 | 0 |
| Body | `text-sm leading-relaxed` or `text-base` | 14–16px / 1.625 | 400 | 0 |
| Small / meta | `font-mono text-xs text-(--color-muted)` | 12px / 16px | 400 | 0 |
| Eyebrow, sub-label, chip | `font-mono text-xs uppercase tracking-[0.14em]` | 11–12px | 400 | 0.14em |

Keep line length to `max-w-prose` for running text.

## Layout and container

The header, `main` and footer sit in one shared column, the
`site-container` utility in `globals.css`, so their edges always line up.
The sticky header's band (background, hairline, progress line) is
full-bleed; only its inner wrapper is `site-container`. In `layout.tsx`
the nav sits outside the column and `main` + footer share one
`site-container` div. Don't reintroduce `max-w-4xl px-6`.

| Token | Value | Notes |
|---|---|---|
| `--container-max` | `72rem` (1152px) | Outer width, padding included. Content column is 1088px on desktop. |
| `--container-pad` | 16px, 24px from `sm`, 32px from `lg` | Side padding. |

At 1440 wide that leaves 176px either side; at 1024 it's 32px.

- Running text never takes the full column. Paragraphs, lists and blog
  posts (`prose ... max-w-prose`) stay at `max-w-prose` (65ch). Short
  one-line intros can go without.
- The extra width goes to cards, grids and panels: the home panel band and
  Selected work, the NoteSpace calendar, the firewall terminal, the toolbox
  grid (6 columns from `lg`), and the house-price estimator (form 2fr,
  result 3fr from `lg`).
- Two-column splits from `lg`: Selected work list/detail is 1fr/1fr (2fr/3fr
  at `md`); a /projects entry puts its description (≤ 65ch) on the left and
  its stack and links on the right.
- A strip that should bleed to the screen edge on small screens cancels the
  padding with `-mx-(--container-pad) px-(--container-pad)` (MarketRoom
  screenshots).

## Spacing and radius

Tailwind's 4px scale. The rhythm used across the site:

- Page: `site-container` (see Layout and container), `main` has `py-12`.
- Between home sections: `gap-16` (64px).
- Section heading to content: `mt-6` (24px).
- Cards: `p-6` (24px), card grids `gap-4` (16px), compact selector cards `px-5 py-4`.
- Inside a card: eyebrow/meta to title `mt-1`, title to body `mt-2`, body to action `mt-4`.

Corners are squared-off but never sharp. The scale lives in `@theme` in
`src/app/globals.css` and overrides Tailwind's defaults, so the plain
utilities pick it up. Don't use `rounded-xl`, `rounded-2xl`, bare `rounded`
or `rounded-full` on boxes.

| Token | Utility | Use |
|---|---|---|
| `--radius-sm` 2px | `rounded-sm` | Small marks: stat bars, legend swatches, focus ring on unrounded elements |
| `--radius-md` 4px | `rounded-md` | Buttons, inputs, tags, chips, nav active pill, popovers, dialogs, NoteSpace selection and booked cells |
| `--radius-lg` 6px | `rounded-lg` | Cards, panels, the grey band, list boxes |
| — | `rounded-full` | True circles only: About avatar, accent picker button and swatches, theme toggle, timeline dots, phone notch |
| — | `rounded-[1px]` | Pixel-grid cells, list bullets |

The MarketRoom phone frame (`phone-demo.tsx`, `demos/marketroom`) keeps its
device-shaped corners; it is not on this scale.

Borders are always 1px `border-line`. Selected or hover states swap the
colour to `border-(--color-accent)`; they don't change the width, so nothing
shifts.

## Components

Shared pieces live in `src/components/ui.tsx` (`Icon`, `Eyebrow`,
`CardAction`) and `src/components/pixel-grid.tsx`.

### Eyebrow

A small accent square, then an uppercase tracked label. Use it above a hero
headline or a panel title. Keep it to one to four words.

```tsx
<Eyebrow>Hi, I am a</Eyebrow>
// renders:
<p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
  <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
  Hi, I am a
</p>
```

### Accent-split headline

The headline's key phrase is in the accent. Split at a natural phrase
boundary and keep the accent part on one line with `whitespace-nowrap`, so
when the line wraps it wraps at the split.

```tsx
<h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.15]">
  Software Engineer{" "}
  <span className="whitespace-nowrap text-(--color-accent)">at Accenture</span>
</h1>
```

### Numbered section heading

The site's own section heading: a green mono number, the title, and a
"View all →" link at the right, over a hairline.

```tsx
<div className="flex items-baseline justify-between border-b border-line pb-2">
  <h2 className="flex items-baseline gap-3 font-serif text-2xl font-semibold">
    <span className="font-mono text-sm text-(--color-accent)">01</span>
    Selected work
  </h2>
  <Link href="/projects" className="font-mono text-xs text-(--color-muted) hover:text-(--color-accent)">
    View all →
  </Link>
</div>
```

### Panel band

A light band that groups a row of cards, opened by a lead sentence whose
first phrase is bold ink and the rest muted. Use one band per page at most.
No accent text directly on the band (see Contrast).

```tsx
<section className="rounded-lg border border-line bg-(--color-panel) p-3 sm:p-5">
  <p className="mb-4 px-1 text-sm leading-relaxed text-(--color-muted) sm:mb-5">
    <strong className="font-semibold text-(--color-ink)">Have a look around.</strong>{" "}
    Who I am, the tools I use, what I&apos;ve built and what I&apos;m writing.
  </p>
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">…cards…</div>
</section>
```

### Action card

A whole-card link. Anatomy, top to bottom: an outline accent icon, a muted
mono kicker, a title, a muted description, and an accent action line with ↗.

States: rest `border-line`; hover `border-(--color-accent)`, a soft accent
glow from the bottom-right corner, and the arrow nudges up-right; focus uses
the global focus ring.

```tsx
<Link
  href="/about"
  className="group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
>
  <div>
    <Icon name="user" className="mb-3 h-6 w-6 text-(--color-accent)" />
    <p className="font-mono text-xs text-(--color-muted)">Get to know me</p>
    <h2 className="mt-1 font-serif text-xl font-semibold">About me</h2>
    <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">…</p>
  </div>
  <span className="mt-4"><CardAction>Read more</CardAction></span>
</Link>
```

The card is already the link, so `CardAction` is a `<span>`, not a nested
link. The hover glow is a radial gradient made with
`color-mix(in srgb, var(--color-accent) 16%, transparent)`.

**Icons:** `Icon` in `ui.tsx` draws inline SVG outline icons on a 24px grid
with `stroke-width 1.75`, round caps and joins, and `currentColor`. It
currently has `user`, `wrench`, `rocket`, `newspaper`, `arrow-up-right` and
`arrow-right`. Add new ones in the same style. There is no icon-library
dependency.

### Selector card + detail panel

Used for "Selected work" (`src/components/featured-projects.tsx`). On md and
up it is a vertical ARIA tablist of compact cards next to one detail panel.
On phones the same cards become an accordion.

**Selector card.** Anatomy: kind (mono xs), title (serif lg semibold), a
two-line summary.
- Rest: `border-line`, transparent background; on hover, `border-muted`,
  surface background and an accent title.
- Selected: `border-(--color-accent)`, surface background, a soft shadow, a
  4px accent bar on the left, and the **kind text in the accent**.

**Detail panel.** Anatomy: chip, title, body, a "BUILT WITH" sub-label with
tech tags, then the CTAs pinned to the bottom.

```tsx
<p className="inline-block rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
  {project.kind}
</p>
<h3 className="mt-3 font-serif text-2xl font-semibold text-balance">{project.title}</h3>
<p className="text-sm leading-relaxed text-(--color-muted)">{project.description}</p>
<p id={labelId} className="mb-2.5 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">Built with</p>
<ul aria-labelledby={labelId} className="flex flex-wrap gap-2">…tags…</ul>
```

Behaviour to keep: arrow keys, Home and End move between tabs; only the
selected tab is in the tab order; inactive panels are `inert`; every panel
shares one grid cell so the box never resizes; and the cross-fade switches
off under `prefers-reduced-motion`.

### Chip vs tag

- **Chip:** one per panel; it labels the category. `rounded-md` (4px), uppercase,
  tracked, soft-accent fill (see above).
- **Tag:** many per panel; they list items such as tech.
  `rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent)`.

### CTA buttons and links

- **Primary:** `rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) hover:opacity-90`, with the label then `→` (internal) or `↗` (external).
- **Secondary:** `rounded-md border border-line px-4 py-2 font-mono text-sm hover:border-(--color-accent) hover:text-(--color-accent)`.
- **Text link:** `font-mono text-xs text-(--color-accent)` with an arrow. Use `CardAction` inside a card that is itself a link.
- External links get `target="_blank" rel="noopener noreferrer"` and an
  `sr-only` "(opens in a new tab)".

### Nav

`src/components/nav.tsx`: the site name at the left; mono text links, the
⌘K palette chip, the theme toggle and the accent picker at the right.
- Six sections: Projects, Lab, Toolbox, Writing, FDE, About. Each has a tier,
  the width from which it sits in the row; below that it moves into a
  **More** menu (a mono "More ▾" button styled like a link, opening a
  `rounded-md` popover on `--color-surface`):
  - under 640px: Work · Blog · About · More (Toolbox, Lab, FDE). "Work" and
    "Blog" are the short labels for Projects and Writing; the row fits a
    320px phone.
  - 640–767px: Projects · Writing · About · More (Lab, Toolbox, FDE).
  - 768–1023px: Projects · Lab · Toolbox · Writing · About · More (FDE).
  - from 1024px: all six as text, no More.
  When the current page is inside More, the More button wears the active
  pill. Add a section by giving it a tier, not by squeezing the row.
- Sticky: the header is a full-width band, `sticky top-0 z-40` with an opaque
  `bg-(--color-bg)`; its inner wrapper is `site-container`, so the nav's edges
  line up with `main` and the footer at every width. Once the
  page scrolls, an inset 1px `--color-line` shadow runs the hairline edge to
  edge. z-40 is above page content (NoteSpace's sticky bar is z-30) and
  below modal `<dialog>`s, which use the top layer. A page element with its
  own z-index above 40 must sit in an `isolate` stacking context
  (the timeline does).
- `--header-h` on `<html>` is the header's height (77px from `sm`, 70px on
  phones, kept exact by a ResizeObserver in the nav). Use it for anything
  sticky further down (`top-(--header-h)`, or
  `top-[calc(var(--header-h)+1rem)]`). `html` has
  `scroll-padding-top: var(--header-h)`, so anchors and `scrollIntoView`
  land below the header.
- Phones: the name wraps onto two `leading-tight` lines and the padding is
  `py-3` (`sm:py-6` from 640px), so the header stays at 70px.
- Rest: `text-(--color-muted)`, hover `text-(--color-accent)`.
- Current section: `aria-current="page"` and a soft accent pill
  (`bg-(--color-accent-soft) text-(--color-accent) rounded-md`). Its
  padding is cancelled by an equal negative margin
  (`-mx-1.5 px-1.5 sm:-mx-2 sm:px-2`), so the links never shift. A section
  counts as current for its sub-pages too (`/projects/notespace` → Projects).
- Reading progress: `ScrollProgress` is rendered once in the nav. It is a 2px
  accent line along the sticky header's bottom edge, scaled with
  `transform: scaleX()` in a `requestAnimationFrame`. Don't add another one
  on a page.
- Theme toggle (`src/components/theme-toggle.tsx`): a two-state light / dark
  switch, the same circle as the accent picker button (`h-6 w-6`,
  `sm:h-7 sm:w-7`, `rounded-full border border-(--color-line)`). The icon is
  the theme a click switches to (moon in light mode, sun in dark), a 1.75
  stroke outline in `currentColor`, and the `aria-label` says it: "Switch to
  dark mode". While a theme is forced, the accent picker's popover shows
  "Use system setting", the way back to following the system.

### Pixel grid

Two forms, one look: small squares (`rounded-[1px]`) in `--color-faint`, with
the accent for whatever matters.

**The living grid** (`src/components/grid/living-grid.tsx`, engine in
`src/components/grid/engine.ts`, pure simulation in `src/lib/grid/sim.ts`)
is the home hero's signature element and is interactive. It's a `<canvas>`
that opens by spelling "RB"; the letters turn into food, and a few accent
pixel-bots forage it. Three modes (agents, Conway's Life seeded from what's
on the grid, and draw), each with one action button (feed / seed / clear)
and a play/pause button.
- Colours are read from the `--color-*` tokens (`src/components/grid/palette.ts`)
  and re-read when `data-theme`, `data-accent` or the system scheme change,
  so the theme toggle and accent picker recolour it live. Never hard-code a
  canvas colour.
- Motion: about 12 ticks/s on `requestAnimationFrame`, paused off-screen and
  in a hidden tab. Under `prefers-reduced-motion` it starts still, with play
  one click away.
- The canvas is `aria-hidden`; every control is a real `<button>`. Until the
  canvas paints, a CSS-pattern placeholder of the same size shows, so there's
  no blank flash or layout shift.
- **Survive** (`survive-game.tsx`, logic in `src/lib/grid/game.ts`): the
  easter-egg game in a modal `<dialog>`. It opens from the Konami code, from
  typing "play" outside a text field, from the footer hint, and from the
  palette ("Play the grid game", or `play` in the terminal), which sends the
  `GRID_GAME_EVENT` window event.

**The static grid** (`src/components/pixel-grid.tsx`) is the decorative
version used on inner pages (/about, /lab): mostly `--color-faint`, a few
`--color-muted` at 45%, and one accent cluster. Seeded PRNG, so it's identical
on the server and client and needs no JavaScript.

```tsx
<PixelGrid cols={9} rows={9} className="hidden md:grid" />
```

Rules: one grid per page (living or static), never behind text. Decorative
grids are `aria-hidden`; any animation is `motion-safe:` or checks
`prefers-reduced-motion`.

### Project previews

`src/components/previews/`: a live, code-drawn miniature of each project in
the same pixel / mono style (a Survive.io match, the MarketRoom feed, a
NoteSpace booking grid, firewall packets, a house-price fit). Used in the
home page's Selected work panel and on /projects; `ProjectPreview` picks one
from `previewKind()` in `src/lib/project-meta.ts`.
- A preview animates only while it is active (the selected tab or open
  accordion item), on screen, in a visible tab, and motion is allowed
  (`playback.tsx`). Under reduced motion it draws one representative frame.
- Tokens only (`--color-faint`, `--color-muted`, `--color-accent`,
  `--color-ink`), so every theme and accent applies. Decorative:
  `aria-hidden`, with the card's text carrying the meaning.

### Command palette and terminal

`src/components/palette/`, mounted once in the root layout. ⌘K / Ctrl K or
"/" opens it, as do the nav's ⌘K chip (from 640px) and the floating ">_"
button on phones.
- A native modal `<dialog>` (top layer, page inert), `rounded-lg` panel on
  `--color-surface`, mono input, results grouped Pages / Projects / Writing /
  Actions / Theme / Accent with the matched letters in the accent.
- Its data is built on the server (`src/lib/palette/build-data.ts`) from the
  same modules the pages use: `src/data/projects.ts`, `src/data/about.ts`,
  `src/app/toolbox/tools.ts` and the posts. Don't paste copies of page text into it.
- Terminal mode (`src/lib/palette/terminal.ts`, pure and unit-tested) is a
  tiny shell over those pages: `ls`, `cd lab`, `open fde`, `cat about.txt`,
  `skills`, `now`, `play`, `theme`, `accent`… Output links are real links.
- Theme and accent changes go through `applyTheme` and the accent picker's
  exported `applyAccent`, so the nav controls stay in sync.

### Agent trace (Agent Lab)

`src/app/lab/trace-view.tsx`, and a compact version in
`src/components/lab-teaser.tsx` (on the home page). One row per event, in
mono: a muted uppercase tag (`goal`, `think`, `call`, `obs`, `ask`, `answer`)
then the text. Tool calls are in the accent; thoughts are muted.
- Rows enter with the `lab-in` keyframe (4px rise, fade) behind
  `motion-safe:` only.
- A write never runs without the approval card: it shows the exact request
  body, with Approve (accent CTA) and Reject (secondary) buttons.
- Raw request/response bodies sit in a `<details>` with a `--color-line`
  border, so the trace stays scannable.

### Essay components (/fde)

`src/components/fde/`: the long-form page's interactive pieces, all copy in
`copy.ts`.
- **Scrolly** (`scrolly.tsx` + `scene-grid.tsx`): chapters scroll past a
  sticky pixel-grid diagram that morphs per chapter; the cells cross-fade
  (motion-safe), the caption is a polite live region, and step buttons jump
  to a chapter.
- **Spectrum slider** (`spectrum-slider.tsx`): a native range input with four
  dial bars and the forward-deployed zone drawn on the track.
- **Week tabs** (`week-tabs.tsx`): ARIA tabs with the same behaviour as the
  home page's Selected work.
- Citations are superscript accent links to the numbered Sources list.

## Accessibility

- **Focus:** a global `:focus-visible` gives a 2px accent outline with a 2px
  offset. It sits in `@layer base`, so rounded utilities keep their own
  radius for the ring (the ring follows the 2/4/6px corners); elements
  without one get `--radius-sm`. Never remove the outline without replacing it.
- **Contrast:** text tokens meet 4.5:1 on bg and surface (see the table). The
  `faint` token and the 35%/45% pixel-grid fills are decoration only.
- **Current page:** use `aria-current="page"`, not just colour.
- **Colour alone never carries meaning.** The selected card also has its
  left bar and `aria-selected`, and the current nav link has its pill and
  `aria-current`.
- **Motion:** every transition carries `motion-reduce:transition-none`, and
  smooth scrolling switches off under reduced motion.
- **Decoration** (icons inside labelled links, the grid, the progress line,
  the eyebrow square) is `aria-hidden`.
- **Touch targets:** buttons and pills are at least about 32px tall. Check
  for no horizontal overflow at 390px.
