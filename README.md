# qrbni.dev

**Ali Ghorbani's personal site** — CV, services, blog, and contact.

Public site for Ali Ghorbani showcasing 12+ years of full-stack experience, outcome-led services, and technical writing. Built for fast, cacheable delivery with bilingual support (EN/FA, RTL) and a resilient architecture that works even when the CMS is unavailable.

**Live:** [qrbni.dev](https://qrbni.dev) (apex) · [preview.qrbni.dev](https://preview.qrbni.dev)

## Stack

- **Framework:** [Next.js 16](https://nextjs.org/) App Router (React 19, Server Components, SSG/ISR)
- **UI:** Tailwind CSS 4, Pragmatic Atomic Design, "Redline Pin-up" design system (by Impeccable)
- **CMS:** [NocoDB](https://nocodb.com/) via REST API (server-only)
- **API Client:** [Hey API](https://heyapi.dev/) OpenAPI TypeScript SDK (committed, generated locally)
- **Host:** [Cloudflare Workers](https://workers.cloudflare.com/) via [OpenNext](https://opennext.js.org/cloudflare)
- **i18n:** `/en` (English) + `/fa` (Persian, RTL); `/` → `/en`
- **Cache:** Cloudflare KV for Next.js incremental cache (ISR, `unstable_cache`, `revalidateTag`)
- **Turnstile:** Cloudflare Turnstile protects contact form
- **Analytics:** Simple Analytics (privacy-first, no cookies)
- **Package Manager:** npm
- **Node:** 22 (see `.nvmrc`)

## Architecture

### Data flow

```
┌─────────────────┐     Server Components     ┌──────────────────┐
│  Next.js Pages  │ ───────────────────────►  │  NocoDB REST API │
│  (Workers)      │   Hey API SDK + xc-token  │  (read-only)     │
│                 │ ◄─────────────────────────┤                  │
│  /api/contact   │                           └──────────────────┘
│  /api/revalidate│
└────────┬────────┘                           ┌──────────────────┐
         │  On CMS error or 403 quota         │  Fallback yaml   │
         └────────────────────────────────────► cv.yaml          │
                                              │  services.yaml   │
                                              └──────────────────┘
```

**Read path:** Pages fetch from NocoDB via the Hey API SDK (`src/server/nocodb.ts`), cached with `unstable_cache` (900s revalidate + tags). When NocoDB is unavailable or over quota (403 `ERR_PLAN_LIMIT_EXCEEDED`), the system **falls back to committed yaml files** (`cv.yaml`, `content/services.yaml`) so pages never render blank.

**Write path (public):** Contact form → Turnstile verification → Route Handler (`/api/contact`) → NocoDB insert. Production (`qrbni.dev`) also sends Telegram notifications.

**Revalidate (production only):** NocoDB webhooks → `POST /api/revalidate` (Bearer `REVALIDATE_SECRET`) → `revalidateTag` / `revalidatePath`. Preview has no webhooks; CMS staleness is acceptable there.

### Cache strategy

- **Build:** Static generation (`generateStaticParams`) for known routes
- **Runtime:** `unstable_cache` with 15-minute revalidate (backup) + on-demand via webhooks (production)
- **Incremental cache (optional):** Cloudflare KV (`CACHE` binding) improves performance but is not required
- **Fallback:** Committed yaml files ensure resilience when NocoDB is down or over quota
- **Without KV:** Pages still work with 15-minute revalidation and yaml fallback; KV is a performance optimization

## Local Development

### Prerequisites

- **Node.js 22** (use `nvm`: `nvm use`)
- **npm**
- NocoDB account + base (or use fallback yaml only for read-only dev)

### Setup

1. **Clone & install:**

   ```bash
   git clone https://github.com/alidplus/qrbni.git
   cd qrbni
   nvm use
   npm install
   ```

2. **Environment variables** (`.env.local`):

   Required for full CMS integration:

   ```
   NOCODB_BASE_URL=https://app.nocodb.com
   NOCODB_API_TOKEN=<your-nocodb-token>
   ```

   Optional (contact form, production only):

   ```
   TURNSTILE_SITE_KEY=<site-key>
   TURNSTILE_SECRET=<secret-key>
   REVALIDATE_SECRET=<self-generated-hex>
   TELEGRAM_BOT_TOKEN=<token>
   TELEGRAM_CHAT_ID=<chat-id>
   ```

   **Never commit secrets.** The site works in read-only mode with just the yaml files if NocoDB env vars are missing.

3. **Run dev server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) (redirects to `/en`).

### Content Management

**Primary:** Edit content in NocoDB (tables under base `CV`).

**Fallback / sync:** Authoritative copy lives in `cv.yaml` and `content/services.yaml`. Sync local changes to NocoDB:

```bash
npm run nocodb:sync-content
```

This reads yaml files and updates NocoDB rows via the MCP or REST API (requires `NOCODB_API_TOKEN`).

**SDK regeneration** (after NocoDB schema changes):

```bash
npm run nocodb:sdk
```

This fetches the base OpenAPI spec and regenerates `src/generated/nocodb/`. Commit the generated SDK.

**Bootstrap schema** (first-time NocoDB setup):

```bash
npm run nocodb:schema
```

Creates tables from scratch. **Destructive** — only run on a fresh base.

## Deploy

### Preview (from `main`)

Every push to `main` triggers GitHub Actions → builds with OpenNext → deploys to `preview.qrbni.dev` (Worker `qrbni-preview`).

```bash
# Or deploy manually:
npm run deploy:preview
```

Preview is **SEO-off** (noindex, nofollow, no sitemaps).

### Production (from git tags)

Production deploys **only** from git tags matching `v*` (e.g. `v0.1.11`):

1. Tag a release:

   ```bash
   git tag v0.1.11
   git push origin v0.1.11
   ```

2. GitHub Actions builds and deploys to `qrbni.dev` (Worker `qrbni`, `--env production`).

```bash
# Or deploy manually:
npm run deploy:production
```

Production has full SEO, Telegram notifications, and revalidate webhooks configured.

### Required GitHub Secrets

Configure these in **GitHub Settings → Secrets and variables → Actions**:

**Secrets:**

- `CLOUDFLARE_API_TOKEN` (Workers deploy + account permissions)
- `CLOUDFLARE_ACCOUNT_ID`
- `NOCODB_API_TOKEN`
- `TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET`
- `REVALIDATE_SECRET` (self-generated: `openssl rand -hex 32`)
- `TELEGRAM_BOT_TOKEN` (production Worker only)
- `TELEGRAM_CHAT_ID` (production Worker only)

**Variables:**

- `NOCODB_BASE_URL` (defaults to `https://app.nocodb.com` if omitted)

### CMS Source Control

The site can operate in **two modes** to manage NocoDB API quota (Free plan: 1,000 calls/month):

#### 1. Auto-detect (default)
- Uses NocoDB when `NOCODB_API_TOKEN` is set
- Falls back to yaml files when token is missing or NocoDB returns errors (403 quota, 429 throttle, network failures)
- **CI builds automatically skip NocoDB** when `SKIP_NOCODB_IN_BUILD=1` is set (saves ~200+ API calls per build)

#### 2. Force yaml-only mode
Set `CMS_SOURCE=yaml` to skip NocoDB entirely and always use committed yaml files:
```bash
CMS_SOURCE=yaml npm run build
```

**Benefits of yaml fallback:**
- Zero API calls during builds (saves quota)
- Faster builds (no network round-trips)
- Works offline
- Pages never show empty state when NocoDB is over quota

### Required Cloudflare Resources

Create these in your Cloudflare account:

**KV Namespaces (optional performance optimization)**:

The site works without KV. To enable the incremental cache:

```bash
wrangler kv namespace create CACHE --preview
wrangler kv namespace create CACHE --env production
```

Then uncomment the `kv_namespaces` blocks in `wrangler.jsonc` and replace placeholder IDs with actual namespace IDs.

**Workers + Custom Domains:**

- Preview: `qrbni-preview` → `preview.qrbni.dev`
- Production: `qrbni` → `qrbni.dev`

Workers are created automatically on first deploy. Custom domains are declared in `wrangler.jsonc`; first attach requires the DNS zone to exist in the same Cloudflare account.

**www redirect:**

The site uses apex-only (`qrbni.dev`). To redirect `www.qrbni.dev` → `qrbni.dev`, configure this in **Cloudflare Dashboard → DNS/Page Rules**, NOT in this repo.

**Turnstile widget:**

One widget already exists. Do NOT create another. Site key is in secrets; secret key is `TURNSTILE_SECRET`.

**Simple Analytics:**

Already configured; no additional Cloudflare setup needed.

## Scripts

- `npm run dev` — Next.js dev server (port 3000)
- `npm run build` — Next.js production build
- `npm run lint` — ESLint
- `npm run preview` — OpenNext build + local Cloudflare preview
- `npm run deploy:preview` — Deploy to preview Worker
- `npm run deploy:production` — Deploy to production Worker
- `npm run codegen` — Regenerate Hey API client from OpenAPI spec
- `npm run nocodb:schema` — Bootstrap NocoDB schema (destructive)
- `npm run nocodb:seed` — Seed NocoDB from yaml (requires tables to exist)
- `npm run nocodb:sync-content` — Sync yaml → NocoDB (updates existing rows)
- `npm run nocodb:openapi` — Fetch NocoDB base OpenAPI spec
- `npm run nocodb:sdk` — Fetch OpenAPI + regenerate SDK
- `npm run nocodb:webhooks` — Configure production revalidate webhooks
- `npm run seo:smoke` — Smoke-test SEO metadata locally

## Project Structure

```
qrbni/
├── src/
│   ├── app/[locale]/          # Next.js App Router pages (EN/FA)
│   ├── domains/               # DDD-style domain modules
│   │   ├── cv/                # Profile, experience, education
│   │   ├── services/          # Service catalog
│   │   ├── blog/              # Posts, tags, categories
│   │   ├── contact/           # Contact form
│   │   └── settings/          # Site-wide flags
│   ├── server/                # Server-only utilities (CMS, NocoDB SDK, SEO, fallback)
│   ├── ui/                    # Atomic Design components
│   │   ├── atoms/             # Redline Pin-up primitives
│   │   ├── molecules/         # Composed UI elements
│   │   ├── organisms/         # Header, footer, complex blocks
│   │   └── templates/         # Full-page layouts
│   ├── i18n/                  # Locale config + routing
│   └── generated/             # Hey API client (committed, don't edit)
├── public/                    # Static assets (images, CV PDF, favicon)
├── content/                   # Fallback yaml (services.yaml)
├── cv.yaml                    # Fallback CV data (synced with NocoDB)
├── scripts/                   # NocoDB bootstrap, seed, sync, webhooks
├── wrangler.jsonc             # Cloudflare Workers + KV bindings
├── open-next.config.ts        # OpenNext Cloudflare config (KV cache)
├── .github/workflows/         # CI/CD (deploy.yml)
└── README.md                  # This file
```

## Domains (DDD)

Code is organized by **bounded context**:

- **cv** — Profile, experience, highlights, projects, education, skills
- **services** — Service categories, offerings, CTAs
- **blog** — Posts (Markdown body), tags, categories, related posts
- **contact** — Public contact form, Turnstile, NocoDB persistence
- **settings** — Feature flags (blog, services, maintenance, indexing, FA locale)

Cross-domain imports go through public APIs (`domains/<x>/index.ts`).

## SEO & Accessibility

- **Metadata API** per locale (title, description, OG, Twitter)
- **hreflang** alternates (EN ↔ FA where equivalent pages exist)
- **Canonical URLs** per locale
- **Sitemap + robots.txt** (honors `indexing_enabled` flag + preview overrides)
- **JSON-LD:** Person, WebSite, ProfilePage, ProfessionalService, BlogPosting, BreadcrumbList
- **WCAG 2.2 AA:** Semantic HTML, skip-to-content, keyboard navigation, contrast, RTL support

Preview (`preview.qrbni.dev`) is **fully SEO-off** (noindex, nofollow).

## Design System

**Redline Pin-up** — Impeccable-designed craft aesthetic with pinned sheets, drafting-table artifacts, and registration marks. See `PRODUCT.md` and `DESIGN.md` for full guidelines. Engineering agents implement; Impeccable owns visual direction.

## Agents

This repo is **agent-friendly**:

- Read `docs/ARCHITECTURE.md` before meaningful work
- Cursor rules: `.cursor/rules/`
- Conventional Commits: `feat|fix|chore(scope): message`
- Auto-commit after coherent units
- Parallel work on `feat/*` branches → PR to `main`
- NocoDB schema changes → `npm run nocodb:sdk` → commit SDK

## Contributing

This is a personal site. External contributions are not expected, but bug reports and suggestions are welcome via [GitHub Issues](https://github.com/alidplus/qrbni/issues).

## License

Proprietary. All rights reserved. Code and content © 2026 Ali Ghorbani.

## Contact

- **Email:** ali.ghorbani.tr@gmail.com
- **Phone:** +98 914 325 2762
- **Meeting:** [calendly.com/alighorbani/30min](https://calendly.com/alighorbani/30min)
- **GitHub:** [github.com/alidplus](https://github.com/alidplus)
- **LinkedIn:** [linkedin.com/in/ali-ghorbani-web](https://linkedin.com/in/ali-ghorbani-web)
- **Site:** [qrbni.dev](https://qrbni.dev)
