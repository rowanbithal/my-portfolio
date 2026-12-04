import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui";
import { PixelGrid } from "@/components/pixel-grid";
import { AgentLab } from "./agent-lab";

export const metadata: Metadata = {
  title: "Agent Lab",
  description:
    "Live, transparent AI-agent demos running against this site's real APIs: the loop, the tool calls, and a human approval before anything is written.",
};

function SectionHeading({ n, children, id }: { n: string; children: ReactNode; id: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-line pb-2">
      <h2 id={id} className="flex items-baseline gap-3 font-serif text-2xl font-semibold">
        <span className="font-mono text-sm text-(--color-accent)">{n}</span>
        {children}
      </h2>
    </div>
  );
}

// DRAFT COPY: Rowan to review
const PARTS = [
  {
    kicker: "01 · Loop",
    title: "Think, act, observe, repeat",
    body: "An agent is a loop. It looks at the goal and what it has seen so far, picks one next action, runs it, reads the result, and goes again until it can answer or decides to stop.",
  },
  {
    kicker: "02 · Tools",
    title: "Real APIs with narrow contracts",
    body: "Tools are how an agent touches the world: an HTTP endpoint, a query, a function. Each has a name, typed arguments and a clear effect (read or write), so every call can be checked and logged.",
  },
  {
    kicker: "03 · Memory",
    title: "Observations, not vibes",
    body: "The agent's working memory here is the list of observations it has collected. Every claim in the answer should trace back to one of them, which is what the trace view shows.",
  },
  {
    kicker: "04 · Guardrails",
    title: "Limits the agent can't argue with",
    body: "A step budget, write tools gated behind approval, and server-side validation the agent can't bypass. When the API says no (a 409, a 429), the agent reports it instead of working around it.",
  },
];

// DRAFT COPY: Rowan to review
const FDE = [
  {
    demo: "NoteSpace booking",
    work: "Wiring an agent into a client's existing systems through the APIs they already have, with their auth, their validation and their rate limits left in charge.",
  },
  {
    demo: "Approve & book",
    work: "Deciding with the client which actions an agent may take alone and which need a person, and making that boundary visible in the product, not buried in a prompt.",
  },
  {
    demo: "House-price limitation",
    work: "Being honest about what a model or data source can't see, and saying so in the output, so people trust the parts that are solid.",
  },
  {
    demo: "The trace",
    work: "Evaluation and debugging: if every step is logged with its inputs and outputs, you can replay failures, write test cases from them and measure changes over time.",
  },
];

