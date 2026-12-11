/**
 * Load CV and services data from pre-compiled static data.
 * No runtime API calls, no filesystem access - everything is static.
 */

import type { Locale } from "@/i18n/config";
import { cvData, servicesData } from "./static-data";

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

export type ExperienceEntry = {
  id: number;
  company: string;
  companyUrl: string | null;
  website: string | null;
  relatedCompany: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  current: boolean;
  tech: string[];
  title: string | null;
  summary: string | null;
  highlights: string[];
};

export type ServiceOffering = {
  id: number;
  key: string;
  sort: number;
  ctaType: "contact" | "calendly" | "both";
  title: string;
  summary: string | null;
  bullets: string[];
};

export type ServiceCategoryGroup = {
  id: number;
  key: string;
  sort: number;
  title: string;
  description: string | null;
  services: ServiceOffering[];
};

// No runtime file loading - data is pre-compiled at build time

/**
 * Get experience timeline from cv.yaml
 */
export function getExperienceTimeline(
  locale: Locale,
  limit = 50,
): ExperienceEntry[] {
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
      title: entry.title?.[locale] ?? entry.title?.en ?? null,
      summary: entry.summary?.[locale] ?? entry.summary?.en ?? null,
      highlights: (entry.highlights || [])
        .map((h) => h[locale] ?? h.en)
        .filter((s): s is string => Boolean(s)),
    }));
}

/**
 * Get services catalog from content/services.yaml
 */
export function getServicesCatalog(locale: Locale): ServiceCategoryGroup[] {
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
}

export type ProjectEntry = {
  id: number;
  name: string;
  url: string | null;
  startDate: string | null;
  endDate: string | null;
  current: boolean;
  summary: string | null;
  tech: string[];
};

type ProjectData = {
  projects?: Array<{
    name: string;
    start_date?: string | null;
    end_date?: string | null;
    current?: boolean;
    url?: string | null;
    summary?: { en?: string; fa?: string };
    tech?: string[];
  }>;
};

/**
 * Get featured projects from cv.yaml
 */
export function getFeaturedProjects(
  locale: Locale,
  limit = 3,
): ProjectEntry[] {
  const data = cvData as unknown as ProjectData;

  return (data.projects || [])
    .slice(0, limit)
    .map((project, index) => ({
      id: index + 1,
      name: project.name,
      url: project.url ?? null,
      startDate: project.start_date ?? null,
      endDate: project.end_date ?? null,
      current: Boolean(project.current),
      summary: project.summary?.[locale] ?? project.summary?.en ?? null,
      tech: project.tech ?? [],
    }));
}
