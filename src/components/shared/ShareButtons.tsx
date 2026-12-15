"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Check, ClipboardCheck, Copy, Link2, Newspaper, Share2 } from "lucide-react";
import {
  PaperClipGeneratorModal,
  type PaperClipArticleData,
} from "@/components/news/PaperClipGeneratorModal";
import {
  FacebookLineIcon,
  SOCIAL_TILE_BASE_CLASSES,
  SOCIAL_TILE_SIZE_CLASSES,
  TelegramLineIcon,
  WhatsAppLineIcon,
  XLineIcon,
} from "@/components/shared/social-icons";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import {
  buildWhatsAppNewsShareText,
  copyTextWithFallback,
} from "@/lib/utils/share";

interface ShareButtonsProps {
  title: string;
  subheadline?: string | null;
  summary?: string | null;
  url?: string;
  whatsappChannelUrl?: string | null;
  locale: Locale;
  variant?: "bar" | "compact";
  className?: string;
  paperClip?: PaperClipArticleData;
}

export function ShareButtons({
  title,
  subheadline,
  summary,
  url = "",
  whatsappChannelUrl,
  locale: _locale,
  variant = "bar",
  className,
  paperClip,
}: ShareButtonsProps) {
  void _locale;
  const [copied, setCopied] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);
  const [paperClipOpen, setPaperClipOpen] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyPostTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      if (copyPostTimerRef.current) {
        clearTimeout(copyPostTimerRef.current);
      }
    };
  }, []);

  const isCompact = variant === "compact";

  const getShareUrl = () => {
    if (typeof window !== "undefined") {
      const trimmed = url.trim();
      if (!trimmed) return window.location.href;
      try {
        const resolved = new URL(trimmed, window.location.origin);
        if (
          resolved.hostname === "localhost" &&
          window.location.hostname !== "localhost"
        ) {
          return `${window.location.origin}${resolved.pathname}${resolved.search}`;
        }
        return resolved.toString();
      } catch {
        return window.location.href;
      }
    }
    return url || "";
  };

  function showCopiedBadge() {
    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  }

  function showCopiedPostBadge() {
    setCopiedPost(true);
    if (copyPostTimerRef.current) {
      clearTimeout(copyPostTimerRef.current);
    }
    copyPostTimerRef.current = setTimeout(() => setCopiedPost(false), 2200);
  }

  function buildWhatsAppMessage(shareUrl: string): string {
    return buildWhatsAppNewsShareText({
      title,
      subheadline,
      summary,
      url: shareUrl,
      whatsappChannelUrl,
    });
  }

  async function copyShareUrl() {
    const shareUrl = getShareUrl();
    const didCopy = await copyTextWithFallback(shareUrl);
    if (didCopy) {
      showCopiedBadge();
    }
  }

  async function handleCopyPostClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    const didCopy = await copyTextWithFallback(buildWhatsAppMessage(shareUrl));
    if (didCopy) {
      showCopiedPostBadge();
    }
  }

  function handleWhatsAppShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    const formattedMessage = buildWhatsAppMessage(shareUrl);
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(formattedMessage)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleFacebookShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleXShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleTelegramShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopyClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    await copyShareUrl();
  }

  async function handleNativeShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = getShareUrl();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        // Fallback to Copy Link if unsupported or cancelled
      }
    }
    await copyShareUrl();
  }

  const tileClass = cn(
    SOCIAL_TILE_BASE_CLASSES,
    isCompact ? SOCIAL_TILE_SIZE_CLASSES.compact : SOCIAL_TILE_SIZE_CLASSES.bar
  );
  const iconSizeClass = isCompact ? "h-3.5 w-3.5" : "h-[18px] w-[18px]";

  const labels = {
    whatsapp: "Share on WhatsApp",
    facebook: "Share on Facebook",
    x: "Share on X",
    telegram: "Share on Telegram",
    copy: "Copy Link",
    copied: "Copied!",
    native: "Share",
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center",
        isCompact ? "gap-1" : "gap-1.5",
        className
      )}
    >
      {!isCompact && (
        <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-zinc-600">
          Share
        </span>
      )}

      <button
        type="button"
        onClick={handleWhatsAppShare}
        aria-label={labels.whatsapp}
        title={labels.whatsapp}
        className={tileClass}
      >
        <WhatsAppLineIcon className={iconSizeClass} />
      </button>

      <button
        type="button"
        onClick={handleFacebookShare}
        aria-label={labels.facebook}
        title={labels.facebook}
        className={tileClass}
      >
        <FacebookLineIcon className={iconSizeClass} />
      </button>

      <button
        type="button"
        onClick={handleXShare}
        aria-label={labels.x}
        title={labels.x}
        className={tileClass}
      >
        <XLineIcon className={iconSizeClass} />
      </button>

      <button
        type="button"
        onClick={handleTelegramShare}
        aria-label={labels.telegram}
        title={labels.telegram}
        className={tileClass}
      >
        <TelegramLineIcon className={iconSizeClass} />
      </button>

      <div className="relative inline-flex">
        <button
          type="button"
          onClick={handleCopyClick}
          aria-label={copied ? labels.copied : labels.copy}
          title={copied ? labels.copied : labels.copy}
          className={cn(
            tileClass,
            copied &&
              "border-green-600/40 bg-green-50 text-green-600 hover:bg-green-100 hover:text-green-700"
          )}
        >
          {copied ? (
            <Check className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Link2 className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        {copied && (
          <span
            role="status"
            className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-[#101010] px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm"
          >
            {labels.copied}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleNativeShare}
        aria-label={labels.native}
        title={labels.native}
        className={tileClass}
      >
        <Share2 className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {!isCompact && (
        <button
          type="button"
          onClick={handleCopyPostClick}
          className={cn(
            "ml-1 inline-flex min-h-[34px] items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition-colors",
            copiedPost
              ? "border-emerald-600/40 bg-emerald-50 text-emerald-700"
              : "border-[#25D366]/40 bg-white text-[#128C7E] hover:border-[#25D366] hover:bg-[#25D366]/10"
          )}
        >
          {copiedPost ? (
            <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          )}
          <span>{copiedPost ? "Copied Post!" : "Copy WhatsApp Post"}</span>
        </button>
      )}

      {!isCompact && paperClip && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPaperClipOpen(true);
            }}
            className="ml-1 inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 text-xs font-semibold text-[#C8102E] transition-colors hover:border-[#C8102E] hover:bg-[#C8102E]/10"
          >
            <Newspaper className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Paper Clip</span>
          </button>

          <PaperClipGeneratorModal
            open={paperClipOpen}
            onClose={() => setPaperClipOpen(false)}
            article={paperClip}
            whatsappShareText={buildWhatsAppMessage(getShareUrl())}
          />
        </>
      )}
    </div>
  );
}
