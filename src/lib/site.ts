import type { Metadata } from "next";

/*
  Site-wide facts for metadata, the sitemap, robots.txt and link-preview
  images. SITE_URL is the absolute origin that canonical URLs, link previews
  and the sitemap point at: the custom domain, unless NEXT_PUBLIC_SITE_URL
  overrides it (for example to test previews on another host).
*/

export const SITE_NAME = "Rowan Bithal";
export const SITE_TAGLINE = "Software Engineer Portfolio";
export const SITE_DESCRIPTION =
  "Rowan Bithal, a software engineer in AI & Data at Accenture: projects, interactive demos, AI-agent experiments and writing.";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  return "https://rowan.bithal.net";
}

export const SITE_URL = resolveSiteUrl();

/**
  Title, description, canonical URL and matching Open Graph / Twitter tags
  for one page. Next.js replaces (not merges) a parent's openGraph object, so
  each page gets the shared fields again here. The preview image itself comes
  from the route's opengraph-image file.
*/
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
}: {
  title?: string;
  description: string;
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
}): Metadata {
  const ogTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: ogTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_GB",
      type,
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
    },
  };
}
