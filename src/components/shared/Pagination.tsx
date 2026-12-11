import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface PaginationProps {
  locale: Locale;
  basePath: string;
  currentPage: number;
  totalPages: number;
  searchParams?: Record<string, string | undefined>;
}

function buildPageHref(
  basePath: string,
  page: number,
  searchParams?: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (key !== "page" && value) {
        params.set(key, value);
      }
    });
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({
  locale,
  basePath,
  currentPage,
  totalPages,
  searchParams,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const isTelugu = locale === "te";
  const pages: number[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  return (
    <nav
      aria-label={isTelugu ? "పేజీ నావిగేషన్" : "Pagination"}
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {currentPage > 1 ? (
        <Link
          href={buildPageHref(basePath, currentPage - 1, searchParams)}
          className="rounded border border-tc-border bg-tc-white px-3 py-1.5 text-sm font-medium text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
        >
          {isTelugu ? "← మునుపటి" : "← Previous"}
        </Link>
      ) : (
        <span className="rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-sm font-medium text-zinc-400">
          {isTelugu ? "← మునుపటి" : "← Previous"}
        </span>
      )}

      {start > 1 && (
        <>
          <Link
            href={buildPageHref(basePath, 1, searchParams)}
            className="rounded border border-tc-border bg-tc-white px-3 py-1.5 text-sm font-medium text-tc-black hover:border-tc-red hover:text-tc-red"
          >
            1
          </Link>
          {start > 2 && <span className="px-1 text-zinc-400">…</span>}
        </>
      )}

      {pages.map((pageNumber) => (
        <Link
          key={pageNumber}
          href={buildPageHref(basePath, pageNumber, searchParams)}
          aria-current={pageNumber === currentPage ? "page" : undefined}
          className={cn(
            "rounded border px-3 py-1.5 text-sm font-semibold transition-colors",
            pageNumber === currentPage
              ? "border-tc-red bg-tc-red text-tc-white"
              : "border-tc-border bg-tc-white text-tc-black hover:border-tc-red hover:text-tc-red"
          )}
        >
          {pageNumber}
        </Link>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-zinc-400">…</span>}
          <Link
            href={buildPageHref(basePath, totalPages, searchParams)}
            className="rounded border border-tc-border bg-tc-white px-3 py-1.5 text-sm font-medium text-tc-black hover:border-tc-red hover:text-tc-red"
          >
            {totalPages}
          </Link>
        </>
      )}

      {currentPage < totalPages ? (
        <Link
          href={buildPageHref(basePath, currentPage + 1, searchParams)}
          className="rounded border border-tc-border bg-tc-white px-3 py-1.5 text-sm font-medium text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
        >
          {isTelugu ? "తరువాతి →" : "Next →"}
        </Link>
      ) : (
        <span className="rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-sm font-medium text-zinc-400">
          {isTelugu ? "తరువాతి →" : "Next →"}
        </span>
      )}
    </nav>
  );
}
