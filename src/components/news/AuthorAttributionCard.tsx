"use client";

import Image from "next/image";
import { useState } from "react";
import type { Locale } from "@/i18n/config";

interface AuthorAttributionCardProps {
  name: string;
  avatarUrl: string | null;
  hasCustomAuthor: boolean;
  districtName: string | null;
  locale: Locale;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "TC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function AuthorAttributionCard({
  name,
  avatarUrl,
  hasCustomAuthor,
  districtName,
  locale,
}: AuthorAttributionCardProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const isTelugu = locale === "te";
  const initials = getInitials(name);
  const showAvatar = Boolean(avatarUrl && !avatarFailed);

  const roleLine = hasCustomAuthor
    ? districtName
      ? isTelugu
        ? `${districtName} జిల్లా ప్రతినిధి • తెలంగాణ కవరేజ్`
        : `${districtName} Correspondent • Telangana Coverage`
      : isTelugu
        ? "న్యూస్‌రూమ్ ప్రతినిధి • తెలంగాణ కవరేజ్"
        : "Newsroom Correspondent • Telangana Coverage"
    : isTelugu
      ? "ఎడిటోరియల్ డెస్క్ • తెలంగాణ కవరేజ్"
      : "Editorial Desk • Telangana Coverage";

  return (
    <div className="mt-6 flex items-center gap-3.5 rounded-md border border-tc-border bg-tc-surface/70 p-4">
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-tc-border bg-tc-red/10 text-sm font-extrabold text-tc-red">
        {showAvatar ? (
          <Image
            src={avatarUrl!}
            alt={name}
            fill
            sizes="48px"
            unoptimized
            onError={() => setAvatarFailed(true)}
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          {isTelugu ? "విలేకరి / రచయిత" : "Reported By"}
        </p>
        <p className="truncate text-sm font-extrabold text-tc-black sm:text-base">
          {name}
        </p>
        <p className="truncate text-xs text-tc-ink-muted">{roleLine}</p>
      </div>
    </div>
  );
}
