/**
 * Upsert bilingual CV + services content from cv.yaml / content/services.yaml
 * into an already-seeded NocoDB base (update EN, create missing FA).
 *
 * Usage:
 *   set -a && source .env.local && set +a && npm run nocodb:sync-content
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load as loadYaml } from "js-yaml";
import {
  bulletsMarkdown,
  highlightBodies,
  pickLabel,
  pickLocale,
} from "./locale-helpers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const BASE_URL = (process.env.NOCODB_BASE_URL || "https://app.nocodb.com").replace(
  /\/$/,
  "",
);
const TOKEN = process.env.NOCODB_API_TOKEN;
const ids = JSON.parse(
  fs.readFileSync(path.join(__dirname, ".table-ids.json"), "utf8"),
).tables;

if (!TOKEN) {
  console.error("NOCODB_API_TOKEN missing");
  process.exit(1);
}

let retryCount = 0;
const MAX_RETRIES = 3;

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function api(method, pathname, body) {
  const res = await fetch(`${BASE_URL}${pathname}`, {
    method,
    headers: {
      "xc-token": TOKEN,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const error = new Error(
      `${method} ${pathname} → ${res.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`,
    );
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

async function apiWithRetry(method, pathname, body) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await api(method, pathname, body);
    } catch (err) {
      const isThrottle = err.status === 429 || (err.data && 
        (err.data.message?.includes("ThrottlerException") || 
         err.data.message?.includes("Too Many Requests")));
      const isQuota = err.status === 403 && err.data?.message?.includes("PLAN_LIMIT");
      
      if ((isThrottle || isQuota) && attempt < MAX_RETRIES) {
        const backoff = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        console.warn(`⚠ NocoDB ${isQuota ? 'quota limit' : 'throttle'} hit, retrying in ${backoff}ms (attempt ${attempt + 1}/${MAX_RETRIES})...`);
        retryCount++;
        await sleep(backoff);
        continue;
      }
      throw err;
    }
  }
}

async function listAll(tableTitle) {
  const tableId = ids[tableTitle];
  const out = [];
  let offset = 0;
  for (;;) {
    const data = await apiWithRetry(
      "GET",
      `/api/v2/tables/${tableId}/records?limit=200&offset=${offset}`,
    );
    const list = data?.list ?? [];
    out.push(...list);
    const page = data?.pageInfo;
    if (!page?.isLastPage && list.length) {
      offset += list.length;
      continue;
    }
    break;
  }
  return out;
}

async function createRows(tableTitle, records) {
  if (!records.length) return [];
  const tableId = ids[tableTitle];
  const created = await apiWithRetry("POST", `/api/v2/tables/${tableId}/records`, records);
  const list = Array.isArray(created) ? created : [created];
  console.log(`+ ${tableTitle}: ${list.length}`);
  return list;
}

async function updateRows(tableTitle, records) {
  if (!records.length) return [];
  const tableId = ids[tableTitle];
  // NocoDB v2 update expects Id on each record
  const updated = await apiWithRetry("PATCH", `/api/v2/tables/${tableId}/records`, records);
  const list = Array.isArray(updated) ? updated : [updated];
  console.log(`~ ${tableTitle}: ${list.length}`);
  return list;
}

function findLocaleRow(rows, foreignKey, foreignId, locale) {
  return rows.find(
    (r) => Number(r[foreignKey]) === Number(foreignId) && r.Locale === locale,
  );
}

const cv = loadYaml(fs.readFileSync(path.join(ROOT, "cv.yaml"), "utf8"));
const servicesDoc = loadYaml(
  fs.readFileSync(path.join(ROOT, "content/services.yaml"), "utf8"),
);

// Wrap main sync logic to handle NocoDB errors gracefully
async function syncContent() {
  const profiles = await listAll("Profile");
const profile = profiles[0];
if (!profile?.Id) throw new Error("No Profile row — run seed first");
const profileId = profile.Id;

// Profile Locale
{
  const rows = await listAll("ProfileLocale");
  const patch = [];
  const create = [];
  for (const locale of ["en", "fa"]) {
    const payload = {
      ProfileId: profileId,
      Locale: locale,
      Headline: pickLocale(cv.basics.headline, locale),
      Summary: pickLocale(cv.basics.summary, locale),
      Label: pickLabel(cv.basics.label, locale),
    };
    const existing = findLocaleRow(rows, "ProfileId", profileId, locale);
    if (existing) patch.push({ Id: existing.Id, ...payload });
    else create.push(payload);
  }
  await updateRows("ProfileLocale", patch);
  await createRows("ProfileLocale", create);
}

// Experience + locales + highlights (match by Sort order)
{
  const experiences = (await listAll("Experience")).sort(
    (a, b) => (a.Sort ?? 0) - (b.Sort ?? 0),
  );
  const localeRows = await listAll("ExperienceLocale");
  const highlightRows = await listAll("ExperienceHighlight");
  const yamlExps = cv.experience || [];

  if (experiences.length !== yamlExps.length) {
    console.warn(
      `Experience count mismatch: NocoDB ${experiences.length} vs cv.yaml ${yamlExps.length}. Matching by Sort index.`,
    );
  }

  const localePatch = [];
  const localeCreate = [];
  const highlightCreate = [];
  const highlightPatch = [];
  const highlightDeleteIds = [];

  for (let i = 0; i < Math.min(experiences.length, yamlExps.length); i++) {
    const expRow = experiences[i];
    const exp = yamlExps[i];
    const experienceId = expRow.Id;

    for (const locale of ["en", "fa"]) {
      const payload = {
        ExperienceId: experienceId,
        Locale: locale,
        Title: pickLocale(exp.title, locale) || (locale === "en" ? "Role" : "نقش"),
        Summary: pickLocale(exp.summary, locale),
      };
      const existing = findLocaleRow(localeRows, "ExperienceId", experienceId, locale);
      if (existing) localePatch.push({ Id: existing.Id, ...payload });
      else localeCreate.push(payload);
    }

    // Replace highlights per locale: update in sort order, create extras, delete surplus
    for (const locale of ["en", "fa"]) {
      const desired = highlightBodies(exp.highlights || [], locale);
      const existing = highlightRows
        .filter(
          (h) =>
            Number(h.ExperienceId) === Number(experienceId) && h.Locale === locale,
        )
        .sort((a, b) => (a.Sort ?? 0) - (b.Sort ?? 0));

      const n = Math.max(desired.length, existing.length);
      for (let j = 0; j < n; j++) {
        const want = desired[j];
        const have = existing[j];
        if (want && have) {
          highlightPatch.push({
            Id: have.Id,
            ExperienceId: experienceId,
            Locale: locale,
            Body: want.body,
            Sort: want.sort,
          });
        } else if (want && !have) {
          highlightCreate.push({
            ExperienceId: experienceId,
            Locale: locale,
            Body: want.body,
            Sort: want.sort,
          });
        } else if (!want && have) {
          highlightDeleteIds.push(have.Id);
        }
      }
    }
  }

  await updateRows("ExperienceLocale", localePatch);
  await createRows("ExperienceLocale", localeCreate);
  await updateRows("ExperienceHighlight", highlightPatch);
  await createRows("ExperienceHighlight", highlightCreate);
  if (highlightDeleteIds.length) {
    await apiWithRetry("DELETE", `/api/v2/tables/${ids.ExperienceHighlight}/records`, {
      Id: highlightDeleteIds,
    });
    console.log(`- ExperienceHighlight: ${highlightDeleteIds.length}`);
  }
}

// Projects
{
  const projects = (await listAll("Project")).sort(
    (a, b) => (a.Sort ?? 0) - (b.Sort ?? 0),
  );
  const localeRows = await listAll("ProjectLocale");
  const yamlProjects = cv.projects || [];
  const patch = [];
  const create = [];
  for (let i = 0; i < Math.min(projects.length, yamlProjects.length); i++) {
    const row = projects[i];
    const project = yamlProjects[i];
    for (const locale of ["en", "fa"]) {
      const payload = {
        ProjectId: row.Id,
        Locale: locale,
        Summary: pickLocale(project.summary, locale),
      };
      const existing = findLocaleRow(localeRows, "ProjectId", row.Id, locale);
      if (existing) patch.push({ Id: existing.Id, ...payload });
      else create.push(payload);
    }
  }
  await updateRows("ProjectLocale", patch);
  await createRows("ProjectLocale", create);
}

// Education
{
  const education = (await listAll("Education")).sort(
    (a, b) => (a.Sort ?? 0) - (b.Sort ?? 0),
  );
  const localeRows = await listAll("EducationLocale");
  const yamlEdu = cv.education || [];
  const patch = [];
  const create = [];
  for (let i = 0; i < Math.min(education.length, yamlEdu.length); i++) {
    const row = education[i];
    const edu = yamlEdu[i];
    for (const locale of ["en", "fa"]) {
      const payload = {
        EducationId: row.Id,
        Locale: locale,
        Degree: pickLocale(edu.degree, locale),
        Field: pickLocale(edu.field, locale),
      };
      const existing = findLocaleRow(localeRows, "EducationId", row.Id, locale);
      if (existing) patch.push({ Id: existing.Id, ...payload });
      else create.push(payload);
    }
  }
  await updateRows("EducationLocale", patch);
  await createRows("EducationLocale", create);
}

// Services (match by Key)
{
  const categories = await listAll("ServiceCategory");
  const catLocales = await listAll("ServiceCategoryLocale");
  const services = await listAll("Service");
  const svcLocales = await listAll("ServiceLocale");
  const catPatch = [];
  const catCreate = [];
  const svcPatch = [];
  const svcCreate = [];

  for (const cat of servicesDoc.categories || []) {
    const catRow = categories.find((c) => c.Key === cat.key);
    if (!catRow) {
      console.warn(`Missing ServiceCategory Key=${cat.key}`);
      continue;
    }
    for (const locale of ["en", "fa"]) {
      const payload = {
        CategoryId: catRow.Id,
        Locale: locale,
        Title: pickLocale(cat.title, locale),
        Description: pickLocale(cat.description, locale),
      };
      const existing = findLocaleRow(catLocales, "CategoryId", catRow.Id, locale);
      if (existing) catPatch.push({ Id: existing.Id, ...payload });
      else catCreate.push(payload);
    }
    for (const svc of cat.services || []) {
      const svcRow = services.find((s) => s.Key === svc.key);
      if (!svcRow) {
        console.warn(`Missing Service Key=${svc.key}`);
        continue;
      }
      for (const locale of ["en", "fa"]) {
        const payload = {
          ServiceId: svcRow.Id,
          Locale: locale,
          Title: pickLocale(svc.title, locale),
          Summary: pickLocale(svc.summary, locale),
          BulletsMarkdown: bulletsMarkdown(svc.bullets, locale),
        };
        const existing = findLocaleRow(svcLocales, "ServiceId", svcRow.Id, locale);
        if (existing) svcPatch.push({ Id: existing.Id, ...payload });
        else svcCreate.push(payload);
      }
    }
  }

  await updateRows("ServiceCategoryLocale", catPatch);
  await createRows("ServiceCategoryLocale", catCreate);
  await updateRows("ServiceLocale", svcPatch);
  await createRows("ServiceLocale", svcCreate);
}

console.log("Content sync complete.");
}

// Run with error handling
try {
  await syncContent();
  if (retryCount > 0) {
    console.log(`\n✓ Sync completed with ${retryCount} throttle retries`);
  }
  process.exit(0);
} catch (err) {
  const isThrottle = err.status === 429 || (err.data && 
    (err.data.message?.includes("ThrottlerException") || 
     err.data.message?.includes("Too Many Requests")));
  const isQuota = err.status === 403 && err.data?.message?.includes("PLAN_LIMIT");
  
  if (isThrottle || isQuota) {
    console.error(`\n⚠ WARNING: NocoDB ${isQuota ? 'quota limit' : 'rate limit'} exceeded after ${MAX_RETRIES} retries.`);
    console.error(`Content sync incomplete. The site will use yaml fallback for missing data.`);
    console.error(`Error: ${err.message}`);
    // Non-fatal exit: warn but don't fail CI
    process.exit(0);
  } else {
    console.error(`\n✗ Sync failed:`, err.message);
    process.exit(1);
  }
}
