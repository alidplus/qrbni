/**
 * CMS source configuration - controls whether to use NocoDB or yaml fallback.
 *
 * Uses yaml when:
 * - CMS_SOURCE=yaml env is set
 * - Building in CI (SKIP_NOCODB_IN_BUILD=1 or CI=true with no token)
 * - NocoDB token is missing
 *
 * This drastically reduces NocoDB API calls to stay under free plan 1,000/month quota.
 */

/**
 * Determine if we should use yaml fallback instead of NocoDB.
 */
export function shouldUseYamlFallback(): boolean {
  // Explicit override to yaml
  if (process.env.CMS_SOURCE === "yaml") {
    return true;
  }

  // Skip NocoDB during build if explicitly disabled or token missing
  if (process.env.SKIP_NOCODB_IN_BUILD === "1") {
    return true;
  }

  // CI environment without token - use yaml
  if (process.env.CI === "true" && !process.env.NOCODB_API_TOKEN) {
    return true;
  }

  // No token available - must use yaml
  if (!process.env.NOCODB_API_TOKEN) {
    return true;
  }

  // Default: try NocoDB (will fall back on error)
  return false;
}

/**
 * Check if NocoDB is available (token exists and not in yaml-only mode).
 */
export function isNocoDBAvailable(): boolean {
  return !shouldUseYamlFallback() && Boolean(process.env.NOCODB_API_TOKEN);
}
