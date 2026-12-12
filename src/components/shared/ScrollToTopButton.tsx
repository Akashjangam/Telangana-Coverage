"use client";

import { ArrowUp } from "lucide-react";
import type { Locale } from "@/i18n/config";

interface ScrollToTopButtonProps {
  locale: Locale;
}

export function ScrollToTopButton({ locale }: ScrollToTopButtonProps) {
  const isTelugu = locale === "te";

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={isTelugu ? "పైకి వెళ్ళండి" : "Scroll to top"}
      title={isTelugu ? "పైకి వెళ్ళండి" : "Back to top"}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-800 text-white transition-colors hover:border-[#DC2626] hover:bg-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
