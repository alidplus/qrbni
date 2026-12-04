import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { getBlogPost, getAllBlogSlugs } from "@/lib/mdx";
import {
  blogPostingJsonLd,
  breadcrumbJsonLd,
  pageOpenGraph,
  pageTwitter,
} from "@/server/seo";
import { JsonLdScript } from "@/ui/molecules/JsonLd";
import { BlogPostPin } from "@/ui/templates/BlogPostPin";

export async function generateStaticParams() {
  const enSlugs = getAllBlogSlugs("en");
  const faSlugs = getAllBlogSlugs("fa");
  
  return [
    ...enSlugs.map((slug) => ({ locale: "en", slug })),
    ...faSlugs.map((slug) => ({ locale: "fa", slug })),
  ];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) return {};
  const locale: Locale = raw;
  
  const post = getBlogPost(slug, locale);
  if (!post) return { title: locale === "fa" ? "پست" : "Post" };

  const title = post.title;
  const description = post.description;
  const path = `/${locale}/blog/${post.slug}`;

  const otherLocale: Locale = locale === "fa" ? "en" : "fa";
  const twin = getBlogPost(slug, otherLocale);
  const twinSlug = twin ? twin.slug : null;

  const languages: Record<string, string> = {
    [locale]: path,
    "x-default":
      locale === "en" ? path : twinSlug ? `/en/blog/${twinSlug}` : path,
  };
  if (twinSlug) {
    languages[otherLocale] = `/${otherLocale}/blog/${twinSlug}`;
  }

  return {
    title,
    description,
    alternates: {
      canonical: path,
      languages,
    },
    openGraph: {
      ...pageOpenGraph({
        locale,
        title,
        description,
        path,
      }),
      type: "article",
      publishedTime: post.date,
    },
    twitter: pageTwitter({
      title,
      description,
    }),
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const post = getBlogPost(slug, locale);
  if (!post) notFound();

  return (
    <>
      <JsonLdScript
        data={[
          blogPostingJsonLd({
            locale,
            title: post.title,
            description: post.description,
            slug: post.slug,
            publishedAt: post.date,
          }),
          breadcrumbJsonLd([
            {
              name: locale === "fa" ? "خانه" : "Home",
              path: `/${locale}`,
            },
            {
              name: locale === "fa" ? "بلاگ" : "Blog",
              path: `/${locale}/blog`,
            },
            {
              name: post.title,
              path: `/${locale}/blog/${post.slug}`,
            },
          ]),
        ]}
      />
      <BlogPostPin locale={locale} post={post} />
    </>
  );
}
