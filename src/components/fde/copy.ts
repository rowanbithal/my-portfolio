/*
  All copy for /fde in one place, so Rowan can review it in one file.
  Facts come from docs/research/fde-and-ai-native.md (sources listed there
  and at the bottom of the page). First-person copy is a draft: every block
  marked "DRAFT COPY" needs Rowan's review before publishing.
*/

export type SourceId =
  | "pragmatic"
  | "palantir"
  | "openai"
  | "anthropic-job"
  | "acn-3b"
  | "acn-anthropic"
  | "anthropic-acn"
  | "acn-msft"
  | "acn-sap"
  | "acn-google"
  | "agents"
  | "ai-native";

export const SOURCES: { id: SourceId; label: string; publisher: string; date: string; url: string }[] = [
  {
    id: "pragmatic",
    label: "What are Forward Deployed Engineers, and why are they so in demand?",
    publisher: "The Pragmatic Engineer (Gergely Orosz)",
    date: "12 Aug 2025",
    url: "https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers",
  },
  {
    id: "palantir",
    label: "Forward Deployed Software Engineer (job posting)",
    publisher: "Palantir",
    date: "accessed 30 Nov 2026",
    url: "https://jobs.lever.co/palantir/5168e8fd-fec1-4fea-b7a1-81bdaea65850",
  },
  {
    id: "openai",
    label: "Forward Deployed Engineer, London (job posting)",
    publisher: "OpenAI",
    date: "accessed 30 Nov 2026",
    url: "https://openai.com/careers/forward-deployed-engineer-london-london-uk/",
  },
  {
    id: "anthropic-job",
    label: "Technical Deployment Lead (job posting)",
    publisher: "Anthropic",
    date: "accessed 30 Nov 2026",
    url: "https://job-boards.greenhouse.io/anthropic/jobs/5017903008",
  },
  {
    id: "acn-3b",
    label: "Accenture to Invest $3 Billion in AI to Accelerate Clients' Reinvention",
    publisher: "Accenture Newsroom",
    date: "13 Jun 2023",
    url: "https://newsroom.accenture.com/news/2023/accenture-to-invest-3-billion-in-ai-to-accelerate-clients-reinvention",
  },
  {
    id: "acn-anthropic",
    label: "Accenture and Anthropic launch multi-year partnership",
    publisher: "Accenture Newsroom",
    date: "9 Dec 2025",
    url: "https://newsroom.accenture.com/news/2025/accenture-and-anthropic-launch-multi-year-partnership-to-drive-enterprise-ai-innovation-and-value-across-industries",
  },
  {
    id: "anthropic-acn",
    label: "Accenture and Anthropic launch multi-year partnership",
    publisher: "Anthropic",
    date: "9 Dec 2025",
    url: "https://www.anthropic.com/news/anthropic-accenture-partnership",
  },
  {
    id: "acn-msft",
    label: "Accenture Launches Microsoft Forward Deployed Engineering Practice",
    publisher: "Accenture press release via Business Wire",
    date: "18 Mar 2026",
    url: "https://markets.financialcontent.com/wedbush/article/bizwire-2026-3-18-accenture-launches-microsoft-forward-deployed-engineering-practice-to-help-organizations-scale-ai-across-the-enterprise",
  },
  {
    id: "acn-sap",
    label: "Accenture launches forward deployed engineering program with SAP",
    publisher: "Accenture Newsroom",
    date: "8 Jun 2026",
    url: "https://newsroom.accenture.com/blogs/2026/accenture-launches-forward-deployed-engineering-program-with-sap",
  },
  {
    id: "acn-google",
    label: "Accenture and Google Cloud form the Accenture Gemini Enterprise Business Group",
    publisher: "Accenture Newsroom",
    date: "8 Sep 2026",
    url: "https://newsroom.accenture.com/news/2026/accenture-and-google-cloud-deepen-partnership-with-formation-of-new-accenture-gemini-enterprise-business-group",
  },
  {
    id: "agents",
    label: "Building effective agents",
    publisher: "Anthropic",
    date: "19 Dec 2024",
    url: "https://www.anthropic.com/research/building-effective-agents",
  },
  {
    id: "ai-native",
    label: "The Rise of AI-Native Software Engineering (preprint)",
    publisher: "arXiv:2606.12986",
    date: "Jun 2026",
    url: "https://arxiv.org/abs/2606.12986",
  },
];

