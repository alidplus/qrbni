/**
 * MDX blog loader - reads and parses MDX files from content/blog/{locale}/
 */

import fs from "fs";
import path from "path";
import matter from "gray-matter";
import readingTime from "reading-time";
import type { Locale } from "@/i18n/config";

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
  content: string;
};

function getBlogDirectory(locale: Locale): string {
  return path.join(process.cwd(), "content", "blog", locale);
}

/**
 * Get all MDX blog post files for a locale
 */
function getBlogFiles(locale: Locale): string[] {
  const blogDir = getBlogDirectory(locale);
  
  if (!fs.existsSync(blogDir)) {
    return [];
  }

  return fs
    .readdirSync(blogDir)
    .filter((file) => file.endsWith(".mdx"));
}

/**
 * Parse a single MDX file
 */
function parseMdxFile(filePath: string, locale: Locale): BlogPost {
  const fileContent = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(fileContent);
  
  const stats = readingTime(content);
  
  return {
    slug: data.slug || path.basename(filePath, ".mdx"),
    title: data.title || "Untitled",
    date: data.date || new Date().toISOString().split("T")[0],
    description: data.description || "",
    tags: data.tags || [],
    draft: data.draft === true,
    readingTime: stats.text,
    locale,
    content,
  };
}

/**
 * Get all blog posts for a locale (optionally filter drafts in production)
 */
export function getAllBlogPosts(
  locale: Locale,
  options: { includeDrafts?: boolean } = {}
): BlogPostMeta[] {
  // Show drafts only when explicitly enabled (preview deployments set SHOW_DRAFTS=1)
  const { includeDrafts = process.env.SHOW_DRAFTS === "1" } = options;
  
  const files = getBlogFiles(locale);
  const blogDir = getBlogDirectory(locale);
  
  const posts = files
    .map((file) => {
      const filePath = path.join(blogDir, file);
      return parseMdxFile(filePath, locale);
    })
    .filter((post) => includeDrafts || !post.draft)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  return posts.map(({ content, ...meta }) => meta);
}

/**
 * Get a single blog post by slug
 */
export function getBlogPost(slug: string, locale: Locale): BlogPost | null {
  const files = getBlogFiles(locale);
  const blogDir = getBlogDirectory(locale);
  
  const file = files.find((f) => f === `${slug}.mdx`);
  
  if (!file) {
    return null;
  }
  
  const filePath = path.join(blogDir, file);
  return parseMdxFile(filePath, locale);
}

/**
 * Get all blog post slugs for static generation
 */
export function getAllBlogSlugs(locale: Locale): string[] {
  return getAllBlogPosts(locale, { includeDrafts: true }).map((post) => post.slug);
}
