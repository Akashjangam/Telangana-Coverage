export type SuggestedEditorialPriority =
  | "standard"
  | "supporting"
  | "lead"
  | "breaking";

export interface EditorialPriorityOption {
  value: SuggestedEditorialPriority;
  label: string;
  shortLabel: string;
  description: string;
  badgeClassName: string;
}

export const EDITORIAL_PRIORITY_OPTIONS: ReadonlyArray<EditorialPriorityOption> =
  [
    {
      value: "standard",
      label: "Standard Post",
      shortLabel: "Standard",
      description: "Regular beat or section dispatch",
      badgeClassName: "border border-zinc-200 bg-[#F4F4F5] text-zinc-700",
    },
    {
      value: "supporting",
      label: "Support / Featured Story",
      shortLabel: "Support / Featured",
      description: "Secondary homepage spotlight slot",
      badgeClassName: "border border-amber-300 bg-amber-50 text-amber-900",
    },
    {
      value: "lead",
      label: "Lead Story Candidate",
      shortLabel: "Lead Candidate",
      description: "Top front-page banner candidate",
      badgeClassName: "bg-[#121212] text-white",
    },
    {
      value: "breaking",
      label: "Breaking / Spot News",
      shortLabel: "Breaking / Spot",
      description: "Urgent ticker & spot news priority",
      badgeClassName: "bg-[#C8102E] text-white",
    },
  ];

export function isSuggestedEditorialPriority(
  value: unknown
): value is SuggestedEditorialPriority {
  return (
    value === "standard" ||
    value === "supporting" ||
    value === "lead" ||
    value === "breaking"
  );
}

export function getEditorialPriorityMeta(
  priority: SuggestedEditorialPriority
): EditorialPriorityOption {
  return (
    EDITORIAL_PRIORITY_OPTIONS.find((opt) => opt.value === priority) ??
    EDITORIAL_PRIORITY_OPTIONS[0]
  );
}

export function priorityToArticleFlags(priority: SuggestedEditorialPriority): {
  is_breaking: boolean;
  is_featured: boolean;
  is_lead: boolean;
  is_supporting: boolean;
} {
  switch (priority) {
    case "breaking":
      return {
        is_breaking: true,
        is_featured: false,
        is_lead: false,
        is_supporting: false,
      };
    case "lead":
      return {
        is_breaking: false,
        is_featured: true,
        is_lead: true,
        is_supporting: false,
      };
    case "supporting":
      return {
        is_breaking: false,
        is_featured: true,
        is_lead: false,
        is_supporting: true,
      };
    case "standard":
    default:
      return {
        is_breaking: false,
        is_featured: false,
        is_lead: false,
        is_supporting: false,
      };
  }
}

export function deriveSuggestedPriorityFromFlags(flags: {
  isBreaking?: boolean | null;
  isFeatured?: boolean | null;
  isLead?: boolean | null;
  isSupporting?: boolean | null;
}): SuggestedEditorialPriority {
  if (flags.isBreaking) return "breaking";
  if (flags.isLead) return "lead";
  if (flags.isSupporting || flags.isFeatured) return "supporting";
  return "standard";
}
