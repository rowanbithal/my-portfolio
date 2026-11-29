import type { Metadata } from "next";
import Link from "next/link";
import { FirewallTerminal } from "./firewall-terminal";
import { ConcurrencyDemo } from "./concurrency-demo";

export const metadata: Metadata = {
  title: "Firewall Configuration Manager",
  description:
    "Interactive, in-browser simulation of a concurrent C firewall rule server: add, check, delete and list rules, and watch a mutex keep shared state consistent.",
};

const commands: [string, string, string][] = [
  ["A <rule>", "Add a rule", "Rule added · Invalid rule"],
  [
    "C <ip> <port>",
    "Check a connection against the rules",
    "Connection accepted · Connection rejected · Illegal IP address or port specified",
  ],
  ["D <rule>", "Delete a matching rule", "Rule deleted · Rule not found · Rule invalid"],
  ["L", "List rules and the queries each one accepted", "Rule: … / Query: …"],
  ["R", "List every request received, in order", "one request per line"],
];

export default function FirewallPage() {
  return (
    <div className="space-y-14">
      <section>
        <Link
          href="/projects"
          className="font-mono text-sm text-(--color-muted) hover:text-(--color-accent)"
        >
          ← Projects
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">
          Firewall Configuration Manager
        </h1>
        <p className="mt-3 max-w-prose leading-relaxed text-(--color-muted)">
          The original is a concurrent socket server in C that stores firewall
          rules and answers queries from many clients at once. This page runs a
          faithful TypeScript port of the same protocol entirely in your
          browser. Nothing touches a network or a real firewall.
        </p>
      </section>

      <section>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          Talk to the server
        </h2>
        <FirewallTerminal />
      </section>

      <section>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          Protocol
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left font-mono text-xs">
            <thead className="text-(--color-muted)">
              <tr className="border-b border-(--color-line)">
                <th className="py-2 pr-4 font-normal">Request</th>
                <th className="py-2 pr-4 font-normal">Meaning</th>
                <th className="hidden py-2 font-normal sm:table-cell">Responses</th>
              </tr>
            </thead>
            <tbody>
              {commands.map(([req, meaning, resp]) => (
                <tr key={req} className="border-b border-(--color-line) align-top">
                  <td className="py-2 pr-4 whitespace-nowrap text-(--color-accent)">{req}</td>
                  <td className="py-2 pr-4">
                    {meaning}
                    {/* On narrow screens the responses sit under the meaning instead of in a third column. */}
                    <span className="mt-1 block text-(--color-muted) sm:hidden">{resp}</span>
                  </td>
                  <td className="hidden py-2 text-(--color-muted) sm:table-cell">{resp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-(--color-muted)">
          A rule is <code className="text-(--color-ink)">&lt;ips&gt; &lt;ports&gt;</code>.
          Each part is a single value (
          <code className="text-(--color-ink)">147.188.192.41 443</code>) or an
          ascending range (
          <code className="text-(--color-ink)">147.188.192.0-147.188.255.255 0-1023</code>
          ). Ports run from 0 to 65535. When several rules match a connection, the
          first one added gets the query, and that is what{" "}
          <code className="text-(--color-ink)">L</code> shows under it. Anything
          else gets <code className="text-(--color-ink)">Illegal request</code>.
        </p>
      </section>

      <section>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          Many clients, one rule table
        </h2>
        <p className="mb-4 max-w-prose text-sm leading-relaxed text-(--color-muted)">
          Spawn simulated clients that send a mix of adds, checks and lists at
          the same moment. Each request reads the shared table, does some work
          (where a thread could be pre-empted) and writes the table back. With
          the mutex on, those steps run one client at a time. Turn it off and
          writes start disappearing.
        </p>
        <ConcurrencyDemo />
      </section>

      <section className="max-w-prose space-y-4 text-sm leading-relaxed">
        <h2 className="font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          How the C version worked
        </h2>
        <p className="text-(--color-muted)">
          The original source is lost, so this is the design as rebuilt in a
          compact reference implementation (server, client and Makefile).
        </p>
        <p>
          <span className="text-(--color-accent)">Server.</span> A TCP listener
          on a configurable port. The main thread loops on{" "}
          <code>accept()</code> and hands each connection to a new{" "}
          <code>pthread</code>, detached so it cleans up after itself. Each
          worker reads one request line, parses it, writes back the response and
          closes the socket.
        </p>
        <p>
          <span className="text-(--color-accent)">Shared state.</span> Rules
          are a linked list. Each node holds the parsed IP and port ranges as
          integers, plus its own list of the queries it accepted. Every request
          is also added to a request log. One{" "}
          <code>pthread_mutex_t</code> guards both lists, and every handler locks
          it before reading or changing them and unlocks it on every exit path.
          That is the guarantee the simulation above lets you switch off.
        </p>
        <p>
          <span className="text-(--color-accent)">Parsing.</span> Requests are
          checked strictly before anything is stored: four dotted octets from 0
          to 255, ports from 0 to 65535, and the start of a range strictly below
          its end. A malformed request gets a precise error, not a crash.
        </p>
        <p>
          <span className="text-(--color-accent)">Client &amp; testing.</span>{" "}
          A small client sends one request taken from <code>argv</code> and
          prints the reply. Automated test scripts ran many clients in parallel
          and compared the output of <code>L</code> and <code>R</code> with
          the expected results. Valgrind was used to check that the server
          freed every rule, query and request it allocated.
        </p>
      </section>
    </div>
  );
}
