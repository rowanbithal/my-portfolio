import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { ArticleSection, ArticleShell, Aside, Code, Figure, P } from "@/components/article/kit";
import { StackExplorer } from "./stack-explorer";
import { TokenPlayground } from "./token-playground";
import { BuildPipeline } from "./build-pipeline";

/*
  /blog/how-this-site-is-built: a tour of the stack. Server component; the
  three widgets (stack explorer, token playground, build pipeline) are the
  client files beside it.
*/

const link = "text-(--color-accent) hover:underline";

export default function HowThisSiteIsBuilt({ post }: { post: PostMeta }) {
  return (
    <ArticleShell
      post={post}
      lead="Since the site itself is meant to show off how I work, it seems only fair to explain how it's put together."
    >
      <ArticleSection id="stack" number="01" title="The stack">
        <P>
          It&apos;s a Next.js 16 site on the App Router, with React 19 and Tailwind v4. Pages that
          don&apos;t change between requests are pre-rendered at build time, which is nearly all of
          them. The only code that runs per request is the small API behind the NoteSpace demo.
        </P>
        <P>
          Here it is as a pile of layers, from what you see down to how it gets served. Open one to
          see what it does, where it lives and why it&apos;s there.
        </P>
        <Figure caption="Six layers, top to bottom. Each one opens to show the folders it lives in.">
          <StackExplorer />
        </Figure>
      </ArticleSection>

      <ArticleSection id="tokens" number="02" title="One file of tokens">
        <P>
          Styling is Tailwind, driven by a small set of CSS variables in <Code>globals.css</Code>:{" "}
          <Code>--color-bg</Code>, <Code>--color-surface</Code>, <Code>--color-ink</Code>,{" "}
          <Code>--color-accent</Code> and a few more. Components never use a hex value, only those
          tokens, so the whole site can be re-themed from one place.
        </P>
        <P>
          Dark mode and the accent picker in the nav are just two attributes on{" "}
          <Code>&lt;html&gt;</Code>, <Code>data-theme</Code> and <Code>data-accent</Code>, each of
          which swaps a handful of those variables. A tiny inline script sets them before the first
          paint, so a saved choice never flashes the default.
        </P>
        <Figure caption="The card reads only tokens. The switches here set them on the preview alone, so your own theme and accent stay as they are.">
          <TokenPlayground />
        </Figure>
        <Aside title="One rule, everywhere.">
          Dark applies when the page is forced dark, or when your system is dark and the page
          isn&apos;t forced light. The CSS, Tailwind&apos;s <Code>dark:</Code> variant and the
          JavaScript all use that same rule, so nothing disagrees about which theme is showing.
        </Aside>
      </ArticleSection>

      <ArticleSection id="articles" number="03" title="The part I'm proudest of">
        <P>
          When I first wrote this, the blog read <Code>.mdx</Code> files off disk at build time. No
          database, no CMS: adding a post was just adding a file. I liked that a lot.
        </P>
        <P>
          It still holds, with one change. Writing here is now React, not Markdown, because I wanted
          articles you can poke at rather than just read. There&apos;s still no database and no CMS.
          An article is one entry in a list, one folder of components and one line that ties them
          together. The build does the rest.
        </P>
        <Figure caption="Click a step, or use the arrow keys, to see the file it touches. Snippets are trimmed from the real files.">
          <BuildPipeline />
        </Figure>
        <P>
          The nice side effect is that everything else reads the same list. The{" "}
          <Link href="/blog" className={link}>
            Writing page
          </Link>
          , the sitemap, the link-preview images and the command palette all pick a new article up
          without being told. Press <Code>⌘K</Code> and type the title to check.
        </P>
      </ArticleSection>

      <ArticleSection id="next" number="04" title="What's next">
        <P>
          Last time I said I wanted a small &quot;now&quot; page. That one&apos;s done, though not as
          a page of its own: it&apos;s a block on the{" "}
          <Link href="/" className={link}>
            home page
          </Link>
          , and <Code>now</Code> prints the same lines in the palette&apos;s terminal (type{" "}
          <Code>&gt;</Code> to get there).
        </P>
        <P>
          An RSS feed is still on the list. If there&apos;s something you&apos;d like to see here, my
          email is in the footer.
        </P>
      </ArticleSection>
    </ArticleShell>
  );
}
