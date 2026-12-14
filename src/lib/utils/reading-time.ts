import type { Locale } from "@/i18n/config";

/**
 * Estimate article reading time in minutes using language-tuned reading speeds
 * (~180 WPM for Telugu script, ~220 WPM for English), minimum 1 minute.
 */
export function estimateReadingTimeMinutes(
  content: string,
  locale: Locale
): number {
  const plainText = content
    .replace(/!\[(?:video:)?([^\]]*)\]\([^)]+\)/gi, "$1")
    .replace(/\{\{media:(?:image|video)\|[^|}\s]+(?:\|([^}]*))?\}\}/gi, "$1")
    .replace(/<\/?(?:u|mark|strong|em|span)(?:\s+[^>]*)?>/gi, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[#>*_`~-]/g, " ")
    .trim();

  if (!plainText) {
    return 1;
  }

  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  const wordsPerMinute = locale === "te" ? 180 : 220;
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}
