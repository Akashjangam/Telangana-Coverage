import type { Locale } from "@/i18n/config";
import type { UserRole } from "@/types/database";

export interface PublicBylineAuthor {
  id: string;
  full_name: string;
  full_name_te: string | null;
  designation?: string | null;
  avatar_url: string | null;
  role?: UserRole | null;
  bio?: string | null;
  assigned_district?: {
    id: string;
    slug: string;
    name_en: string;
    name_te: string;
  } | null;
}

export interface PublicBylineDistrict {
  name_en: string;
  name_te: string;
}

export interface ResolvedArticleByline {
  displayName: string;
  avatarUrl: string | null;
  initials: string;
  hasCustomAuthor: boolean;
  roleLine: string;
}

const GENERIC_DESK_NAMES = new Set([
  "admin",
  "owner",
  "editorial desk",
  "telangana coverage",
  "telangana coverage desk",
]);

export function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "TC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function resolveArticleByline(
  author: PublicBylineAuthor | null | undefined,
  articleDistrict: PublicBylineDistrict | null | undefined,
  _locale: Locale
): ResolvedArticleByline {
  void _locale;
  const rawEnName = author?.full_name?.trim() || "";
  const rawTeName = author?.full_name_te?.trim() || "";
  const preferredName = rawTeName || rawEnName;
  const normalizedLower = rawEnName.toLowerCase();

  const isOwnerPlaceholder =
    author?.role === "owner" &&
    (!rawEnName || GENERIC_DESK_NAMES.has(normalizedLower));

  const hasCustomAuthor = Boolean(author && preferredName && !isOwnerPlaceholder);

  const displayName = hasCustomAuthor
    ? preferredName
    : "Telangana Coverage Desk";

  const effectiveDistrict = author?.assigned_district ?? articleDistrict ?? null;
  const districtLabel = effectiveDistrict
    ? effectiveDistrict.name_te || effectiveDistrict.name_en
    : null;

  const customDesignation = author?.designation?.trim() || "";

  let roleLine: string;
  if (!hasCustomAuthor) {
    roleLine = "Editorial Desk • Telangana Coverage";
  } else if (customDesignation) {
    const scopeLabel =
      author?.role === "owner" || !districtLabel
        ? "Telangana Coverage"
        : districtLabel;
    roleLine = `${customDesignation} • ${scopeLabel}`;
  } else if (author?.role === "owner") {
    roleLine = "Editor • Telangana Coverage";
  } else if (districtLabel) {
    roleLine = `Staff Reporter • ${districtLabel}`;
  } else {
    roleLine = "Correspondent • Telangana Coverage";
  }

  return {
    displayName,
    avatarUrl: author?.avatar_url?.trim() || null,
    initials: hasCustomAuthor ? getAuthorInitials(displayName) : "TC",
    hasCustomAuthor,
    roleLine,
  };
}
