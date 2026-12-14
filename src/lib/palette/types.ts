// Shared shapes for the command palette and its terminal mode. The data is
// built on the server (build-data.ts) from src/data/projects.ts, the blog
// posts and the site copy, and passed to the client palette as props.

export type PaletteProject = {
  /** URL-ish id: the project page's path segment, else the slugged title. */
  slug: string;
  title: string;
  kind: string;
  summary: string;
  description: string;
  tech: string[];
  /** Where `cd projects/<slug>` goes: its own page, else /projects. */
  href: string;
  /** Live link: an internal demo page or an external site. */
  live?: string;
  repo?: string;
  isGame: boolean;
};

export type PalettePost = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  kind: string;
  /** The article's page: /blog/<slug>, or its own route (e.g. /fde). */
  href: string;
};

export type PaletteSkills = { category: string; items: string[] }[];

export type PaletteLinks = {
  email: string;
  github: string;
  linkedin: string;
  source: string;
  play: string;
  marketroomDemo: string;
  fde: string;
};

export type PaletteData = {
  projects: PaletteProject[];
  posts: PalettePost[];
  skills: PaletteSkills;
  /** Short bio for `whoami`. */
  whoami: string[];
  /** The About page's intro, for `cat about.txt`. */
  about: string[];
  /** One-liners for `now`. */
  now: string[];
  links: PaletteLinks;
};
