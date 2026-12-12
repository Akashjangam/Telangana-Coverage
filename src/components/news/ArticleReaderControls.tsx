"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

export type FontScaleKey = "sm" | "md" | "lg" | "xl";

const SCALE_ORDER: readonly FontScaleKey[] = ["sm", "md", "lg", "xl"];
const STORAGE_KEY = "tc_article_font_scale";
const FONT_SCALE_EVENT = "tc-font-scale-change";

interface ArticleReaderControlsProps {
  targetId: string;
  locale: Locale;
  className?: string;
}

function isValidScale(value: string | null): value is FontScaleKey {
  return value === "sm" || value === "md" || value === "lg" || value === "xl";
}

function getStoredScaleSnapshot(): FontScaleKey {
  if (typeof window === "undefined") return "md";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isValidScale(saved) ? saved : "md";
  } catch {
    return "md";
  }
}

function getServerScaleSnapshot(): FontScaleKey {
  return "md";
}

function subscribeToScale(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("storage", callback);
  window.addEventListener(FONT_SCALE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FONT_SCALE_EVENT, callback);
  };
}

function persistScale(nextScale: FontScaleKey): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, nextScale);
    window.dispatchEvent(new Event(FONT_SCALE_EVENT));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

export function ArticleReaderControls({
  targetId,
  locale,
  className,
}: ArticleReaderControlsProps) {
  const scale = useSyncExternalStore(
    subscribeToScale,
    getStoredScaleSnapshot,
    getServerScaleSnapshot
  );
  const isTelugu = locale === "te";

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (target) {
      target.setAttribute("data-font-scale", scale);
    }
  }, [scale, targetId]);

  const currentIndex = SCALE_ORDER.indexOf(scale);
  const canDecrease = currentIndex > 0;
  const canIncrease = currentIndex < SCALE_ORDER.length - 1;

  function decrease() {
    if (canDecrease) {
      persistScale(SCALE_ORDER[currentIndex - 1]);
    }
  }

  function reset() {
    persistScale("md");
  }

  function increase() {
    if (canIncrease) {
      persistScale(SCALE_ORDER[currentIndex + 1]);
    }
  }

  return (
    <div
      role="group"
      aria-label={isTelugu ? "అక్షర పరిమాణం నియంత్రణ" : "Article font size controls"}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-tc-border bg-tc-white p-0.5",
        className
      )}
    >
      <span className="px-1.5 text-[11px] font-semibold text-zinc-500">
        {isTelugu ? "అక్షరం:" : "Text:"}
      </span>

      <button
        type="button"
        onClick={decrease}
        disabled={!canDecrease}
        aria-label={isTelugu ? "అక్షర పరిమాణం తగ్గించు" : "Decrease font size"}
        title={isTelugu ? "చిన్నది (A-)" : "Smaller text"}
        className="rounded px-2 py-1 text-xs font-bold text-tc-black transition-colors hover:bg-tc-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tc-red disabled:cursor-not-allowed disabled:opacity-40"
      >
        A-
      </button>

      <button
        type="button"
        onClick={reset}
        aria-pressed={scale === "md"}
        aria-label={isTelugu ? "సాధారణ అక్షర పరిమాణం" : "Reset font size"}
        title={isTelugu ? "సాధారణం (A)" : "Default text size"}
        className={cn(
          "rounded px-2 py-1 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tc-red",
          scale === "md"
            ? "bg-tc-red text-tc-white"
            : "text-tc-black hover:bg-tc-surface"
        )}
      >
        A
      </button>

      <button
        type="button"
        onClick={increase}
        disabled={!canIncrease}
        aria-label={isTelugu ? "అక్షర పరిమాణం పెంచు" : "Increase font size"}
        title={isTelugu ? "పెద్దది (A+)" : "Larger text"}
        className="rounded px-2 py-1 text-xs font-bold text-tc-black transition-colors hover:bg-tc-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tc-red disabled:cursor-not-allowed disabled:opacity-40"
      >
        A+
      </button>
    </div>
  );
}
