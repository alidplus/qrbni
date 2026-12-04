import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { serverEnv } from "@/server/env";
import {
  breadcrumbJsonLd,
  localeAlternates,
  pageOpenGraph,
  pageTwitter,
} from "@/server/seo";
import { JsonLdScript } from "@/ui/molecules/JsonLd";
import { ContactPin } from "@/ui/templates/ContactPin";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ privacy?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const title = locale === "fa" ? "تماس" : "Contact";
  const description =
    locale === "fa"
      ? "رزرو ۳۰ دقیقه یا ارسال پیام به علی قربانی."
      : "Book 30 minutes or send a message to Ali Ghorbani.";
  const path = `/${locale}/contact`;
  return {
    title,
    description,
    alternates: {
      languages: localeAlternates("/contact"),
      canonical: path,
    },
    openGraph: pageOpenGraph({ locale, title, description, path }),
    twitter: pageTwitter({ title, description }),
  };
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const query = await searchParams;
  const privacyOpen = query.privacy !== undefined;
  const siteKey = serverEnv.turnstileSiteKey();

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          {
            name: locale === "fa" ? "خانه" : "Home",
            path: `/${locale}`,
          },
          {
            name: locale === "fa" ? "تماس" : "Contact",
            path: `/${locale}/contact`,
          },
        ])}
      />
      <ContactPin 
        locale={locale} 
        siteKey={siteKey ?? undefined} 
        privacyOpen={privacyOpen} 
      />
    </>
  );
}
