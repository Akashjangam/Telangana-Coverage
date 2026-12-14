/**
 * Format raw view counts concisely for public display (e.g. 208, 1.2K, 1.5M).
 */
export function formatViewCount(views: number): string {
  const safe = Number.isFinite(views) && views > 0 ? Math.floor(views) : 0;

  if (safe < 1000) {
    return String(safe);
  }

  if (safe < 1_000_000) {
    const thousands = (safe / 1000).toFixed(1).replace(/\.0$/, "");
    if (thousands === "1000") {
      return "1M";
    }
    return `${thousands}K`;
  }

  const millions = (safe / 1_000_000).toFixed(1).replace(/\.0$/, "");
  return `${millions}M`;
}

/**
 * Format full view count label with unit (e.g. "1 view", "208 views", "1.2K views").
 */
export function formatViewsLabel(views: number): string {
  const safe = Number.isFinite(views) && views > 0 ? Math.floor(views) : 0;
  const formatted = formatViewCount(safe);
  return `${formatted} ${safe === 1 ? "view" : "views"}`;
}
