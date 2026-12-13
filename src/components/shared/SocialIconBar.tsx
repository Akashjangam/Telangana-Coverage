import Link from "next/link";
import type { ReactNode } from "react";
import {
  FacebookLineIcon,
  InstagramLineIcon,
  SOCIAL_TILE_BASE_CLASSES,
  SOCIAL_TILE_SIZE_CLASSES,
  WhatsAppLineIcon,
  XLineIcon,
  YouTubeLineIcon,
} from "@/components/shared/social-icons";
import type { SiteSocialLinks } from "@/data/site-settings";
import type { Locale } from "@/i18n/config";
import {
  DEFAULT_WHATSAPP_CHANNEL_URL,
  DEFAULT_YOUTUBE_CHANNEL_URL,
} from "@/lib/constants/social";
import { cn } from "@/lib/utils/cn";

interface SocialIconBarProps {
  links: SiteSocialLinks;
  locale: Locale;
  variant?: "light" | "dark";
  size?: "bar" | "compact";
  className?: string;
}

interface SocialPlatformItem {
  key: keyof SiteSocialLinks;
  labelEn: string;
  labelTe: string;
  icon: ReactNode;
}

const SOCIAL_ITEMS: ReadonlyArray<SocialPlatformItem> = [
  {
    key: "facebookUrl",
    labelEn: "Facebook",
    labelTe: "ఫేస్‌బుక్",
    icon: <FacebookLineIcon />,
  },
  {
    key: "instagramUrl",
    labelEn: "Instagram",
    labelTe: "ఇన్‌స్టాగ్రామ్",
    icon: <InstagramLineIcon />,
  },
  {
    key: "whatsappUrl",
    labelEn: "WhatsApp",
    labelTe: "వాట్సాప్",
    icon: <WhatsAppLineIcon />,
  },
  {
    key: "twitterUrl",
    labelEn: "X (Twitter)",
    labelTe: "ఎక్స్ (ట్విట్టర్)",
    icon: <XLineIcon />,
  },
  {
    key: "youtubeChannelUrl",
    labelEn: "YouTube",
    labelTe: "యూట్యూబ్",
    icon: <YouTubeLineIcon />,
  },
];

export function SocialIconBar({
  links,
  locale,
  variant = "light",
  size = "bar",
  className,
}: SocialIconBarProps) {
  const isTelugu = locale === "te";
  const tileClass = cn(
    variant === "dark"
      ? "inline-flex items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-zinc-100 transition-colors hover:border-[#C8102E] hover:bg-[#C8102E] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      : SOCIAL_TILE_BASE_CLASSES,
    size === "compact"
      ? SOCIAL_TILE_SIZE_CLASSES.compact
      : SOCIAL_TILE_SIZE_CLASSES.bar
  );

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      aria-label={isTelugu ? "సోషల్ మీడియా లింక్‌లు" : "Social media links"}
    >
      {SOCIAL_ITEMS.map((item) => {
        const rawHref = links[item.key]?.trim();
        const effectiveHref =
          rawHref && rawHref !== "#"
            ? rawHref
            : item.key === "youtubeChannelUrl"
              ? DEFAULT_YOUTUBE_CHANNEL_URL
              : item.key === "whatsappUrl"
                ? DEFAULT_WHATSAPP_CHANNEL_URL
                : null;
        const platformName = isTelugu ? item.labelTe : item.labelEn;

        if (!effectiveHref) {
          const fallbackLabel = isTelugu
            ? `${platformName} — తెలంగాణ కవరేజ్‌ను సంప్రదించండి`
            : `Connect with Telangana Coverage (${platformName})`;
          return (
            <Link
              key={item.key}
              href={`/${locale}/contact`}
              aria-label={fallbackLabel}
              title={fallbackLabel}
              className={tileClass}
            >
              {item.icon}
            </Link>
          );
        }

        const activeLabel = isTelugu
          ? `తెలంగాణ కవరేజ్ ${platformName}`
          : `Telangana Coverage on ${platformName}`;

        return (
          <a
            key={item.key}
            href={effectiveHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={activeLabel}
            title={activeLabel}
            className={tileClass}
          >
            {item.icon}
          </a>
        );
      })}
    </div>
  );
}
