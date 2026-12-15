import type { Locale } from "@/i18n/config";

const IST_TIME_ZONE = "Asia/Kolkata";
const MS_PER_DAY = 86_400_000;

function toValidDate(dateInput?: string | Date | null): Date | null {
  if (!dateInput) return new Date();
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Return the YYYY-MM-DD calendar date string in Asia/Kolkata (IST).
 */
export function getIstDateKey(dateInput?: string | Date | null): string {
  const date = toValidDate(dateInput);
  if (!date) return "";

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";

  return year && month && day ? `${year}-${month}-${day}` : "";
}

/**
 * Return the YYYY-MM-DD IST calendar date shifted by N days from today.
 */
export function getShiftedIstDateKey(daysDelta: number): string {
  return getIstDateKey(new Date(Date.now() + daysDelta * MS_PER_DAY));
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
