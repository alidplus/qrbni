import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * OpenNext ISR cache configuration for Cloudflare Workers.
 *
 * The incremental cache (unstable_cache, revalidateTag) uses the CACHE KV binding
 * declared in wrangler.jsonc. OpenNext auto-detects the binding at runtime.
 *
 * Ali must create KV namespaces and update wrangler.jsonc with actual IDs:
 *   wrangler kv:namespace create CACHE --preview
 *   wrangler kv:namespace create CACHE --env production
 */
export default defineCloudflareConfig();
