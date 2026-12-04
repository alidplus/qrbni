import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { BlogPost } from "@/lib/mdx";
import { PinSheet, PinWall } from "@/ui/atoms";
import { SiteHeader } from "@/ui/organisms/SiteHeader";
import { MDXRenderer } from "@/ui/molecules/MDXRenderer";

type Props = {
  locale: Locale;
  post: BlogPost;
};

function formatDate(dateStr: string, locale: Locale): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function BlogPostPin({ locale, post }: Props) {
  return (
    <PinWall>
      <SiteHeader locale={locale} />
      <main
        id="main-content"
        className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 lg:py-16"
      >
        <Link
          href={`/${locale}/blog`}
          className="inline-block text-sm font-semibold uppercase tracking-[0.14em] text-redline hover:underline"
        >
          {locale === "fa" ? "← بلاگ" : "← Blog"}
        </Link>
        <PinSheet
          as="article"
          className="mt-8 px-7 py-10 sm:px-10 sm:py-12"
          rotate={0.25}
          tapes="strip"
        >
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">
            {post.title}
          </h1>
          {post.description ? (
            <p className="mt-4 text-base leading-relaxed text-slate">
              {post.description}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate">
            <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
            <span>·</span>
            <span>{post.readingTime}</span>
            {post.tags.length > 0 && (
              <>
                <span>·</span>
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span key={tag} className="text-xs uppercase tracking-wider">
                      #{tag}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="mt-8 border-t border-ink/15 pt-8">
            <MDXRenderer htmlContent={post.htmlContent} />
          </div>
        </PinSheet>
      </main>
    </PinWall>
  );
}
