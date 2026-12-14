import { ArticleSection, ArticleShell, Aside, Code, Figure, P } from "@/components/article/kit";
import { getPost, type PostMeta } from "@/lib/posts";
import { FeedVsCorner } from "./feed-vs-corner";
import { GreetPlayground } from "./greet-playground";
import { KindsPicker, type Kind, type KindExample } from "./kinds-picker";

function example(slug: string): KindExample {
  const p = getPost(slug);
  return p ? { title: p.title, href: p.href, kind: p.kind } : null;
}

export default function HelloWorld({ post }: { post: PostMeta }) {
  const kinds: Kind[] = [
    {
      id: "build-logs",
      label: "Build logs",
      blurb: "What I'm making and the decisions behind it.",
      detail:
        "Not just what got built, but why it went one way and not the other. The trade-offs are usually the interesting part.",
      example: example("how-this-site-is-built"),
    },
    {
      id: "hard-way",
      label: "Things I learned the hard way",
      blurb: "Bugs, postmortems, and the occasional “why did nobody tell me this sooner.”",
      detail:
        "Bugs and postmortems, written up so they cost the next person less time than they cost me.",
      example: null,
      empty: "Nothing in this one yet.",
    },
    {
      id: "half-formed",
      label: "Half-formed ideas",
      blurb: "Thinking out loud about things that aren't ready to be essays.",
      detail:
        "The stuff that isn't ready for a polished essay but is worth thinking out loud about. If one grows into a full argument, it becomes an essay, like the one on forward-deployed engineering.",
      example: example("fde"),
    },
  ];

  return (
    <ArticleShell post={post} lead={post.summary}>
      <ArticleSection id="why" number="01" title="Why I built this">
        <P>
          This is the first post on my new site. I built it because I wanted one place that&apos;s actually mine.
          Not a feed, not a platform that changes its rules every six months, just a corner of the web I control.
        </P>
        <P>The difference is easier to see side by side. Flip between the two:</P>
        <Figure caption="Same four questions, two very different answers.">
          <FeedVsCorner />
        </Figure>
      </ArticleSection>

      <ArticleSection id="what" number="02" title="What you'll find here">
        <P>I&apos;m planning to write about three kinds of things. Pick one to see what I mean by it:</P>
        <Figure caption="Use the arrow keys to move between kinds.">
          <KindsPicker kinds={kinds} />
        </Figure>
      </ArticleSection>

      <ArticleSection id="format" number="03" title="A quick note on the format">
        <P>
          Every article here is an interactive page rather than a block of static text. Most of it is still
          paragraphs, but when a paragraph won&apos;t cut it, there&apos;s a widget instead.
        </P>
        <P>
          Take the code sample this post used to have: a <Code>greet</Code> function that says hello. Reading it is
          fine. Running it is better.
        </P>
        <Figure caption="The same function as before, now with an input.">
          <GreetPlayground />
        </Figure>
        <Aside title="More soon.">That&apos;s the plan, anyway. Hello, world.</Aside>
      </ArticleSection>
    </ArticleShell>
  );
}
