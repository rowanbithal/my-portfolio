import type { MetadataRoute } from "next";
import { PAGES } from "@/lib/pages-meta";
import { getBlogPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site";

// Every static page in PAGES plus each article under /blog (the FDE essay
// is already in PAGES at /fde). Posts carry their date as
// lastModified; static pages leave it out rather than claim a fake one.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = Object.entries(PAGES).map(([path, page]) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    priority: page.priority,
  }));
  const posts = getBlogPosts().map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    ...(post.date ? { lastModified: new Date(post.date) } : {}),
    priority: 0.6,
  }));
  return [...pages, ...posts];
}
