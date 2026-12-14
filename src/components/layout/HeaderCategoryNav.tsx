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
  const isTelugu = locale === "te";

  const isHomeActive =
    pathname === `/${locale}` || pathname === `/${locale}/`;
  const isVideosActive = pathname.startsWith(`/${locale}/videos`);
  const isLiveActive = pathname.startsWith(`/${locale}/live`);

  const baseItemClass =
    "inline-flex min-h-[42px] shrink-0 items-center border-b-2 px-3 py-2 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white sm:text-sm";
  const activeItemClass =
    "border-white bg-[#8E1423] text-white font-bold";
  const inactiveItemClass =
    "border-transparent font-semibold text-white/90 hover:bg-white/10 hover:text-white";

  return (
    <nav
      aria-label={isTelugu ? "వార్తా విభాగాలు" : "News categories"}
      className="sticky top-0 z-40 border-b-2 border-[#C8102E] bg-[#6B0F1A] text-white shadow-xs"
    >
      <div className="mx-auto flex w-full max-w-[1320px] items-center gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 no-scrollbar">
        <Link
          href={`/${locale}`}
          aria-current={isHomeActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            isHomeActive ? activeItemClass : inactiveItemClass
          )}
        >
          {isTelugu ? "హోమ్" : "Home"}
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
              aria-current={isActive ? "page" : undefined}
              className={cn(
                baseItemClass,
                isActive ? activeItemClass : inactiveItemClass
              )}
            >
              {isTelugu ? category.name_te : category.name_en}
            </Link>
          );
        })}

        <Link
          href={`/${locale}/videos`}
          aria-current={isVideosActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            isVideosActive ? activeItemClass : inactiveItemClass
          )}
        >
          {isTelugu ? "వీడియోలు" : "Videos"}
        </Link>

        <Link
          href={`/${locale}/live`}
          aria-current={isLiveActive ? "page" : undefined}
          className={cn(
            baseItemClass,
            "inline-flex items-center gap-1.5",
            isLiveActive ? activeItemClass : inactiveItemClass
          )}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#C8102E] animate-pulse"
          />
          <span>{isTelugu ? "లైవ్ టీవీ" : "Live TV"}</span>
        </Link>
      </div>
    </nav>
  );
}
