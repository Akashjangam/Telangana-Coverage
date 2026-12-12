import Link from "next/link";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface WhatsAppChannelBannerProps {
  locale: Locale;
  whatsappUrl?: string | null;
  hideWhenEmpty?: boolean;
  className?: string;
}

function normalizeWhatsAppHref(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export function WhatsAppChannelBanner({
  locale,
  whatsappUrl,
  hideWhenEmpty = false,
  className,
}: WhatsAppChannelBannerProps) {
  const isTelugu = locale === "te";
  const externalHref = normalizeWhatsAppHref(whatsappUrl);

  if (!externalHref && hideWhenEmpty) {
    return null;
  }

  const ctaContent = (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide text-[#15803D] shadow-2xs transition-colors group-hover:bg-green-50 sm:text-sm">
      {isTelugu ? "జాయిన్" : "Join"}
    </span>
  );

  const innerContent = (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
          <WhatsAppLineIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
            {isTelugu
              ? "వాట్సాప్‌లో వార్తలు పొందండి"
              : "Get Instant Telangana News on WhatsApp"}
          </p>
          <p className="truncate text-[11px] font-medium text-green-100 sm:text-xs">
            {isTelugu
              ? "తెలంగాణ 33 జిల్లాల తాజా బ్రేకింగ్ అప్‌డేట్స్ నేరుగా మీ ఫోన్‌లో"
              : "Live alerts and breaking bulletins across all 33 Telangana districts"}
          </p>
        </div>
      </div>
      {ctaContent}
    </>
  );

  const wrapperClass = cn(
    "group flex w-full items-center justify-between gap-3 rounded-md bg-gradient-to-r from-[#15803D] to-[#16A34A] px-3.5 py-2.5 text-white shadow-xs transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] sm:px-5 sm:py-3",
    className
  );

  if (externalHref) {
    return (
      <a
        href={externalHref}
        target="_blank"
        rel="noopener noreferrer"
        className={wrapperClass}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <Link href={`/${locale}/contact`} className={wrapperClass}>
      {innerContent}
    </Link>
  );
}
