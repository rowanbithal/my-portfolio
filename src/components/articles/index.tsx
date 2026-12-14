import type { ComponentType } from "react";
import type { PostMeta } from "@/lib/posts";
import HelloWorld from "./hello-world/article";
import HowThisSiteIsBuilt from "./how-this-site-is-built/article";

/*
  Slug → article component for everything rendered at /blog/<slug>.
  Metadata lives in src/lib/posts.ts. Articles with their own route (FDE)
  are not listed here.
*/
export const ARTICLE_COMPONENTS: Record<string, ComponentType<{ post: PostMeta }>> = {
  "hello-world": HelloWorld,
  "how-this-site-is-built": HowThisSiteIsBuilt,
};
