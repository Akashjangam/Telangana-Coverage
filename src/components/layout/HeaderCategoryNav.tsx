"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

export interface HeaderCategoryNavItem {
  slug: string;
  name_te: string;
  name_en: string;
}

interface HeaderCategoryNavProps {
  locale: Locale;
  categories: ReadonlyArray<HeaderCategoryNavItem>;
}

export function HeaderCategoryNav({
  locale,
  categories,
}: HeaderCategoryNavProps) {
  const pathname = usePathname() ?? "";

  const isHomeActive =
    pathname === `/${locale}` || pathname === `/${locale}/`;
  const isVideosActive = pathname.startsWith(`/${locale}/videos`);
  const isLiveActive = pathname.startsWith(`/${locale}/live`);

  const baseItemClass =
    "inline-flex min-h-[40px] shrink-0 items-center border-b-2 px-3 py-2 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8102E] sm:text-sm";
  const activeItemClass = "border-[#C8102E] text-[#C8102E] font-bold";
  const inactiveItemClass =
    "border-transparent font-semibold text-zinc-700 hover:border-zinc-300 hover:text-[#C8102E]";

  return (
    <nav
      aria-label="News categories"
      className="border-b border-zinc-200 bg-white text-[#121212] md:sticky md:top-0 md:z-40 md:shadow-sm"
    >
      <div className="mx-auto flex w-full max-w-[1320px] items-center gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 no-scrollbar">
        <Link
          href={`/${locale}`}
          prefetch={true}
          aria-current={isHomeActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            isHomeActive ? activeItemClass : inactiveItemClass
          )}
        >
          HOME
        </Link>

        {categories.map((category) => {
          const isDistrictsCategory = category.slug === "districts";
          const href = isDistrictsCategory
            ? `/${locale}/districts`
            : `/${locale}/categories/${category.slug}`;

          const isActive = isDistrictsCategory
            ? pathname.startsWith(`/${locale}/districts`) ||
              pathname.startsWith(`/${locale}/district/`)
            : pathname === href ||
              pathname.startsWith(`${href}/`) ||
              pathname === `/${locale}/category/${category.slug}`;

          return (
            <Link
              key={category.slug}
              href={href}
              prefetch={true}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                baseItemClass,
                "uppercase tracking-wide",
                isActive ? activeItemClass : inactiveItemClass
              )}
            >
              {category.name_en.toUpperCase()}
            </Link>
          );
        })}

        <Link
          href={`/${locale}/videos`}
          prefetch={true}
          aria-current={isVideosActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            "uppercase tracking-wide",
            isVideosActive ? activeItemClass : inactiveItemClass
          )}
        >
          VIDEOS
        </Link>

        <Link
          href={`/${locale}/live`}
          prefetch={true}
          aria-current={isLiveActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            "inline-flex items-center gap-1.5 uppercase tracking-wide",
            isLiveActive ? activeItemClass : inactiveItemClass
          )}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#C8102E] animate-pulse"
          />
          <span>LIVE TV</span>
        </Link>
      </div>
    </nav>
  );
}
