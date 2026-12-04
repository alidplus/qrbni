import Link from "next/link";
import { headers } from "next/headers";
import type { Locale } from "@/i18n/config";
import { PinSheet, PinWall } from "@/ui/atoms";
import { SiteHeader } from "@/ui/organisms/SiteHeader";
import { SiteFooter } from "@/ui/organisms/SiteFooter";

/**
 * Custom 404 — Redline Pin-up design system.
 * Next.js serves this for unmatched routes under /[locale]/.
 */
export default async function NotFoundPage() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";

  // Infer locale from pathname or default to EN
  const locale: Locale = pathname.startsWith("/fa") ? "fa" : "en";

  const copy = {
    en: {
      heading: "Page Not Found",
      message:
        "The page you're looking for doesn't exist or has been moved.",
      home: "Home",
      experience: "Experience",
      services: "Services",
      contact: "Contact",
      or: "or visit",
    },
    fa: {
      heading: "صفحه یافت نشد",
      message: "صفحه‌ای که به دنبال آن هستید وجود ندارد یا منتقل شده است.",
      home: "خانه",
      experience: "سوابق",
      services: "خدمات",
      contact: "تماس",
      or: "یا بازدید از",
    },
  };

  const t = copy[locale];

  return (
    <PinWall>
      <SiteHeader locale={locale} />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <PinSheet
          className="w-full max-w-xl px-8 py-10 sm:px-12 sm:py-14"
          rotate={-0.75}
          tapes="top-bottom"
          pins
        >
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="inline-block h-3 w-3 rotate-45 bg-redline"
                />
                <h1 className="font-display text-5xl font-bold uppercase leading-none tracking-[-0.025em] text-ink">
                  404
                </h1>
              </div>
              <p className="font-display text-xl font-semibold uppercase tracking-[0.02em] text-slate">
                {t.heading}
              </p>
            </div>

            <p className="text-base leading-relaxed text-slate">{t.message}</p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-ink/12 pt-6">
              <Link
                href={`/${locale}`}
                className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-redline hover:underline"
              >
                ← {t.home}
              </Link>
              <span className="text-xs text-slate">{t.or}</span>
              <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate">
                <Link
                  href={`/${locale}/experience`}
                  className="hover:text-ink hover:underline"
                >
                  {t.experience}
                </Link>
                <Link
                  href={`/${locale}/services`}
                  className="hover:text-ink hover:underline"
                >
                  {t.services}
                </Link>
                <Link
                  href={`/${locale}/contact`}
                  className="hover:text-ink hover:underline"
                >
                  {t.contact}
                </Link>
              </nav>
            </div>
          </div>
        </PinSheet>
      </main>
      <SiteFooter />
    </PinWall>
  );
}
