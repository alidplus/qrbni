/**
 * Load CV and services data directly from yaml files (build-time only).
 * No runtime API calls - everything is static.
 */

import fs from "fs";
import path from "path";
import { load as yamlLoad } from "js-yaml";
import type { Locale } from "@/i18n/config";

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

let cvDataCache: CvData | null = null;
let servicesDataCache: ServicesData | null = null;

function loadCvYaml(): CvData {
  if (cvDataCache) return cvDataCache;

  const cvPath = path.join(process.cwd(), "cv.yaml");
  const content = fs.readFileSync(cvPath, "utf8");
  cvDataCache = yamlLoad(content) as CvData;
  return cvDataCache;
}

function loadServicesYaml(): ServicesData {
  if (servicesDataCache) return servicesDataCache;

  const servicesPath = path.join(process.cwd(), "content", "services.yaml");
  const content = fs.readFileSync(servicesPath, "utf8");
  servicesDataCache = yamlLoad(content) as ServicesData;
  return servicesDataCache;
}

/**
 * Get experience timeline from cv.yaml
 */
export function getExperienceTimeline(
  locale: Locale,
  limit = 50,
): ExperienceEntry[] {
  const data = loadCvYaml();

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
  const data = loadServicesYaml();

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
