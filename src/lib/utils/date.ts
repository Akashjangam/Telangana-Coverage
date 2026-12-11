import type { Locale } from "@/i18n/config";

const IST_TIME_ZONE = "Asia/Kolkata";

function toValidDate(dateInput?: string | Date | null): Date | null {
  if (!dateInput) return new Date();
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getIntlLocale(locale: Locale): string {
  return locale === "te" ? "te-IN" : "en-IN";
}

/**
 * Format a date in IST (Asia/Kolkata) for te-IN or en-IN.
 */
export function formatIstDate(
  dateInput?: string | Date | null,
  locale: Locale = "te",
  options?: { includeWeekday?: boolean }
): string {
  const date = toValidDate(dateInput);
  if (!date) return "";

  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    timeZone: IST_TIME_ZONE,
    ...(options?.includeWeekday ? { weekday: "long" } : {}),
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/**
 * Format a date and time in IST (Asia/Kolkata) for te-IN or en-IN.
 */
export function formatIstDateTime(
  dateInput?: string | Date | null,
  locale: Locale = "te"
): string {
  const date = toValidDate(dateInput);
  if (!date) return "";

  const formatted = new Intl.DateTimeFormat(getIntlLocale(locale), {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} IST`;
}

/**
 * Format a concise relative timestamp ("5 నిమిషాల క్రితం" / "5m ago"),
 * falling back to IST date for items older than 7 days.
 */
export function formatRelativeIstTime(
  dateInput?: string | Date | null,
  locale: Locale = "te"
): string {
  const date = toValidDate(dateInput);
  if (!date) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const isTelugu = locale === "te";

  if (diffSeconds < 60) {
    return isTelugu ? "ఇప్పుడే" : "Just now";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return isTelugu
      ? `${diffMinutes} నిమిషాల క్రితం`
      : `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return isTelugu ? `${diffHours} గంటల క్రితం` : `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) {
    return isTelugu ? `${diffDays} రోజుల క్రితం` : `${diffDays}d ago`;
  }

  return formatIstDate(date, locale);
}
