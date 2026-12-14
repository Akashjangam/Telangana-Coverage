import type { Locale } from "@/i18n/config";

const IST_TIME_ZONE = "Asia/Kolkata";

function toValidDate(dateInput?: string | Date | null): Date | null {
  if (!dateInput) return new Date();
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getIntlLocale(_locale?: Locale): string {
  void _locale;
  return "en-IN";
}

/**
 * Format a date in IST (Asia/Kolkata) using clean English date formatting.
 */
export function formatIstDate(
  dateInput?: string | Date | null,
  locale: Locale = "en",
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
 * Format a date and time in IST (Asia/Kolkata) in English.
 */
export function formatIstDateTime(
  dateInput?: string | Date | null,
  locale: Locale = "en"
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
 * Format a concise relative timestamp ("Just now", "5m ago", "2h ago", "3d ago"),
 * falling back to IST date for items older than 7 days.
 */
export function formatRelativeIstTime(
  dateInput?: string | Date | null,
  locale: Locale = "en"
): string {
  const date = toValidDate(dateInput);
  if (!date) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) {
    return "Just now";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) {
    return `${diffDays}d ago`;
  }

  return formatIstDate(date, locale);
}
