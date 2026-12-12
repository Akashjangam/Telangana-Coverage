"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

export type RegionTabId =
  | "all"
  | "central-hyderabad"
  | "north"
  | "south"
  | "east";

export interface DistrictDirectoryItem {
  slug: string;
  name_en: string;
  name_te: string;
  region: string | null;
}

interface DistrictDirectoryExplorerProps {
  locale: Locale;
  districts: ReadonlyArray<DistrictDirectoryItem>;
  initialRegion?: string;
}

const REGION_TABS: ReadonlyArray<{
  id: RegionTabId;
  labelEn: string;
  labelTe: string;
}> = [
  {
    id: "all",
    labelEn: "All 33 Districts",
    labelTe: "అన్ని 33 జిల్లాలు",
  },
  {
    id: "central-hyderabad",
    labelEn: "Greater Hyderabad & Central",
    labelTe: "గ్రేటర్ హైదరాబాద్ & సెంట్రల్",
  },
  {
    id: "north",
    labelEn: "North Telangana",
    labelTe: "ఉత్తర తెలంగాణ",
  },
  {
    id: "south",
    labelEn: "South Telangana",
    labelTe: "దక్షిణ తెలంగాణ",
  },
  {
    id: "east",
    labelEn: "East / Khammam & Warangal Belt",
    labelTe: "తూర్పు / ఖమ్మం & వరంగల్ ప్రాంతం",
  },
];

function isValidRegionTab(value: string | undefined): value is RegionTabId {
  return REGION_TABS.some((tab) => tab.id === value);
}

function matchesRegionTab(
  district: DistrictDirectoryItem,
  tabId: RegionTabId
): boolean {
  if (tabId === "all") return true;
  const region = (district.region ?? "").toLowerCase();
  const slug = district.slug.toLowerCase();

  switch (tabId) {
    case "central-hyderabad":
      return region.includes("hyderabad") || region.includes("central");
    case "north":
      return region.includes("north");
    case "south":
      return region.includes("south");
    case "east":
      return (
        region.includes("east") ||
        slug === "warangal" ||
        slug === "hanumakonda"
      );
    default:
      return true;
  }
}

export function DistrictDirectoryExplorer({
  locale,
  districts,
  initialRegion,
}: DistrictDirectoryExplorerProps) {
  const isTelugu = locale === "te";
  const [activeRegion, setActiveRegion] = useState<RegionTabId>(
    isValidRegionTab(initialRegion) ? initialRegion : "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleSlugs = new Set(
    districts
      .filter((district) => {
        const regionMatch = matchesRegionTab(district, activeRegion);
        const queryMatch =
          !normalizedQuery ||
          district.name_en.toLowerCase().includes(normalizedQuery) ||
          district.name_te.toLowerCase().includes(normalizedQuery) ||
          district.slug.toLowerCase().includes(normalizedQuery) ||
          (district.region ?? "").toLowerCase().includes(normalizedQuery);
        return regionMatch && queryMatch;
      })
      .map((district) => district.slug)
  );

  function selectRegionTab(tabId: RegionTabId) {
    setActiveRegion(tabId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tabId === "all") {
        url.searchParams.delete("region");
      } else {
        url.searchParams.set("region", tabId);
      }
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    }
  }

  return (
    <div className="space-y-5">
      {/* Region Tabs & Quick Search Bar */}
      <div className="space-y-3 rounded-lg border border-tc-border bg-tc-surface p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={
                isTelugu ? "జిల్లాను వెతకండి" : "Filter districts by name"
              }
              placeholder={
                isTelugu
                  ? "జిల్లా పేరు టైప్ చేయండి (ఉదా. ఖమ్మం, వరంగల్)..."
                  : "Quick search district (e.g. Khammam, Warangal)..."
              }
              className="w-full rounded-md border border-tc-border bg-tc-white py-2 pl-9 pr-8 text-sm text-tc-black placeholder:text-zinc-500 focus:border-tc-red focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={isTelugu ? "శోధన క్లియర్ చేయండి" : "Clear search"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-tc-black"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs font-semibold text-tc-ink-muted">
            {isTelugu
              ? `మొత్తం ${districts.length} జిల్లాల డైరెక్టరీ`
              : `${districts.length} Telangana Districts`}
          </p>
        </div>

        {/* Scrollable / Wrapped Region Filter Tabs */}
        <div
          role="tablist"
          aria-label={isTelugu ? "ప్రాంతాల వడపోత" : "Filter by Telangana region"}
          className="flex flex-wrap items-center gap-1.5"
        >
          {REGION_TABS.map((tab) => {
            const count = districts.filter((d) =>
              matchesRegionTab(d, tab.id)
            ).length;
            const isSelected = activeRegion === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => selectRegionTab(tab.id)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                  isSelected
                    ? "border-tc-red bg-tc-red text-tc-white"
                    : "border-tc-border bg-tc-white text-tc-black hover:border-tc-red hover:text-tc-red"
                )}
              >
                {isTelugu ? tab.labelTe : tab.labelEn}{" "}
                <span
                  className={cn(
                    "ml-1 text-[11px]",
                    isSelected ? "text-white/90" : "text-zinc-500"
                  )}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* All 33 District Links remain server-rendered in DOM for SEO */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {districts.map((district, index) => {
          const isVisible = visibleSlugs.has(district.slug);

          return (
            <Link
              key={district.slug}
              href={`/${locale}/districts/${district.slug}`}
              className={cn(
                "group flex flex-col justify-between rounded-lg border border-tc-border bg-tc-white p-4 transition-all hover:border-tc-red hover:shadow-sm",
                !isVisible && "hidden"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-400">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {district.region && (
                  <span className="truncate rounded bg-tc-surface px-2 py-0.5 text-[11px] font-medium text-tc-ink-muted">
                    {district.region}
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-base font-bold text-tc-black group-hover:text-tc-red">
                {isTelugu ? district.name_te : district.name_en}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                {isTelugu ? district.name_en : district.name_te}
              </p>
            </Link>
          );
        })}
      </div>

      {visibleSlugs.size === 0 && (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-8 text-center">
          <p className="text-sm font-semibold text-tc-black">
            {isTelugu
              ? "మీ శోధనకు సరిపోయే జిల్లాలు లభించలేదు."
              : "No districts matched your current filter."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              selectRegionTab("all");
            }}
            className="mt-3 rounded-md bg-tc-red px-4 py-1.5 text-xs font-semibold text-tc-white hover:bg-tc-red-dark"
          >
            {isTelugu ? "అన్ని 33 జిల్లాలు చూపించు" : "Show All 33 Districts"}
          </button>
        </div>
      )}
    </div>
  );
}
