import type { Metadata } from "next";
import { PAGES, type PagePath } from "@/lib/pages-meta";
import { pageMetadata, SITE_NAME } from "@/lib/site";
import { ogImage } from "@/lib/og-image";

/** The `metadata` export for a static page listed in PAGES. */
export function pageMeta(path: PagePath): Metadata {
  const page = PAGES[path];
  return pageMetadata({
    title: "title" in page ? page.title : undefined,
    description: page.description,
    path,
  });
}

/** Alt text for a page's link-preview image. */
export function ogAlt(path: PagePath): string {
  const page = PAGES[path];
  return "title" in page ? `${page.title} · ${SITE_NAME}` : SITE_NAME;
}

/** The link-preview image for a static page listed in PAGES. */
export function ogImageFor(path: PagePath) {
  const page = PAGES[path];
  return ogImage({ eyebrow: page.eyebrow, title: page.ogTitle, description: page.description });
}