/** Index (1-based) of a source, for the [n] markers in the text. */
export const cite = (id: SourceId) => SOURCES.findIndex((s) => s.id === id) + 1;

/* ── Scrollytelling chapters ───────────────────────────────────── */

export type Scene = "consultant" | "product" | "fde" | "agents" | "me";

export type Chapter = {
  scene: Scene;
  kicker: string;
  title: string;
  paragraphs: string[];
  cites?: SourceId[];
  /** Caption under the sticky diagram while this chapter is active. */
  caption: string;
};

export const CHAPTERS: Chapter[] = [
  // DRAFT COPY: Rowan to review
  {
    scene: "consultant",
    kicker: "01 · One end",
    title: "Consulting starts with the client's problem",
    paragraphs: [
      "I joined Accenture in October 2026, and my first project is in Data & AI for financial services. The thing that struck me straight away is how much of the job is context: the client's data, their systems, their rules, the people who will actually use what we build.",
      "Context is the consultant's superpower. The risk is that it stays in slides and workshops, and the code that would make it real lands somewhere else, months later.",
    ],
    caption: "Consultant: deep client context, advice crosses the boundary.",
  },
  // DRAFT COPY: Rowan to review
  {
    scene: "product",
    kicker: "02 · The other end",
    title: "Product engineering starts with the product",
    paragraphs: [
      "A product engineer builds one capability and ships it to many customers. Reuse is the whole game: build it once, make it general, let it scale.",
      "The trade-off is distance. Each customer is one voice among thousands, and the messy specifics of their systems are someone else's job.",
    ],
    caption: "Product engineer: one capability, many customers.",
  },
  // DRAFT COPY: Rowan to review
  {
    scene: "fde",
    kicker: "03 · The middle",
    title: "A forward-deployed engineer sits inside the client",
    paragraphs: [
      "The role was created at Palantir in the early 2010s and called \"Delta\". Up until about 2016, Palantir had more of them than \"normal\" software engineers. The idea is simple: put an engineer inside the customer, writing code on their infrastructure, until the problem is solved.",
      "AI companies have picked it up. OpenAI's FDEs \"own technical delivery across multiple deployments from first prototype to stable production\" and \"share field feedback\" with research and product. Anthropic hires people to \"build and deploy agents into their most critical business processes\".",
    ],
    cites: ["pragmatic", "palantir", "openai", "anthropic-job"],
    caption: "FDE: embedded with the client, shipping, feeding back to product.",
  },
  // DRAFT COPY: Rowan to review
  {
    scene: "agents",
    kicker: "04 · Why now",
    title: "Agents make bespoke cheap",
    paragraphs: [
      "Bespoke software used to be expensive, so the industry split in two: consultants did the bespoke part slowly, product teams did the scalable part from a distance.",
      "AI agents change that. An engineer who understands the client's systems can now build, test and ship a tailored workflow on top of them in days rather than quarters. The bottleneck moves from typing code to knowing exactly what to build, and that knowledge lives with whoever is in the room.",
    ],
    caption: "Agents: one embedded engineer, many small tailored workflows.",
  },
  // DRAFT COPY: Rowan to review
  {
    scene: "me",
    kicker: "05 · Me",
    title: "So that's where I'm steering",
    paragraphs: [
      "I want to be the engineer in the room: close enough to the client to understand the problem, and technical enough to ship the fix to production myself.",
      "The rest of this page is why I think that role is the future of both software engineering and tech consulting, and what I'm doing to get there.",
    ],
    caption: "Me: university, Accenture, then forward-deployed.",
  },
];

/* ── Spectrum slider ───────────────────────────────────────────── */

export type Zone = { from: number; to: number; title: string; body: string; fde?: boolean };

export const ZONES: Zone[] = [
  // DRAFT COPY: Rowan to review
  {
    from: 0,
    to: 0.22,
    title: "Strategy consultant",
    body: "Optimises for understanding the client. The output is a recommendation; someone else builds it.",
  },
  // DRAFT COPY: Rowan to review
  {
    from: 0.22,
    to: 0.4,
    title: "Delivery engineer",
    body: "Builds what the client needs, to a spec. Lots of context, some shipping, very little flows back into anything reusable.",
  },
  // DRAFT COPY: Rowan to review
  {
    from: 0.4,
    to: 0.62,
    title: "Forward-deployed engineer",
    body: "Close enough to know the problem, technical enough to ship the fix, and connected enough to turn what they learn into product. Every dial is high at once. This is the bit I'm aiming for.",
    fde: true,
  },
  // DRAFT COPY: Rowan to review
  {
    from: 0.62,
    to: 0.8,
    title: "Platform engineer",
    body: "Builds the tools that deployments reuse. High reuse, good feedback, but further from any one client's reality.",
  },
  // DRAFT COPY: Rowan to review
  {
    from: 0.8,
    to: 1.0001,
    title: "Product engineer",
    body: "Optimises for reuse at scale. One capability, many customers, and the customer is mostly a dashboard.",
  },
];

