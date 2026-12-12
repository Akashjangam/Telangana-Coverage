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
    "shrink-0 rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:text-sm";
  const activeItemClass = "bg-white text-[#8B1117] font-bold shadow-2xs";
  const inactiveItemClass =
    "font-semibold text-white/95 hover:bg-[#D71920] hover:text-white";

  return (
    <nav
      aria-label={isTelugu ? "వార్తా విభాగాలు" : "News categories"}
      className="sticky top-0 z-40 border-b border-[#6E0D12] bg-[#8B1117] text-white shadow-xs"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 py-1.5 sm:px-4 no-scrollbar">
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
            className={cn(
              "h-1.5 w-1.5 rounded-full animate-pulse",
              isLiveActive ? "bg-[#D71920]" : "bg-white"
            )}
          />
          <span>{isTelugu ? "లైవ్ టీవీ" : "Live TV"}</span>
        </Link>
      </div>
    </nav>
  );
}
