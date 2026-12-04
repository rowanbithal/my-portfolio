import { knowledgeBase } from "@/lib/agents/knowledge";

// The Agent Lab's search index: projects, About copy and blog posts as plain
// text. Built once at build time (the posts are read from disk then), so it
// ships as a static JSON response. The `site.search` tool fetches it and
// ranks it in the browser with src/lib/agents/search.ts.
export const dynamic = "force-static";

export function GET() {
  const docs = knowledgeBase();
  return Response.json({ count: docs.length, docs });
}
