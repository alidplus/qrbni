import type { Locale } from "@/i18n/config";

type Props = {
  locale: Locale;
};

/**
 * Skip-to-content link for keyboard navigation (WCAG 2.2 AA).
 * Hidden until focused; jumps to main content when activated.
 */
export function SkipToContent({ locale }: Props) {
  const label = locale === "fa" ? "پرش به محتوا" : "Skip to content";

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-5 focus:z-50 focus:rounded-sm focus:bg-redline focus:px-4 focus:py-2 focus:font-display focus:text-sm focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-paper focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2"
    >
      {label}
    </a>
  );
}