export const DIALS = [
  { key: "context", label: "Client context" },
  { key: "shipping", label: "Shipping to production" },
  { key: "reuse", label: "Reuse" },
  { key: "feedback", label: "Feedback loops" },
] as const;

/* ── Week in the life ──────────────────────────────────────────── */

export const WEEK = [
  // DRAFT COPY: Rowan to review
  {
    day: "Mon",
    title: "Sit with the users",
    where: "On site",
    body: "Shadow the team the work is for. Watch where time goes, which spreadsheet gets copied into which system, which check gets done by hand at 5pm. Leave with one problem worth solving this week.",
    tools: ["Interviews", "Process maps", "Their data"],
  },
  // DRAFT COPY: Rowan to review
  {
    day: "Tue",
    title: "Prototype on their stack",
    where: "On site",
    body: "Build the smallest thing that could work, on their real systems and data, not a demo environment. Usually an agent with a few well-scoped tools and the simplest workflow that does the job.",
    tools: ["Python", "TypeScript", "LLM APIs", "Their APIs"],
  },
  // DRAFT COPY: Rowan to review
  {
    day: "Wed",
    title: "Evals and guardrails",
    where: "Office or on site",
    body: "Write the tests before anyone trusts it: eval sets from real cases, checks for the failure modes that matter in a regulated business, and a clear line for when a human signs off.",
    tools: ["Eval sets", "Logging", "Human review"],
  },
  // DRAFT COPY: Rowan to review
  {
    day: "Thu",
    title: "Ship to production",
    where: "On site",
    body: "Get it through their deployment pipeline, security review and change control, and into the hands of the people from Monday. Then watch it being used.",
    tools: ["CI/CD", "Docker", "Cloud", "Monitoring"],
  },
  // DRAFT COPY: Rowan to review
  {
    day: "Fri",
    title: "Feed it back",
    where: "Office",
    body: "Write up what broke, what the model got wrong and what we rebuilt by hand that should be a feature. That note is how one client's problem becomes everyone's product.",
    tools: ["Write-ups", "Pull requests", "Product feedback"],
  },
] as const;

/* ── Why now: signals ──────────────────────────────────────────── */

export const SIGNALS: { org: string; quote: string; source: SourceId }[] = [
  {
    org: "Palantir",
    quote: "embedding engineers directly with our customers to tackle their most pressing challenges head-on",
    source: "palantir",
  },
  {
    org: "OpenAI",
    quote: "partners with customers to turn research breakthroughs into production systems",
    source: "openai",
  },
  {
    org: "Anthropic",
    quote: "build and deploy agents into their most critical business processes",
    source: "anthropic-job",
  },
  {
    org: "Accenture & Google Cloud",
    quote: "establish a 1,000 forward deployed engineer (FDE) workforce to accelerate AI value for enterprises globally",
    source: "acn-google",
  },
];

/* ── How I'm getting there ─────────────────────────────────────── */

export const STEPS: { status: string; title: string; body: string; href?: string; linkLabel?: string }[] = [
  // DRAFT COPY: Rowan to review
  {
    status: "Now",
    title: "Learning the client side at Accenture",
    body: "Software Engineer in Data & AI, on my first project in financial services. Learning how a regulated business actually runs: its data, its controls, and what it takes to get anything into production there.",
  },
  // DRAFT COPY: Rowan to review
  {
    status: "Building",
    title: "Agents and reinforcement learning, hands on",
    body: "I trained recurrent PPO bots to survive in a multiplayer game I wrote from scratch, and the Agent Lab on this site is where I experiment with agents. I got 90% in AI 2 at Birmingham.",
    href: "/lab",
    linkLabel: "Agent Lab",
  },
  // DRAFT COPY: Rowan to review
  {
    status: "Shipped",
    title: "End to end, not just my slice",
    body: "MarketRoom went from Spring Boot API to React Native app with OpenAI-ranked news. NoteSpace was a real booking system for a real client, the Music Department, shipped through CI/CD to Azure.",
    href: "/projects",
    linkLabel: "Projects",
  },
  // DRAFT COPY: Rowan to review
  {
    status: "Next",
    title: "Forward-deployed engineering",
    body: "Put the two together: sit with a client, find the problem, and ship an AI system that solves it, then feed what I learn back into something reusable.",
  },
];

