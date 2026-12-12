"use client";

import { Search, X } from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/i18n/config";

interface HeaderSearchBarProps {
  locale: Locale;
  variant?: "light" | "red";
}

export function HeaderSearchBar({
  locale,
  variant = "light",
}: HeaderSearchBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isTelugu = locale === "te";
  const isLight = variant === "light";
  const placeholder = isTelugu
    ? "వార్తలు, జిల్లాలు వెతకండి..."
    : "Search news, districts...";

  return (
    <>
      {/* Desktop inline search */}
      <form
        action={`/${locale}/search`}
        method="get"
        role="search"
        className="hidden shrink-0 items-center md:flex"
      >
        <label htmlFor="header-desktop-search" className="sr-only">
          {isTelugu ? "వార్తలు వెతకండి" : "Search news"}
        </label>
        <input
          id="header-desktop-search"
          type="search"
          name="q"
          placeholder={placeholder}
          className={
            isLight
              ? "h-9 w-56 rounded-l-md border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F172A] placeholder:text-slate-500 focus:border-[#DC2626] focus:bg-white focus:outline-none lg:w-72"
              : "h-8 w-40 rounded-l border border-white/25 bg-tc-white px-2.5 text-xs text-tc-black placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white lg:w-52"
          }
        />
        <button
          type="submit"
          aria-label={isTelugu ? "వెతకండి" : "Search"}
          className={
            isLight
              ? "inline-flex h-9 items-center justify-center rounded-r-md border border-l-0 border-[#0F172A] bg-[#0F172A] px-3 text-white transition-colors hover:bg-[#DC2626] hover:border-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#DC2626]"
              : "inline-flex h-8 items-center justify-center rounded-r border border-l-0 border-white/25 bg-tc-black px-2.5 text-tc-white transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
          }
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {/* Mobile expandable search trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        aria-controls="header-mobile-search-panel"
        aria-label={
          mobileOpen
            ? isTelugu
              ? "సెర్చ్ మూసివేయండి"
              : "Close search"
            : isTelugu
              ? "వెతకండి"
              : "Open search"
        }
        className={
          isLight
            ? "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-[#0F172A] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#DC2626] md:hidden"
            : "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/25 bg-tc-red-dark/70 text-tc-white transition-colors hover:bg-tc-red-dark focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white md:hidden"
        }
      >
        {mobileOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Search className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {/* Mobile expandable search bar */}
      {mobileOpen && (
        <div
          id="header-mobile-search-panel"
          className={
            isLight
              ? "basis-full border-t border-tc-border pt-2.5 md:hidden"
              : "basis-full border-t border-white/20 pt-2 md:hidden"
          }
        >
          <form
            action={`/${locale}/search`}
            method="get"
            role="search"
            className="flex min-w-0 items-center gap-1.5"
          >
            <label htmlFor="header-mobile-search" className="sr-only">
              {isTelugu ? "వార్తలు వెతకండి" : "Search news"}
            </label>
            <input
              id="header-mobile-search"
              type="search"
              name="q"
              autoFocus
              placeholder={placeholder}
              className="h-9 min-w-0 flex-1 rounded border border-slate-300 bg-white px-3 text-sm text-[#0F172A] placeholder:text-slate-500 focus:border-[#DC2626] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded bg-[#0F172A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#DC2626]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isTelugu ? "వెతకండి" : "Search"}</span>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
