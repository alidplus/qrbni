import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { isIndexingEnabled, robotsForIndexing } from "@/server/seo";
import { SkipToContent } from "@/ui/atoms";
import { LocaleDocument } from "@/ui/molecules/LocaleDocument";
import { SiteVisitBeacon } from "@/ui/molecules/Telemetry";
import { SiteFooter } from "@/ui/organisms/SiteFooter";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const indexing = await isIndexingEnabled();
  return {
    robots: robotsForIndexing(indexing),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LocaleDocument locale={locale} />
      <SiteVisitBeacon locale={locale} />
      <SkipToContent locale={locale} />
      {children}
      <SiteFooter />
    </div>
  );
}

export type LocaleParams = { locale: Locale };