/* ── Page intro, why-now argument, evidence, disclaimer ────────── */

// DRAFT COPY: Rowan to review
export const INTRO = {
  eyebrow: "Essay · Where I'm heading",
  titleStart: "Why I'm steering towards",
  titleAccent: "forward-deployed engineering",
  lead: "I think the most valuable engineers of the next few years won't sit at either end of the consulting–product divide. They'll sit inside the client, building AI agents on the client's own systems, and shipping them. Here's why, and how I'm getting there.",
};

// DRAFT COPY: Rowan to review
export const ARGUMENT: { n: string; title: string; body: string }[] = [
  {
    n: "A",
    title: "Bespoke used to be expensive",
    body: "Every client's systems, data and rules are different. Writing software for one of them meant months of build, so the bespoke work went to consultants and the scalable work went to product teams.",
  },
  {
    n: "B",
    title: "Agents make the last mile cheap",
    body: "With agents and coding assistants, a tailored workflow on top of a client's real systems can be prototyped in a day and hardened in a week. The cost of \"just for this client\" collapses.",
  },
  {
    n: "C",
    title: "So context becomes the scarce thing",
    body: "If building is cheap, the hard part is knowing what to build, what can go wrong, and how to get it through a real production process. That knowledge lives with the engineer who is embedded with the client.",
  },
];

// DRAFT COPY: Rowan to review
export const AI_NATIVE = {
  title: "What \"AI-native\" means to me",
  paragraphs: [
    "There's no agreed definition yet. The one I find most useful frames AI-native engineering around intent, collaboration and verification: say precisely what you want, work alongside agents to build it, and prove it works.",
    "In practice that means treating agents as part of the toolchain rather than a feature, starting with the simplest thing that works (Anthropic's own advice is to add agentic complexity \"only when simpler solutions fall short\"), and spending the time saved on evals, guardrails and understanding the user.",
  ],
  cites: ["ai-native", "agents"] as SourceId[],
};

// DRAFT COPY: Rowan to review
export const SIGNALS_INTRO =
  "It's not just me. The companies building the models, and the consultancies deploying them, are publicly hiring for or building this role:";

// DRAFT COPY: Rowan to review
export const ACCENTURE_NOTE =
  "My own employer has made the same bet in public: an FDE practice with Microsoft, an FDE programme with SAP, and \"reinvention deployed engineers\" in its partnership with Anthropic. I'm reading the same press releases as everyone else here; nothing on this page comes from inside.";

export const ACCENTURE_CITES: SourceId[] = ["acn-msft", "acn-sap", "acn-anthropic", "acn-3b"];

export const EVIDENCE: { kicker: string; title: string; body: string; href: string; external?: boolean; cta: string }[] = [
  // DRAFT COPY: Rowan to review
  {
    kicker: "Agents",
    title: "Agent Lab",
    body: "Where I build and test small agents, right here on this site.",
    href: "/lab",
    cta: "Open the lab",
  },
  // DRAFT COPY: Rowan to review
  {
    kicker: "Reinforcement learning",
    title: "Survive.io bots",
    body: "Recurrent PPO bots that taught themselves to survive in a multiplayer game I built from scratch.",
    href: "https://play.bithal.net",
    external: true,
    cta: "Play the game",
  },
  // DRAFT COPY: Rowan to review
  {
    kicker: "Full stack + LLMs",
    title: "MarketRoom",
    body: "My dissertation: Spring Boot, React Native, and OpenAI ranking news and writing daily summaries.",
    href: "/projects/marketroom",
    cta: "See the demo",
  },
  // DRAFT COPY: Rowan to review
  {
    kicker: "Real client",
    title: "NoteSpace",
    body: "A booking system my team built for Birmingham's Music Department, shipped through CI/CD to Azure.",
    href: "/projects/notespace",
    cta: "Try it",
  },
];

// DRAFT COPY: Rowan to review
export const WEEK_NOTE =
  "How I picture the role, pieced together from public job descriptions and write-ups. It's not a description of any employer's role, including mine.";

export const DISCLAIMER = "Views are my own, not my employer's.";
