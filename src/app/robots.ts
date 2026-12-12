import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // The JSON endpoints behind the live demos aren't pages worth indexing.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/lab/knowledge"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
