"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  FacebookLineIcon,
  TelegramLineIcon,
  WhatsAppLineIcon,
  XLineIcon,
} from "@/components/shared/social-icons";
import type { Locale } from "@/i18n/config";

interface FloatingSocialRailProps {
  locale: Locale;
}

export function FloatingSocialRail({ locale }: FloatingSocialRailProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTelugu = locale === "te";

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function getPageShareContext(): { url: string; title: string } {
    if (typeof window === "undefined") {
      return { url: "", title: "Telangana Coverage" };
    }
    return {
      url: window.location.href,
      title: document.title || "Telangana Coverage",
    };
  }

  function handleWhatsApp() {
    const { url, title } = getPageShareContext();
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}\n${url}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleFacebook() {
    const { url } = getPageShareContext();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleX() {
    const { url, title } = getPageShareContext();
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleTelegram() {
    const { url, title } = getPageShareContext();
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopy() {
    const { url } = getPageShareContext();
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard rejection
    }
  }

  const buttonClass =
    "flex h-10 w-10 items-center justify-center border-b border-tc-border last:border-b-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tc-red";

  return (
    <aside
      aria-label={isTelugu ? "వార్త షేర్ బటన్లు" : "Quick page share"}
      className="hidden xl:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 flex-col overflow-hidden rounded-r-md border border-l-0 border-tc-border bg-white shadow-md"
    >
      <button
        type="button"
        onClick={handleWhatsApp}
        aria-label={isTelugu ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp"}
        title={isTelugu ? "WhatsApp లో షేర్" : "Share on WhatsApp"}
        className={`${buttonClass} text-[#16A34A] hover:bg-[#16A34A] hover:text-white`}
      >
        <WhatsAppLineIcon className="h-[18px] w-[18px]" />
      </button>

      <button
        type="button"
        onClick={handleFacebook}
        aria-label={isTelugu ? "Facebook లో షేర్ చేయండి" : "Share on Facebook"}
        title={isTelugu ? "Facebook లో షేర్" : "Share on Facebook"}
        className={`${buttonClass} text-[#1877F2] hover:bg-[#1877F2] hover:text-white`}
      >
        <FacebookLineIcon className="h-[18px] w-[18px]" />
      </button>

      <button
        type="button"
        onClick={handleX}
        aria-label={isTelugu ? "X లో షేర్ చేయండి" : "Share on X"}
        title={isTelugu ? "X లో షేర్" : "Share on X"}
        className={`${buttonClass} text-[#101010] hover:bg-[#101010] hover:text-white`}
      >
        <XLineIcon className="h-[18px] w-[18px]" />
      </button>

      <button
        type="button"
        onClick={handleTelegram}
        aria-label={isTelugu ? "Telegram లో షేర్ చేయండి" : "Share on Telegram"}
        title={isTelugu ? "Telegram లో షేర్" : "Share on Telegram"}
        className={`${buttonClass} text-[#0088CC] hover:bg-[#0088CC] hover:text-white`}
      >
        <TelegramLineIcon className="h-[18px] w-[18px]" />
      </button>

      <button
        type="button"
        onClick={handleCopy}
        aria-label={
          copied
            ? isTelugu
              ? "లింక్ కాపీ అయింది"
              : "Link copied"
            : isTelugu
              ? "లింక్ కాపీ చేయండి"
              : "Copy page link"
        }
        title={
          copied
            ? isTelugu
              ? "కాపీ అయింది!"
              : "Copied!"
            : isTelugu
              ? "లింక్ కాపీ"
              : "Copy link"
        }
        className={`${buttonClass} ${
          copied
            ? "bg-[#16A34A] text-white"
            : "text-zinc-700 hover:bg-[#8B1117] hover:text-white"
        }`}
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </aside>
  );
}
