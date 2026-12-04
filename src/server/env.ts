import { PRODUCTION_HOST } from "@/config/site";

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

export { PRODUCTION_HOST };

/** Server-only env. Never import from Client Components. */
export const serverEnv = {
  /** Optional - Turnstile for contact form (gracefully degrades if missing). */
  turnstileSiteKey: () => process.env.TURNSTILE_SITE_KEY?.trim() || null,
  turnstileSecret: () =>
    process.env.TURNSTILE_SECRET?.trim() ||
    process.env.TURNSTILE_SECRET_KEY?.trim() ||
    null,
  /** Optional — production Telegram notify only. */
  telegramBotToken: () => process.env.TELEGRAM_BOT_TOKEN?.trim() || null,
  telegramChatId: () => process.env.TELEGRAM_CHAT_ID?.trim() || null,
  isPreviewHost: (host: string | null) =>
    Boolean(host?.includes("preview.qrbni.dev")),
  isProductionHost: (host: string | null | undefined) => {
    if (!host) return false;
    const h = host.split(":")[0]?.toLowerCase() ?? "";
    return h === PRODUCTION_HOST;
  },
};
