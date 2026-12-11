"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import {
  FacebookLineIcon,
  InstagramLineIcon,
  SOCIAL_TILE_BASE_CLASSES,
  SOCIAL_TILE_SIZE_CLASSES,
  WhatsAppLineIcon,
  XLineIcon,
} from "@/components/shared/social-icons";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

interface ShareButtonsProps {
  title: string;
  url: string;
  locale: Locale;
  variant?: "bar" | "compact";
  className?: string;
}

const subscribeNoop = () => () => {};
const getNativeShareSupport = () =>
  typeof navigator !== "undefined" && typeof navigator.share === "function";
const getServerNativeShareSupport = () => false;

type CopiedSource = "instagram" | "copy" | null;

async function copyUrlToClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const input = document.createElement("textarea");
      input.value = value;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(input);
      return copied;
    } catch {
      return false;
    }
  }
}

export function ShareButtons({
  title,
  url,
  locale,
  variant = "bar",
  className,
}: ShareButtonsProps) {
  const [copiedSource, setCopiedSource] = useState<CopiedSource>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canNativeShare = useSyncExternalStore(
    subscribeNoop,
    getNativeShareSupport,
    getServerNativeShareSupport
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isTelugu = locale === "te";
  const isCompact = variant === "compact";

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const encodedWhatsAppText = encodeURIComponent(`${title}\n${url}`);

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const whatsappHref = `https://api.whatsapp.com/send?text=${encodedWhatsAppText}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;

  async function handleCopyFor(source: "instagram" | "copy") {
    const didCopy = await copyUrlToClipboard(url);
    if (didCopy) {
      setCopiedSource(source);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopiedSource(null), 2000);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch {
      // Ignore cancelled native share dialog
    }
  }

  const tileClass = cn(
    SOCIAL_TILE_BASE_CLASSES,
    isCompact ? SOCIAL_TILE_SIZE_CLASSES.compact : SOCIAL_TILE_SIZE_CLASSES.bar
  );
  const iconSizeClass = isCompact ? "h-3.5 w-3.5" : "h-[18px] w-[18px]";

  const labels = {
    facebook: isTelugu ? "Facebook లో షేర్ చేయండి" : "Share on Facebook",
    whatsapp: isTelugu ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp",
    x: isTelugu ? "X (Twitter) లో షేర్ చేయండి" : "Share on X (Twitter)",
    instagram: isTelugu
      ? "Instagram కోసం లింక్ కాపీ చేయండి"
      : "Copy link for Instagram",
    instagramCopied: isTelugu
      ? "Instagram కోసం కాపీ అయింది"
      : "Copied for Instagram",
    copy: isTelugu ? "లింక్ కాపీ చేయండి" : "Copy link",
    copied: isTelugu ? "కాపీ అయింది" : "Copied",
    native: isTelugu ? "మరిన్ని యాప్‌లలో షేర్ చేయండి" : "Share via device",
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
          {isTelugu ? "షేర్" : "Share"}
        </span>
      )}

      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.facebook}
        title={labels.facebook}
        className={tileClass}
      >
        <FacebookLineIcon className={iconSizeClass} />
      </a>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.whatsapp}
        title={labels.whatsapp}
        className={tileClass}
      >
        <WhatsAppLineIcon className={iconSizeClass} />
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.x}
        title={labels.x}
        className={tileClass}
      >
        <XLineIcon className={iconSizeClass} />
      </a>

      <div className="relative inline-flex">
        <button
          type="button"
          onClick={() => handleCopyFor("instagram")}
          aria-label={
            copiedSource === "instagram"
              ? labels.instagramCopied
              : labels.instagram
          }
          title={
            copiedSource === "instagram"
              ? labels.instagramCopied
              : labels.instagram
          }
          className={cn(
            tileClass,
            copiedSource === "instagram" && "bg-[#16A34A] hover:bg-[#16A34A]"
          )}
        >
          {copiedSource === "instagram" ? (
            <Check className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <InstagramLineIcon className={iconSizeClass} />
          )}
        </button>

        {copiedSource === "instagram" && (
          <span
            role="status"
            className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap bg-[#101010] px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm"
          >
            {labels.instagramCopied}
          </span>
        )}
      </div>

      <div className="relative inline-flex">
        <button
          type="button"
          onClick={() => handleCopyFor("copy")}
          aria-label={copiedSource === "copy" ? labels.copied : labels.copy}
          title={copiedSource === "copy" ? labels.copied : labels.copy}
          className={cn(
            tileClass,
            copiedSource === "copy" && "bg-[#16A34A] hover:bg-[#16A34A]"
          )}
        >
          {copiedSource === "copy" ? (
            <Check className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Link2 className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        {copiedSource === "copy" && (
          <span
            role="status"
            className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap bg-[#101010] px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm"
          >
            {labels.copied}
          </span>
        )}
      </div>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          aria-label={labels.native}
          title={labels.native}
          className={tileClass}
        >
          <Share2 className={iconSizeClass} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
