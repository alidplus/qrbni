import { Feed } from "feed";
import { getAllBlogPosts } from "@/lib/mdx";
import { isLocale, type Locale } from "@/i18n/config";

const SITE_URL = "https://qrbni.dev";
const AUTHOR = {
  name: "Ali Ghorbani",
  email: "hello@qrbni.dev",
  link: SITE_URL,
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string }> }
) {
  const { locale: raw } = await params;
  
  if (!isLocale(raw)) {
    return new Response("Not found", { status: 404 });
  }
  
  const locale: Locale = raw;
  const posts = getAllBlogPosts(locale);
  
  const feed = new Feed({
    title: locale === "fa" ? "بلاگ — علی قربانی" : "Blog — Ali Ghorbani",
    description:
      locale === "fa"
        ? "یادداشت‌های فنی علی قربانی"
        : "Technical notes from Ali Ghorbani",
    id: `${SITE_URL}/${locale}/blog`,
    link: `${SITE_URL}/${locale}/blog`,
    language: locale === "fa" ? "fa" : "en",
    favicon: `${SITE_URL}/favicon.ico`,
    copyright: `Copyright © ${new Date().getFullYear()} Ali Ghorbani`,
    author: AUTHOR,
    feedLinks: {
      rss: `${SITE_URL}/${locale}/blog/rss.xml`,
    },
  });

  posts.forEach((post) => {
    feed.addItem({
      title: post.title,
      id: `${SITE_URL}/${locale}/blog/${post.slug}`,
      link: `${SITE_URL}/${locale}/blog/${post.slug}`,
      description: post.description,
      date: new Date(post.date),
      category: post.tags.map((tag) => ({ name: tag })),
    });
  });

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