export default function LabPage() {
  return (
    <div className="flex flex-col gap-16">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="flex items-start justify-between gap-8">
        <div className="min-w-0">
          <Eyebrow>Agent Lab</Eyebrow>
          <h1 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.15]">
            AI agents, with the loop{" "}
            <span className="whitespace-nowrap text-(--color-accent)">left visible</span>
          </h1>
          {/* DRAFT COPY: Rowan to review */}
          <p className="mt-4 max-w-prose text-lg leading-relaxed text-(--color-muted)">
            I build with AI agents every day, and I&apos;m moving towards{" "}
            <Link href="/fde" className="text-(--color-accent) underline underline-offset-2">
              forward deployed engineering
            </Link>
            : putting agents to work inside real systems. This page shows how I think about them, with demos that call this site&apos;s own
            APIs.
          </p>
          <p className="mt-4 inline-block rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
            Rule-based planner · the tool calls are real
          </p>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-(--color-muted)">
            There&apos;s no language model on this page and no API key. Intent parsing and planning are deterministic
            rules, written so you can see every decision. The tools are not mocked: bookings land in{" "}
            <Link href="/projects/notespace" className="text-(--color-accent) underline underline-offset-2">
              NoteSpace
            </Link>
            , prices come from the{" "}
            <Link href="/projects/house-prices" className="text-(--color-accent) underline underline-offset-2">
              house-price model
            </Link>{" "}
            and rules run through the{" "}
            <Link href="/projects/firewall" className="text-(--color-accent) underline underline-offset-2">
              firewall engine
            </Link>
            .
          </p>
        </div>
        <PixelGrid cols={9} rows={9} className="hidden shrink-0 md:grid" />
      </section>

      {/* ── Demo ─────────────────────────────────────────── */}
      <section aria-labelledby="run">
        <SectionHeading n="01" id="run">
          Run an agent
        </SectionHeading>
        <div className="mt-6">
          <AgentLab />
        </div>
      </section>

      {/* ── What an agent is ─────────────────────────────── */}
      <section aria-labelledby="what">
        <SectionHeading n="02" id="what">
          What an agent is
        </SectionHeading>
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARTS.map((p) => (
            <li key={p.title} className="rounded-lg border border-line bg-(--color-surface) p-6">
              <p className="font-mono text-xs text-(--color-muted)">{p.kicker}</p>
              <h3 className="mt-1 font-serif text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Human in the loop ────────────────────────────── */}
      <section aria-labelledby="hitl">
        <SectionHeading n="03" id="hitl">
          Why a human approves the write
        </SectionHeading>
        {/* DRAFT COPY: Rowan to review */}
        <div className="mt-6 max-w-prose space-y-4 leading-relaxed text-(--color-muted)">
          <p>
            Reading is cheap to get wrong. Writing isn&apos;t. If an agent misreads &ldquo;tomorrow afternoon&rdquo;, a
            search returns the wrong page and you shrug. If it books the wrong room, someone else loses their slot.
          </p>
          <p>
            So the booking agent does every read on its own, then stops and shows you the exact POST body before it
            sends anything. You approve those arguments, not a summary of them. Reject, and nothing is written. The
            server still validates everything afterwards: approval is a second check, not a replacement for the first.
          </p>
          <p>
            The useful question with any agent is which actions are reversible and who is accountable for them. Those
            are the steps that get a human gate.
          </p>
        </div>
      </section>

      {/* ── FDE ──────────────────────────────────────────── */}
      <section aria-labelledby="fde">
        <SectionHeading n="04" id="fde">
          From demo to client work
        </SectionHeading>
        {/* DRAFT COPY: Rowan to review */}
        <p className="mt-6 max-w-prose leading-relaxed text-(--color-muted)">
          Forward deployed engineering is building alongside a client, in their environment, until the thing works for
          them. With agents most of that work isn&apos;t the model. It&apos;s the plumbing, the boundaries and the
          evidence that it works. Each demo above stands in for a piece of that:
        </p>
        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {FDE.map((f) => (
            <li key={f.demo} className="rounded-lg border border-line bg-(--color-surface) p-6">
              <p className="inline-block rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
                {f.demo}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-(--color-muted)">{f.work}</p>
            </li>
          ))}
        </ul>
        <Link
          href="/fde"
          className="mt-6 inline-flex items-center gap-1 font-mono text-xs text-(--color-accent) hover:underline"
        >
          Why I&apos;m heading towards forward-deployed engineering →
        </Link>
      </section>

      {/* ── AI-native ────────────────────────────────────── */}
      <section aria-labelledby="native">
        <SectionHeading n="05" id="native">
          AI-native engineering
        </SectionHeading>
        {/* DRAFT COPY: Rowan to review */}
        <div className="mt-6 max-w-prose space-y-4 leading-relaxed text-(--color-muted)">
          <p>
            Day to day I work with coding agents rather than around them. I hand them well-scoped tasks with the context
            they need, run several in parallel on separate branches, and spend my own time on the parts that need
            judgement: the design, the review and the edge cases.
          </p>
          <p>The habits that make that work:</p>
          <ul className="list-none space-y-2 pl-0">
            {[
              "Write the brief like a spec: the goal, the files it may touch, and how we'll know it's done.",
              "Make the checks automatic: tests, type checks and a build the agent has to pass, not just my eyeballs.",
              "Review every diff as if a colleague wrote it, because I'm still the one shipping it.",
              "Keep secrets, credentials and anything irreversible behind a human step.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p>
            This page was built the same way, and the planner is deliberately not an LLM: it&apos;s the shape of the
            loop I want to show, with nothing hidden inside a model.
          </p>
        </div>
      </section>
    </div>
  );
}
