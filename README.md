# qrbni.dev

**Ali Ghorbani's personal site** — CV, services, blog, and contact.

Public site showcasing 12+ years of full-stack experience, outcome-led services, and technical writing. Built for fast, static delivery with bilingual support (EN/FA, RTL) and 100% file-based content.

**Live:** [qrbni.dev](https://qrbni.dev) (apex) · [preview.qrbni.dev](https://preview.qrbni.dev)

## Stack

- **Framework:** [Next.js 16](https://nextjs.org/) App Router (React 19, Server Components, Static Generation)
- **Content:** File-based (`cv.yaml`, `services.yaml`, MDX blog)
- **UI:** Tailwind CSS 4, Pragmatic Atomic Design, "Redline Pin-up" design system (by Impeccable)
- **Host:** [Cloudflare Workers](https://workers.cloudflare.com/) via [OpenNext](https://opennext.js.org/cloudflare)
- **i18n:** `/en` (English) + `/fa` (Persian, RTL); `/` → `/en`
- **Blog:** MDX with frontmatter, RSS feed
- **Turnstile:** Cloudflare Turnstile protects contact form
- **Analytics:** Simple Analytics (privacy-first, no cookies)
- **Package Manager:** npm
- **Node:** 22 (see `.nvmrc`)

## Architecture

### Data Flow

```
┌─────────────────┐    Build Time (Static)     ┌──────────────────┐
│  Next.js Pages  │ ───────────────────────►   │  cv.yaml         │
│  (Workers)      │   Pre-compiled at build     │  services.yaml   │
│                 │ ◄─────────────────────────  │  blog/*.mdx      │
└────────┬────────┘                             └──────────────────┘
         │
         │  Zero runtime API calls
         │  Everything static
         ▼
    Cloudflare Workers
    (Instant global delivery)
```

**Content sources:**
- **CV/Experience**: `cv.yaml` → pre-compiled to `src/lib/static-data.ts` at build time
- **Services**: `content/services.yaml` → pre-compiled at build time
- **Blog**: `content/blog/{en,fa}/*.mdx` → parsed with frontmatter, statically generated

**Write path (public):** Contact form → Turnstile verification → Route Handler (`/api/contact`) → Console log (production: Telegram notification)

### Build Process

1. `generate-static-data.mjs` reads yaml files, outputs `src/lib/static-data.ts`
2. Next.js compiles pages with pre-loaded data
3. OpenNext bundles for Cloudflare Workers
4. All content is static — zero runtime API calls

## Local Development

### Prerequisites

- **Node.js 22** (use `nvm`: `nvm use`)
- **npm**

### Setup

1. **Clone & install:**

   ```bash
   git clone https://github.com/alidplus/qrbni.git
   cd qrbni
   nvm use
   npm install
   ```

2. **Environment variables** (`.env.local`):

   Optional (contact form, production only):

   ```
   TURNSTILE_SITE_KEY=<site-key>
   TURNSTILE_SECRET=<secret-key>
   TELEGRAM_BOT_TOKEN=<token>
   TELEGRAM_CHAT_ID=<chat-id>
   ```

   **Never commit secrets.** The site works without these (Turnstile + Telegram are production-only).

3. **Run dev server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) (redirects to `/en`).

### Content Management

**CV/Experience**: Edit `cv.yaml` and commit. Build will pre-compile it.

**Services**: Edit `content/services.yaml` and commit.

**Blog**: Add/edit MDX files in `content/blog/{en,fa}/`:

```markdown
---
title: "Post Title"
slug: "post-slug"
date: "2026-12-04"
description: "SEO description"
tags: ["tech", "tutorial"]
draft: false
---

# Your Content

MDX supports **markdown** and JSX components.
```

**Preview changes:** Commit to `main` → deploys to `preview.qrbni.dev`

**Publish to production:** Tag with `v*` → deploys to `qrbni.dev`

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

2. GitHub Actions workflow triggers on tags
3. Deploys to `qrbni.dev` (Worker `qrbni`, `--env production`)

**Rollback:** Delete the tag, push an older tag.

### Required GitHub Secrets

Configure these in **GitHub Settings → Secrets and variables → Actions**:

**Secrets:**

- `CLOUDFLARE_API_TOKEN` (Workers deploy + account permissions)
- `CLOUDFLARE_ACCOUNT_ID`
- `TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET`
- `TELEGRAM_BOT_TOKEN` (production Worker only)
- `TELEGRAM_CHAT_ID` (production Worker only)

### Required Cloudflare Resources

Create these in your Cloudflare account:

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

## Blog Publishing

**To publish a blog post:**

1. Create `content/blog/{locale}/my-post.mdx`:

   ```markdown
   ---
   title: "My Post Title"
   slug: "my-post"
   date: "2026-12-04"
   description: "Post description"
   tags: ["tech"]
   draft: false
   ---

   # Content

   Your **MDX** content here.
   ```

2. Commit to `main` → `preview.qrbni.dev`
3. Tag `v*` → `qrbni.dev`

**Draft posts**: Set `draft: true` — visible in preview, excluded from production.

**RSS feed**: Available at `/[locale]/blog/rss.xml`

## Scripts

- `npm run dev` — Next.js dev server (port 3000)
- `npm run build` — Production build (generates static-data.ts, builds Next.js, bundles OpenNext)
- `npm run generate-static-data` — Pre-compile yaml → TypeScript (runs automatically during build)
- `npm run preview` — Local Cloudflare Workers preview (requires build first)
- `npm run deploy` — Deploy preview to Cloudflare
- `npm run deploy:production` — Deploy production (or use git tags)
- `npm run lint` — ESLint
- `npm run cf-typegen` — Generate Cloudflare Worker types
- `npm run seo:smoke` — Smoke test SEO/meta tags

## Project Structure

```
qrbni/
├── src/
│   ├── app/              # Next.js App Router pages
│   ├── ui/               # UI components (Atomic Design)
│   ├── lib/              # Utilities (yaml-data, mdx, static-data)
│   ├── domains/          # Domain logic (contact)
│   ├── server/           # Server-only code
│   └── i18n/             # Localization
├── content/
│   ├── blog/
│   │   ├── en/           # English MDX posts
│   │   └── fa/           # Persian MDX posts
│   └── services.yaml     # Services catalog
├── cv.yaml               # CV/experience data
├── public/               # Static assets
├── scripts/              # Build/utility scripts
├── wrangler.jsonc        # Cloudflare Workers config
└── .github/workflows/    # CI/CD (deploy.yml)
```

## Contributing

This is Ali Ghorbani's personal site. External contributions are not expected.

For questions: [hello@qrbni.dev](mailto:hello@qrbni.dev)

## License

Proprietary. All rights reserved.
