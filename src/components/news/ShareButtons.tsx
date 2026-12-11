"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Link2, Share2 } from "lucide-react";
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

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5L2 22l5.125-1.344c1.469.797 3.125 1.234 4.906 1.234 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.656-3.094-1.328-5.109-4.469-5.266-4.672-.156-.203-1.25-1.672-1.25-3.188 0-1.516.797-2.266 1.078-2.578.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.531-.156.156-.313.328-.141.641.172.313.781 1.297 1.672 2.094 1.156 1.031 2.125 1.359 2.438 1.516.313.156.484.125.672-.078.188-.203.766-.891.969-1.203.203-.313.406-.266.688-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
    </svg>
  );
}

export function ShareButtons({
  title,
  url,
  locale,
  variant = "bar",
  className,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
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

  const whatsappHref = `https://api.whatsapp.com/send?text=${encodedWhatsAppText}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
  const telegramHref = `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`;

  async function handleCopy() {
    let didCopy = false;
    try {
      await navigator.clipboard.writeText(url);
      didCopy = true;
    } catch {
      try {
        const input = document.createElement("textarea");
        input.value = url;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        didCopy = document.execCommand("copy");
        document.body.removeChild(input);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch {
      // Ignore user cancellation or unsupported target errors
    }
  }

  const buttonBase = isCompact
    ? "inline-flex h-7 w-7 items-center justify-center rounded-full border border-tc-border bg-tc-white transition-colors"
    : "inline-flex h-8 min-w-9 items-center justify-center gap-1.5 rounded-full border border-tc-border bg-tc-white px-2.5 text-xs font-semibold transition-colors";

  const iconSize = isCompact ? "h-3.5 w-3.5" : "h-4 w-4";

  const labels = {
    whatsapp: isTelugu ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp",
    facebook: isTelugu ? "Facebook లో షేర్ చేయండి" : "Share on Facebook",
    x: isTelugu ? "X (Twitter) లో షేర్ చేయండి" : "Share on X",
    telegram: isTelugu ? "Telegram లో షేర్ చేయండి" : "Share on Telegram",
    copy: isTelugu ? "లింక్ కాపీ చేయండి" : "Copy Link",
    copied: isTelugu ? "కాపీ అయింది!" : "Copied!",
    native: isTelugu ? "మరిన్ని యాప్‌లలో షేర్ చేయండి" : "Share via device",
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {!isCompact && (
        <span className="mr-0.5 text-xs font-bold uppercase tracking-wider text-tc-ink-muted">
          {isTelugu ? "షేర్:" : "Share:"}
        </span>
      )}

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.whatsapp}
        title={labels.whatsapp}
        className={cn(
          buttonBase,
          "text-[#25D366] hover:border-[#25D366]/60 hover:bg-[#25D366]/10"
        )}
      >
        <WhatsAppIcon className={iconSize} />
      </a>

      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.facebook}
        title={labels.facebook}
        className={cn(
          buttonBase,
          "text-[#1877F2] hover:border-[#1877F2]/60 hover:bg-[#1877F2]/10"
        )}
      >
        <FacebookIcon className={iconSize} />
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.x}
        title={labels.x}
        className={cn(
          buttonBase,
          "text-[#101010] hover:border-[#101010]/50 hover:bg-zinc-100"
        )}
      >
        <XIcon className={iconSize} />
      </a>

      <a
        href={telegramHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={labels.telegram}
        title={labels.telegram}
        className={cn(
          buttonBase,
          "text-[#229ED9] hover:border-[#229ED9]/60 hover:bg-[#229ED9]/10"
        )}
      >
        <TelegramIcon className={iconSize} />
      </a>

      <div className="relative inline-flex">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? labels.copied : labels.copy}
          title={copied ? labels.copied : labels.copy}
          className={cn(
            buttonBase,
            copied
              ? "border-tc-success/60 bg-tc-success/10 text-tc-success"
              : "text-tc-ink-muted hover:border-tc-red/60 hover:text-tc-red"
          )}
        >
          {copied ? (
            <Check className={iconSize} aria-hidden="true" />
          ) : (
            <Link2 className={iconSize} aria-hidden="true" />
          )}
        </button>

        {copied && (
          <span
            role="status"
            className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-tc-black px-2 py-0.5 text-[11px] font-semibold text-tc-white shadow-sm"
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
          className={cn(
            buttonBase,
            "text-tc-ink-muted hover:border-tc-red/60 hover:text-tc-red"
          )}
        >
          <Share2 className={iconSize} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
