import Link from "next/link";
import { WhatsAppLineIcon } from "@/components/shared/social-icons";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface WhatsAppChannelBannerProps {
  locale: Locale;
  whatsappUrl?: string | null;
  variant?: "banner" | "card" | "compact";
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
  variant = "card",
  hideWhenEmpty = false,
  className,
}: WhatsAppChannelBannerProps) {
  const isTelugu = locale === "te";
  const externalHref = normalizeWhatsAppHref(whatsappUrl);

  if (!externalHref && hideWhenEmpty) {
    return null;
  }

  const ctaLabel = isTelugu ? "ఛానల్‌లో చేరండి" : "Join Channel";
  const shortCtaLabel = isTelugu ? "జాయిన్" : "Join";

  const renderCard = () => {
    if (variant === "compact") {
      return (
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#16A34A] text-white">
              <WhatsAppLineIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">
                {isTelugu ? "వాట్సాప్ ఛానల్" : "WhatsApp News Alerts"}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {isTelugu
                  ? "33 జిల్లాల తక్షణ వార్తలు"
                  : "Instant 33-district updates"}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center rounded-full bg-[#16A34A] px-3 py-1 text-[11px] font-extrabold text-white transition-colors group-hover:bg-green-500">
            {shortCtaLabel}
          </span>
        </div>
      );
    }

    if (variant === "card") {
      return (
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#16A34A] text-white shadow-2xs">
              <WhatsAppLineIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                {isTelugu ? "తెలంగాణ కమ్యూనిటీ" : "WHATSAPP COMMUNITY"}
              </span>
              <h2 className="mt-1 text-sm font-extrabold leading-snug text-[#0F172A]">
                {isTelugu
                  ? "వాట్సాప్‌లో తక్షణ వార్తలు పొందండి"
                  : "Get Instant Telangana News on WhatsApp"}
              </h2>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            {isTelugu
              ? "33 జిల్లాల తాజా బ్రేకింగ్ వార్తలు మరియు ప్రత్యేక బులెటిన్లు నేరుగా మీ ఫోన్‌లో పొందండి."
              : "Follow verified breaking alerts and district dispatches straight to your phone."}
          </p>
          <span className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#15803D] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white transition-colors group-hover:bg-[#16A34A]">
            <WhatsAppLineIcon className="h-4 w-4" />
            <span>{ctaLabel}</span>
          </span>
        </div>
      );
    }

    return (
      <div className="flex w-full items-center justify-between gap-3">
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
            <p className="truncate text-[11px] font-medium text-emerald-100 sm:text-xs">
              {isTelugu
                ? "తెలంగాణ 33 జిల్లాల తాజా బ్రేకింగ్ అప్‌డేట్స్ నేరుగా మీ ఫోన్‌లో"
                : "Live alerts and breaking bulletins across all 33 Telangana districts"}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide text-[#15803D] shadow-2xs transition-colors group-hover:bg-green-50 sm:text-sm">
          {shortCtaLabel}
        </span>
      </div>
    );
  };

  const wrapperClass = cn(
    variant === "compact"
      ? "group block w-full rounded-md border border-slate-700 bg-slate-800/80 p-3 transition-colors hover:border-[#16A34A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
      : variant === "card"
        ? "group block w-full rounded-md border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-white p-4 shadow-2xs transition-shadow hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
        : "group flex w-full items-center justify-between gap-3 rounded-md bg-gradient-to-r from-[#15803D] to-[#16A34A] px-3.5 py-2.5 text-white shadow-xs transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] sm:px-5 sm:py-3",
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
        {renderCard()}
      </a>
    );
  }

  return (
    <Link href={`/${locale}/contact`} className={wrapperClass}>
      {renderCard()}
    </Link>
  );
}
