"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  isValidLocale,
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface AlternateRouteState {
  sourcePathname: string;
  alternateLocale: Locale;
  alternateHref: string | null;
}

interface AlternateRouteContextValue {
  alternate: AlternateRouteState | null;
  setAlternate: (state: AlternateRouteState | null) => void;
}

const AlternateRouteContext = createContext<AlternateRouteContextValue>({
  alternate: null,
  setAlternate: () => {},
});

export function LocaleAlternateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [alternate, setAlternate] = useState<AlternateRouteState | null>(null);
  const value = useMemo(() => ({ alternate, setAlternate }), [alternate]);

  return (
    <AlternateRouteContext.Provider value={value}>
      {children}
    </AlternateRouteContext.Provider>
  );
}

/**
 * Registers the alternate-locale article URL from news/[slug]/page.tsx
 * so the Header LanguageSwitcher routes directly to the translated article.
 */
export function RegisterAlternateRoute({
  alternateLocale,
  alternateHref,
}: {
  alternateLocale: Locale;
  alternateHref: string | null;
}) {
  const pathname = usePathname();
  const { setAlternate } = useContext(AlternateRouteContext);

  useEffect(() => {
    setAlternate({
      sourcePathname: pathname,
      alternateLocale,
      alternateHref,
    });
    return () => setAlternate(null);
  }, [pathname, alternateLocale, alternateHref, setAlternate]);

  return null;
}

interface LanguageSwitcherProps {
  locale: Locale;
  alternateLocale?: Locale;
  alternateHref?: string | null;
  variant?: "header" | "inline";
}

function buildFallbackLocaleHref(pathname: string, targetLocale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return `/${targetLocale}`;
  }

  if (isValidLocale(segments[0])) {
    segments[0] = targetLocale;
    return `/${segments.join("/")}`;
  }

  return `/${targetLocale}/${segments.join("/")}`;
}

export function LanguageSwitcher({
  locale,
  alternateLocale,
  alternateHref,
  variant = "header",
}: LanguageSwitcherProps) {
  const pathname = usePathname() || `/${locale}`;
  const { alternate } = useContext(AlternateRouteContext);

  const activeAlternate =
    alternate && alternate.sourcePathname === pathname ? alternate : null;

  function resolveHref(targetLocale: Locale): string {
    if (targetLocale === locale) {
      return pathname;
    }

    if (alternateLocale === targetLocale && alternateHref) {
      return alternateHref;
    }

    if (
      activeAlternate &&
      activeAlternate.alternateLocale === targetLocale &&
      activeAlternate.alternateHref
    ) {
      return activeAlternate.alternateHref;
    }

    // When on an article page without an alternate translation, route to target homepage
    if (
      (alternateLocale === targetLocale && alternateHref === null) ||
      (activeAlternate &&
        activeAlternate.alternateLocale === targetLocale &&
        activeAlternate.alternateHref === null)
    ) {
      return `/${targetLocale}`;
    }

    return buildFallbackLocaleHref(pathname, targetLocale);
  }

  return (
    <nav
      aria-label="Language toggle"
      className={cn(
        "flex items-center gap-1 rounded p-0.5",
        variant === "header"
          ? "border border-zinc-700"
          : "border border-tc-border bg-tc-surface"
      )}
    >
      {SUPPORTED_LOCALES.map((loc) => {
        const isCurrent = locale === loc;
        return (
          <Link
            key={loc}
            href={resolveHref(loc)}
            className={cn(
              "rounded px-2 py-0.5 text-xs font-medium transition-colors",
              variant === "header"
                ? isCurrent
                  ? "bg-tc-white text-tc-black"
                  : "text-zinc-300 hover:text-tc-white"
                : isCurrent
                  ? "bg-tc-red text-tc-white"
                  : "text-tc-ink-muted hover:text-tc-black"
            )}
          >
            {LOCALE_LABELS[loc]}
          </Link>
        );
      })}
    </nav>
  );
}
