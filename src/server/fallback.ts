/**
 * Fallback data loader — reads from pre-compiled fallback-data.ts (generated
 * from cv.yaml and services.yaml at build time) when NocoDB is unavailable or
 * over quota.
 *
 * This ensures pages never render blank even when the CMS is down.
 * Workers don't have fs access, so yaml is compiled to JSON at build time.
 */

import type { Locale } from "@/i18n/config";
import type { ExperienceEntry } from "@/domains/cv";
import { cvData, servicesData } from "./fallback-data";

type CvData = {
  basics: {
    name: string;
    headline: { en: string; fa: string };
    summary: { en: string; fa: string };
  };
  experience: Array<{
    company: string;
    company_url?: string | null;
    website?: string | null;
    related_company?: string | null;
    location?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    current?: boolean;
    tech?: string[];
    title?: { en?: string | null; fa?: string | null };
    summary?: { en?: string; fa?: string };
    highlights?: Array<{ en?: string; fa?: string }>;
  }>;
};

type ServicesData = {
  categories: Array<{
    key: string;
    sort: number;
    title: { en: string; fa: string };
    description: { en: string; fa: string };
    services: Array<{
      key: string;
      title: { en: string; fa: string };
      summary: { en: string; fa: string };
      bullets?: { en?: string[]; fa?: string[] };
    }>;
  }>;
};

// No need for runtime file loading - data is pre-compiled at build time

/**
 * Fallback experience timeline from cv.yaml
 */
export function getFallbackExperience(
  locale: Locale,
  limit = 50,
): ExperienceEntry[] {
  try {
    const data = cvData as unknown as CvData;

    return (data.experience || [])
      .slice(0, limit)
      .map((entry, index) => ({
        id: index + 1,
        company: entry.company,
        companyUrl: entry.company_url ?? null,
        website: entry.website ?? null,
        relatedCompany: entry.related_company ?? null,
        location: entry.location ?? null,
        startDate: entry.start_date ?? null,
        endDate: entry.end_date ?? null,
        current: Boolean(entry.current),
        tech: entry.tech ?? [],
        title:
          entry.title?.[locale] ??
          entry.title?.en ??
          null,
        summary:
          entry.summary?.[locale] ??
          entry.summary?.en ??
          null,
        highlights: (entry.highlights || [])
          .map((h) => h[locale] ?? h.en)
          .filter((s): s is string => Boolean(s)),
      }));
  } catch (error) {
    console.error("[fallback] Failed to load cv.yaml", error);
    return [];
  }
}

/**
 * Fallback services catalog from content/services.yaml
 */
export function getFallbackServices(locale: Locale) {
  try {
    const data = servicesData as unknown as ServicesData;

    return (data.categories || []).map((cat, catIndex) => ({
      id: catIndex + 1,
      key: cat.key,
      sort: cat.sort,
      title: cat.title[locale] ?? cat.title.en,
      description: cat.description[locale] ?? cat.description.en,
      services: (cat.services || []).map((svc, svcIndex) => ({
        id: catIndex * 100 + svcIndex + 1,
        key: svc.key,
        sort: svcIndex + 1,
        ctaType: "both" as const,
        title: svc.title[locale] ?? svc.title.en,
        summary: svc.summary[locale] ?? svc.summary.en,
        bullets: svc.bullets?.[locale] ?? svc.bullets?.en ?? [],
      })),
    }));
  } catch (error) {
    console.error("[fallback] Failed to load services.yaml", error);
    return [];
  }
}
