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
import { cn } from "@/lib/utils/cn";

interface SocialIconBarProps {
  links: SiteSocialLinks;
  locale: Locale;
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
  className,
}: SocialIconBarProps) {
  const isTelugu = locale === "te";

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      aria-label={isTelugu ? "సోషల్ మీడియా లింక్‌లు" : "Social media links"}
    >
      {SOCIAL_ITEMS.map((item) => {
        const href = links[item.key];
        const platformName = isTelugu ? item.labelTe : item.labelEn;
        const tileClass = cn(
          SOCIAL_TILE_BASE_CLASSES,
          SOCIAL_TILE_SIZE_CLASSES.bar
        );

        if (!href) {
          const disabledLabel = isTelugu
            ? `${platformName} (త్వరలో)`
            : `${platformName} (Not configured)`;
          return (
            <button
              key={item.key}
              type="button"
              disabled
              aria-label={disabledLabel}
              title={disabledLabel}
              className={cn(
                tileClass,
                "cursor-not-allowed opacity-45 hover:bg-white hover:text-[#101010]"
              )}
            >
              {item.icon}
            </button>
          );
        }

        const activeLabel = isTelugu
          ? `తెలంగాణ కవరేజ్ ${platformName}`
          : `Telangana Coverage on ${platformName}`;

        return (
          <a
            key={item.key}
            href={href}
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
