import { getBlogPosts, getPost, formatDate } from "@/lib/posts";
import { ogImage } from "@/lib/og-image";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Blog post · Rowan Bithal";

// One image per post, rendered at build time alongside the post.
export function generateStaticParams() {
  return getBlogPosts().map((post) => ({ slug: post.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  return ogImage({
    eyebrow: post?.date ? formatDate(post.date) : "Writing",
    title: post?.title ?? "Writing",
    description: post?.summary,
  });
}
