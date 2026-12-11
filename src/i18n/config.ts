export const SUPPORTED_LOCALES = ["te", "en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "te";

export const LOCALE_LABELS: Record<Locale, string> = {
  te: "తెలుగు",
  en: "English",
};

export function isValidLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
