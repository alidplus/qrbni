/**
 * MDX blog loader - reads from pre-compiled static data (no fs access in Workers)
 */

import type { Locale } from "@/i18n/config";
import { blogPosts as staticBlogPosts } from "./static-data";

export type BlogPostMeta = {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  draft: boolean;
  readingTime: string;
  locale: Locale;
};

export type BlogPost = BlogPostMeta & {
  mdxSource: any; // pre-compiled MDX from next-mdx-remote/serialize
};

type StaticBlogPost = {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: readonly string[];
  draft: boolean;
  readingTime: string;
  locale: string;
  mdxSource: any; // pre-compiled MDX from serialize()
};

/**
 * Get all pre-compiled blog posts for a locale
 */
function getAllStaticPosts(locale: Locale): StaticBlogPost[] {
  const posts = staticBlogPosts[locale as keyof typeof staticBlogPosts];
  return posts ? (posts as unknown as StaticBlogPost[]) : [];
}

/**
 * Get all blog posts for a locale (optionally filter drafts)
 */
export function getAllBlogPosts(
  locale: Locale,
  options: { includeDrafts?: boolean } = {}
): BlogPostMeta[] {
  // Show drafts only when explicitly enabled (preview deployments set SHOW_DRAFTS=1)
  const { includeDrafts = process.env.SHOW_DRAFTS === "1" } = options;
  
  const posts = getAllStaticPosts(locale)
    .filter((post) => includeDrafts || !post.draft)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  return posts.map(({ mdxSource, ...meta }) => meta as BlogPostMeta);
}

/**
 * Get all blog post slugs for static generation
 */
export function getAllBlogSlugs(locale: Locale): string[] {
  return getAllBlogPosts(locale, { includeDrafts: true }).map((post) => post.slug);
}

/**
 * Get a single blog post by slug
 */
export function getBlogPost(slug: string, locale: Locale): BlogPost | null {
  const post = getAllStaticPosts(locale).find((p) => p.slug === slug);
  
  if (!post) {
    return null;
  }
  
  return post as BlogPost;
}
