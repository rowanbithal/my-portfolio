import type { Metadata } from "next";
import Image from "next/image";
import { PhoneDemo } from "@/components/phone-demo";

export const metadata: Metadata = {
  title: "MarketRoom",
  description:
    "A social-first financial intelligence app: personalised market news, portfolio tracking and asset-linked discussion, with AI daily debriefs.",
};

// next.config.mjs rewrites /demos/marketroom/* to the SPA's index.html.
const DEMO_URL = "/demos/marketroom";

const screenshots = [
  { src: "landing.png", alt: "MarketRoom landing screen with login and sign-up buttons" },
  { src: "home.png", alt: "Home feed with the Daily Debrief card and community posts" },
  { src: "asset.png", alt: "Asset page with a price chart, related news and discussion" },
  { src: "article.png", alt: "Article page with an AI summary, sentiment score and comments" },
  { src: "portfolio.png", alt: "Portfolio overview with value chart, saved articles and watchlist" },
  { src: "assets.png", alt: "Holdings list with allocation breakdown" },
];

const features = [
  "Personalised news feed ranked against your holdings and watchlist",
  "AI-generated daily debrief and per-article summaries with sentiment",
  "Portfolio tracking by real transactions or by percentage allocation",
  "Asset pages combining price history, news and discussion",
  "Posts, comments, likes and follows, tagged to assets",
  "Saving articles into custom folders",
];

const architecture: { name: string; detail: string }[] = [
  {
    name: "Frontend",
    detail:
      "React Native (Expo 54, expo-router, NativeWind). Axios for API calls, AsyncStorage response caching with per-endpoint TTLs, Victory charts.",
  },
  {
    name: "Backend",
    detail:
      "Spring Boot REST API with controller / service / repository layers and JWT authentication.",
  },
  {
    name: "Database",
    detail: "PostgreSQL through JPA (Hibernate).",
  },
  {
    name: "External services",
    detail:
      "MarketAux for news, Polygon.io for prices, OpenAI for ranking news against a portfolio and writing summaries, AWS S3 for profile images.",
  },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="font-serif text-xl font-medium">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function MarketRoomPage() {
  return (
    // On md and up the phone sits in its own column beside the write-up, at
    // the top of the page (scaled to fit the window, so it's all above the
    // fold) and sticky while you read, just below the sticky site header. Narrower screens stack it after the
    // intro; phones get a button instead.
    <article className="grid grid-cols-[minmax(0,1fr)] gap-x-10 md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[auto_1fr]">
      <header className="md:col-start-1 md:row-start-1">
        <p className="font-mono text-sm text-(--color-muted)">
          <a href="/projects" className="hover:underline">
            ← Projects
          </a>
        </p>

        <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">
          MarketRoom
        </h1>
        <p className="mt-3 max-w-prose text-(--color-muted)">
          A social-first financial intelligence platform, built for my
          dissertation. It brings personalised market news, portfolio tracking
          and structured discussion into one app, so retail investors don&apos;t
          have to bounce between a broker, a news site and a forum.
        </p>

        <div className="mt-8 rounded-lg border border-(--color-line) bg-(--color-surface) p-6">
          <p className="font-medium">Try it in your browser</p>
          <p className="mt-1 max-w-prose text-sm text-(--color-muted)">
            The demo is the real app compiled for the web. It runs on seeded
            sample data in your browser, with no backend and no live market
            or AI APIs. Log in with any email and password. Anything you post
            or add is kept until you close the tab.
          </p>
          <p className="mt-3 hidden max-w-prose text-sm text-(--color-muted) min-[501px]:block">
            It was built as a phone app, so here it runs in a phone-sized
            window. It follows this site&apos;s light or dark mode, unless you
            pick one in the app&apos;s own settings.
          </p>
          {/* On a phone the demo opens full-screen instead of in the frame. */}
          <a
            href={DEMO_URL}
            className="mt-5 inline-flex items-center justify-center rounded-md bg-(--color-accent) px-6 py-3 font-mono text-sm font-bold text-(--color-on-accent) hover:opacity-90 min-[501px]:hidden"
          >
            Open the live demo ↗
          </a>
        </div>
      </header>

      <aside
        aria-label="Live demo"
        className="mt-8 self-start max-[500px]:hidden md:sticky md:top-[calc(var(--header-h)+1rem)] md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0"
      >
        <PhoneDemo src={DEMO_URL} />
      </aside>

      <div className="md:col-start-1 md:row-start-2">
        <Section title="Why">
          <p className="max-w-prose">
            Investment information is fragmented: portfolio numbers live in one
            app, news in another, and discussion somewhere else. MarketRoom links
            them, so news is ranked by what you actually hold, discussions are
            attached to specific assets, and price charts sit next to the stories
            that moved them.
          </p>
        </Section>

        <Section title="Features">
          <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-(--color-accent)">
            {features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Section>

        <Section title="Screenshots">
          <div className="-mx-(--container-pad) flex snap-x gap-4 overflow-x-auto px-(--container-pad) pb-4 md:mx-0 md:px-0">
            {screenshots.map((s) => (
              <Image
                key={s.src}
                src={`/images/marketroom/${s.src}`}
                alt={s.alt}
                width={1290}
                height={2796}
                sizes="220px"
                className="h-auto w-[220px] shrink-0 snap-start rounded-lg border border-(--color-line)"
              />
            ))}
          </div>
        </Section>

        <Section title="Architecture">
          <p className="max-w-prose text-(--color-muted)">
            A client-server design with a clear split between the mobile app and
            the API.
          </p>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            {architecture.map((a) => (
              <div key={a.name} className="border-l-2 border-(--color-accent) pl-4">
                <dt className="font-medium">{a.name}</dt>
                <dd className="mt-1 text-sm text-(--color-muted)">{a.detail}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="How it was built">
          <div className="max-w-prose space-y-4">
            <p>
              I started with a user survey to find out which features investors
              value most. Personalised news and AI summaries came out on top, so
              I built those first.
            </p>
            <p>
              I built it in iterations and tested with users after each one. That
              feedback changed how relevant the personalised news was, how clear
              the interface was, how people entered their portfolio (which led to
              the percentage-allocation mode) and how open the AI summaries were
              about where they came from.
            </p>
            <p>
              The hard part wasn&apos;t any single feature. It was connecting
              them: linking news to holdings, attaching discussions to assets,
              and showing portfolio movements alongside market events.
            </p>
            <p>
              In the final evaluation, users rated personalised news and AI
              summaries highly. Onboarding and making features easier to find
              were the main things to improve.
            </p>
          </div>
        </Section>

        <Section title="About the demo">
          <div className="max-w-prose space-y-4 text-sm text-(--color-muted)">
            <p>
              The web demo runs the app&apos;s own screens and code. Its
              API client gets a mock adapter that implements every endpoint the
              app calls, with the same request and response shapes as the Spring
              Boot controllers. Prices are generated deterministically per ticker,
              and the news, users and posts are made up. Ranking and summaries
              follow simple rules in place of the LLM.
            </p>
            <p>
              It was designed as a phone app, so on a wider screen it is shown
              in a phone-sized frame, and on a phone it fills the screen.
            </p>
          </div>
        </Section>
      </div>
    </article>
  );
}
