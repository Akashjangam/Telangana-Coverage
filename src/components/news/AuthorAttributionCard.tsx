"use client";

import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import type { Locale } from "@/i18n/config";

interface AuthorAttributionCardProps {
  name: string;
  avatarUrl: string | null;
  initials: string;
  roleLine: string;
  bio?: string | null;
  locale: Locale;
}

export function AuthorAttributionCard({
  name,
  avatarUrl,
  initials,
  roleLine,
  bio,
  locale,
}: AuthorAttributionCardProps) {
  const isTelugu = locale === "te";
  const cleanBio = bio?.trim() || "";

  return (
    <div className="mt-6 flex items-start gap-3.5 rounded-md border border-tc-border bg-tc-surface/70 p-4">
      <AuthorAvatar
        name={name}
        avatarUrl={avatarUrl}
        initials={initials}
        size="md"
        className="border-zinc-200"
      />

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          {isTelugu ? "విలేకరి / రచయిత" : "Reported By"}
        </p>
        <p className="truncate text-sm font-extrabold text-tc-black sm:text-base">
          {name}
        </p>
        <p className="truncate text-xs font-medium text-tc-ink-muted">
          {roleLine}
        </p>
        {cleanBio && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
            {cleanBio}
          </p>
        )}
      </div>
    </div>
  );
}
