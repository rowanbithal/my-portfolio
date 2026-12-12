import type { Metadata } from "next";

/*
  Site-wide facts for metadata, the sitemap, robots.txt and link-preview
  images. SITE_URL is the absolute origin that link previews and the sitemap
  point at: set NEXT_PUBLIC_SITE_URL once a custom domain is live. On Vercel
  it falls back to the production domain, then to the current deployment.
*/

export const SITE_NAME = "Rowan Bithal";
export const SITE_TAGLINE = "Software Engineer Portfolio";
export const SITE_DESCRIPTION =
  "Rowan Bithal, a software engineer in Data & AI at Accenture: projects, interactive demos, AI-agent experiments and writing.";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "https://my-personal-site-caad-rowanbithals-projects.vercel.app";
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
