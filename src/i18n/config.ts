export const SUPPORTED_LOCALES = ["te"] as const;

export type PublicLocale = (typeof SUPPORTED_LOCALES)[number];
export type Locale = "te" | "en";

export const DEFAULT_LOCALE: PublicLocale = "te";

export const LOCALE_LABELS: Record<PublicLocale, string> = {
  te: "తెలుగు",
};

export function isValidLocale(value: string): value is PublicLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
