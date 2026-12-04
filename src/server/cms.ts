/**
 * Soft-load CMS data for public pages with smart fallback.
 * When NocoDB fails (quota exceeded, network error, etc), falls back to
 * committed cv.yaml / services.yaml so pages never render blank.
 *
 * Logs failures and fallback usage for observability.
 */
export async function loadCms<T>(
  label: string,
  load: () => Promise<T>,
  fallback: T,
  useFallbackCallback?: () => T,
): Promise<T> {
  try {
    const data = await load();
    if (
      (Array.isArray(data) && data.length === 0) ||
      data === null ||
      data === undefined
    ) {
      console.warn(`[cms] ${label}: empty result from NocoDB`);
      if (useFallbackCallback) {
        console.info(`[cms] ${label}: using yaml fallback`);
        return useFallbackCallback();
      }
    }
    return data;
  } catch (error) {
    console.error(`[cms] ${label} failed`, error);
    if (useFallbackCallback) {
      console.info(`[cms] ${label}: using yaml fallback after error`);
      return useFallbackCallback();
    }
    return fallback;
  }
}
