import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getAllPosts, getPost } from "@/lib/posts";
import { pageMetadata } from "@/lib/site";
import { ARTICLE_COMPONENTS } from "@/components/articles";

// Pre-render every article at build time. Articles with their own route
// (the FDE essay at /fde) are listed too, so /blog/<slug> redirects there.
export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post || post.standalone) return {};
  return pageMetadata({
    title: post.title,
    description: post.summary,
    path: post.href,
    type: "article",
    publishedTime: post.date || undefined,
  });
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  if (post.standalone) permanentRedirect(post.href);
  const Article = ARTICLE_COMPONENTS[slug];
  if (!Article) notFound();
  return <Article post={post} />;
}
