"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";

interface ShareButtonsProps {
  title: string;
  url: string;
  locale: Locale;
}

export function ShareButtons({ title, url, locale }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const isTelugu = locale === "te";

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const whatsappHref = `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
        {isTelugu ? "షేర్ చేయండి:" : "Share:"}
      </span>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
      >
        <span>WhatsApp</span>
      </a>

      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded bg-[#1877F2] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
      >
        <span>Facebook</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-xs font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
      >
        <span>
          {copied
            ? isTelugu
              ? "లింక్ కాపీ అయింది!"
              : "Link Copied!"
            : isTelugu
              ? "లింక్ కాపీ"
              : "Copy Link"}
        </span>
      </button>
    </div>
  );
}
