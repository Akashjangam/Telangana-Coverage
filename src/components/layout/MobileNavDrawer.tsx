"use client";

import { Menu, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import { SocialIconBar } from "@/components/shared/SocialIconBar";
import type { SiteSocialLinks } from "@/data/site-settings";
import type { Locale } from "@/i18n/config";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";

export interface MobileNavCategoryItem {
  slug: string;
  name_te: string;
  name_en: string;
}

export interface MobileNavDistrictItem {
  slug: string;
  name_te: string;
  name_en: string;
}

interface MobileNavDrawerProps {
  locale: Locale;
  categories: ReadonlyArray<MobileNavCategoryItem>;
  districts: ReadonlyArray<MobileNavDistrictItem>;
  socialLinks: SiteSocialLinks;
  whatsappChannelUrl?: string | null;
  brandNameEn: string;
  brandNameTe: string;
  variant?: "light" | "red";
}

export function MobileNavDrawer({
  locale,
  categories,
  districts,
  socialLinks,
  whatsappChannelUrl,
  brandNameEn,
  brandNameTe,
  variant = "light",
}: MobileNavDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isTelugu = locale === "te";

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function closeDrawer() {
    setIsOpen(false);
  }

  const quickDistricts = districts.slice(0, 10);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        aria-controls="mobile-nav-drawer"
        aria-label={isTelugu ? "మెనూ తెరవండి" : "Open navigation menu"}
        className={
          variant === "light"
            ? "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-zinc-300 bg-white text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C8102E] md:hidden"
            : "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-white/25 bg-tc-red-dark/70 text-tc-white transition-colors hover:bg-tc-red-dark focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white md:hidden"
        }
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={isTelugu ? "ప్రధాన నావిగేషన్ మెనూ" : "Mobile navigation menu"}
          className="fixed inset-0 z-50 flex md:hidden"
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label={isTelugu ? "మెనూ మూసివేయండి" : "Close navigation menu"}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
          />

          {/* Slide-out Panel */}
          <div className="relative z-10 flex h-full w-[86vw] max-w-sm flex-col overflow-x-hidden overflow-y-auto bg-tc-white text-tc-black shadow-xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-tc-border bg-tc-black px-4 py-3 text-tc-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="shrink-0 rounded-sm bg-white px-2 py-1">
                  <Image
                    src="/images/telangana-coverage-logo.png"
                    alt={`${brandNameEn} - ${brandNameTe}`}
                    width={180}
                    height={55}
                    className="h-7 w-auto object-contain"
                  />
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDrawer}
                aria-label={isTelugu ? "మెనూ మూసివేయండి" : "Close menu"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-zinc-700 text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-tc-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 p-4">
              {/* Quick Search Form */}
              <form
                action={`/${locale}/search`}
                method="get"
                onSubmit={() => setIsOpen(false)}
                className="flex min-w-0 items-center gap-1.5"
              >
                <label htmlFor="mobile-drawer-search" className="sr-only">
                  {isTelugu ? "వార్తలు వెతకండి" : "Search news"}
                </label>
                <input
                  id="mobile-drawer-search"
                  type="search"
                  name="q"
                  placeholder={
                    isTelugu
                      ? "వార్తలు, జిల్లాలు వెతకండి..."
                      : "Search news, districts..."
                  }
                  className="min-w-0 flex-1 rounded-md border border-tc-border bg-tc-surface px-3 py-2 text-sm text-tc-black placeholder:text-zinc-500 focus:border-tc-red focus:bg-tc-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={isTelugu ? "వెతకండి" : "Search"}
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-tc-red px-3 text-xs font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Language Switcher */}
              <div className="flex items-center justify-between rounded-md border border-tc-border bg-tc-surface px-3 py-2">
                <span className="text-xs font-bold uppercase tracking-wide text-tc-ink-muted">
                  {isTelugu ? "భాష / Language" : "Language / భాష"}
                </span>
                <LanguageSwitcher locale={locale} variant="inline" />
              </div>

              {/* Primary Portal Sections */}
              <div>
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {isTelugu ? "ప్రధాన విభాగాలు" : "Portals & Media"}
                </h2>
                <nav className="grid grid-cols-2 gap-2 text-sm font-semibold">
                  <Link
                    href={`/${locale}`}
                    onClick={closeDrawer}
                    className="rounded-md border border-tc-border bg-tc-white px-3 py-2 text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? "హోమ్" : "Home"}
                  </Link>
                  <Link
                    href={`/${locale}/news`}
                    onClick={closeDrawer}
                    className="rounded-md border border-tc-border bg-tc-white px-3 py-2 text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? "తాజా వార్తలు" : "Latest News"}
                  </Link>
                  <Link
                    href={`/${locale}/live`}
                    onClick={closeDrawer}
                    className="inline-flex items-center gap-1.5 rounded-md border border-tc-red/40 bg-tc-red/10 px-3 py-2 text-tc-red transition-colors hover:bg-tc-red/15"
                  >
                    <span className="h-2 w-2 rounded-full bg-tc-red animate-pulse" />
                    <span>{isTelugu ? "లైవ్ టీవీ" : "Live TV"}</span>
                  </Link>
                  <Link
                    href={`/${locale}/videos`}
                    onClick={closeDrawer}
                    className="rounded-md border border-tc-border bg-tc-white px-3 py-2 text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? "వీడియోలు" : "Videos"}
                  </Link>
                  <Link
                    href={`/${locale}/districts`}
                    onClick={closeDrawer}
                    className="col-span-2 rounded-md border border-tc-border bg-tc-surface px-3 py-2 text-center text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? "తెలంగాణ 33 జిల్లాలు →" : "All 33 Telangana Districts →"}
                  </Link>
                </nav>
              </div>

              {/* Dynamic Categories */}
              <div>
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {isTelugu ? "వార్తా విభాగాలు" : "News Categories"}
                </h2>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
                  {categories.map((cat) => {
                    const href =
                      cat.slug === "districts"
                        ? `/${locale}/districts`
                        : `/${locale}/categories/${cat.slug}`;
                    return (
                      <Link
                        key={cat.slug}
                        href={href}
                        onClick={closeDrawer}
                        className="truncate rounded border border-tc-border bg-tc-white px-2.5 py-2 text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                      >
                        {isTelugu ? cat.name_te : cat.name_en}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Quick District Jump Links */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    {isTelugu ? "జిల్లా వార్తలు" : "District Quick Links"}
                  </h2>
                  <Link
                    href={`/${locale}/districts`}
                    onClick={closeDrawer}
                    className="text-xs font-bold text-tc-red hover:underline"
                  >
                    {isTelugu ? "అన్నీ (33) →" : "All 33 →"}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickDistricts.map((dist) => (
                    <Link
                      key={dist.slug}
                      href={`/${locale}/districts/${dist.slug}`}
                      onClick={closeDrawer}
                      className="rounded border border-tc-border bg-tc-surface px-2.5 py-1 text-xs font-medium text-tc-ink-muted transition-colors hover:border-tc-red hover:text-tc-red"
                    >
                      {isTelugu ? dist.name_te : dist.name_en}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Social & Editorial Links */}
              <div className="space-y-3 border-t border-tc-border pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {isTelugu ? "సోషల్ & సంప్రదింపు" : "Connect & Editorial"}
                </p>
                <a
                  href={whatsappChannelUrl || DEFAULT_WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
                >
                  <WhatsAppLineIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {isTelugu ? "వాట్సాప్ ఛానల్" : "Join WhatsApp"}
                  </span>
                </a>
                <SocialIconBar links={socialLinks} locale={locale} />
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-tc-ink-muted">
                  <Link
                    href={`/${locale}/about`}
                    onClick={closeDrawer}
                    className="hover:text-tc-red hover:underline"
                  >
                    {isTelugu ? "మా గురించి" : "About Us"}
                  </Link>
                  <Link
                    href={`/${locale}/contact`}
                    onClick={closeDrawer}
                    className="hover:text-tc-red hover:underline"
                  >
                    {isTelugu ? "సంప్రదించండి / ఫీడ్‌బ్యాక్" : "Contact & Feedback"}
                  </Link>
                  <Link
                    href={`/${locale}/editorial-policy`}
                    onClick={closeDrawer}
                    className="hover:text-tc-red hover:underline"
                  >
                    {isTelugu ? "ఎడిటోరియల్ విధానం" : "Editorial Policy"}
                  </Link>
                  <Link
                    href={`/${locale}/privacy`}
                    onClick={closeDrawer}
                    className="hover:text-tc-red hover:underline"
                  >
                    {isTelugu ? "గోప్యతా విధానం" : "Privacy Policy"}
                  </Link>
                  <Link
                    href={`/${locale}/terms`}
                    onClick={closeDrawer}
                    className="hover:text-tc-red hover:underline"
                  >
                    {isTelugu ? "వినియోగ నిబంధనలు" : "Terms of Use"}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
