export const ADMIN_AD_PLACEMENTS = [
  "header_banner",
  "homepage_sidebar",
  "homepage_in_feed",
  "article_sidebar",
  "article_in_content",
  "footer",
] as const;

export type AdminAdPlacement = (typeof ADMIN_AD_PLACEMENTS)[number];

export const AD_PLACEMENT_LABELS: Record<AdminAdPlacement, string> = {
  header_banner: "Header Banner (728×90)",
  homepage_sidebar: "Homepage Sidebar (300×250)",
  homepage_in_feed: "Homepage In-Feed",
  article_sidebar: "Article Sidebar (300×250)",
  article_in_content: "Article In-Content",
  footer: "Footer Banner",
};
