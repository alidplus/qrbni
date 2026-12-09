import { NextResponse } from "next/server";
import {
  formatTelemetryTelegram,
  hostFromRequest,
  isTelegramNotifyEnabled,
  notifyTelegram,
} from "@/server/telegram";
import { visitorCookieHeader, visitorFromRequest } from "@/server/visitor";

export const dynamic = "force-dynamic";

/**
 * Bot detection based on User-Agent patterns.
 * Covers common crawlers, bots, headless browsers, and monitoring tools.
 */
function isBotUserAgent(ua: string | null): boolean {
  if (!ua) return false;
  const lowerUA = ua.toLowerCase();
  
  const botPatterns = [
    // Search engine crawlers
    "googlebot", "bingbot", "yandexbot", "duckduckbot", "baiduspider",
    // Generic patterns
    "bot", "crawler", "spider", "scraper",
    // Headless browsers
    "headlesschrome", "phantomjs", "selenium",
    // Social media preview bots
    "telegrambot", "slackbot", "facebookexternalhit", "twitterbot", 
    "linkedinbot", "whatsapp", "discordbot",
    // Monitoring and tools
    "uptimerobot", "pingdom", "statuscake", "lighthouse",
    // HTTP libraries
    "curl", "wget", "python-requests", "axios", "okhttp",
    // Other common bots
    "ahrefsbot", "semrushbot", "dotbot", "mj12bot", "petalbot",
  ];
  
  return botPatterns.some(pattern => lowerUA.includes(pattern));
}

/**
 * Check Cloudflare Bot Management signals if available.
 * Returns true if request is verified as a bot.
 */
function isBotFromCloudflare(request: Request): boolean {
  try {
    // CF bot score: 1-99 where lower = more likely bot
    // We'll be conservative and only filter obvious bots
    const botScore = request.headers.get("cf-bot-score");
    if (botScore) {
      const score = parseInt(botScore, 10);
      if (!isNaN(score) && score <= 30) return true;
    }
    
    // Check verified bot flag (requires Bot Management)
    const verifiedBot = request.headers.get("cf-verified-bot");
    if (verifiedBot === "true") return true;
  } catch {
    // Bot Management headers not available, continue with UA check only
  }
  
  return false;
}

function getClientIP(request: Request): string | undefined {
  // CF-Connecting-IP is the most reliable for Cloudflare
  const cfIP = request.headers.get("cf-connecting-ip");
  if (cfIP) return cfIP.trim();
  
  // Fallbacks for local/non-CF environments
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const ip = forwarded.split(",")[0]?.trim();
    if (ip) return ip;
  }
  
  const realIP = request.headers.get("x-real-ip");
  if (realIP) return realIP.trim();
  
  return undefined;
}

const EVENTS = ["new_visitor", "meeting_click"] as const;
type TelemetryEvent = (typeof EVENTS)[number];

function isTelemetryEvent(value: string): value is TelemetryEvent {
  return (EVENTS as readonly string[]).includes(value);
}

type Body = {
  event?: unknown;
  path?: unknown;
  locale?: unknown;
  referrer?: unknown;
};

function asShortString(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return undefined;
  return trimmed;
}

export async function POST(request: Request) {
  const host = hostFromRequest(request);

  // Quiet no-op outside production (preview/local).
  if (!isTelegramNotifyEnabled(host)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  // Bot detection: skip notification for crawlers/bots
  const userAgent = request.headers.get("user-agent");
  if (isBotUserAgent(userAgent) || isBotFromCloudflare(request)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const event = asShortString(body.event, 40);
  if (!event || !isTelemetryEvent(event)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const visitor = visitorFromRequest(request);
  visitor.ipAddress = getClientIP(request);

  // First-visit only — returning sessions stay silent.
  if (event === "new_visitor" && !visitor.isNewVisitor) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  notifyTelegram({
    host,
    text: formatTelemetryTelegram({
      event,
      path: asShortString(body.path, 200),
      locale: asShortString(body.locale, 8),
      referrer: asShortString(body.referrer, 300),
      visitor,
    }),
  });

  const res = NextResponse.json({ ok: true });
  if (visitor.isNewVisitor) {
    res.headers.append(
      "Set-Cookie",
      visitorCookieHeader(visitor.visitorId, host),
    );
  }
  return res;
}
