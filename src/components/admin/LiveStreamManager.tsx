"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import { saveLiveStreamAction } from "@/lib/admin/media-ads-actions";
import { cn } from "@/lib/utils/cn";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";
import type { LiveStream } from "@/types/database";

interface LiveStreamManagerProps {
  initialStream: LiveStream | null;
}

export function LiveStreamManager({ initialStream }: LiveStreamManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [youtubeUrl, setYoutubeUrl] = useState(
    initialStream?.youtube_url ?? ""
  );
  const [titleTe, setTitleTe] = useState(
    initialStream?.title_te ?? "తెలంగాణ కవరేజ్ లైవ్ టీవీ"
  );
  const [titleEn, setTitleEn] = useState(
    initialStream?.title_en ?? "Telangana Coverage Live TV"
  );
  const [isActive, setIsActive] = useState(initialStream?.is_live ?? false);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const embedUrl = getYouTubeEmbedUrl(youtubeUrl);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await saveLiveStreamAction({
          youtubeUrl,
          titleTe,
          titleEn,
          isActive,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to update live stream."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            YouTube Live TV Broadcast Control
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Configure the active YouTube Live stream, bilingual broadcast
            titles, and ON AIR / OFF AIR status.
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-2 rounded px-4 py-1.5 text-xs font-bold uppercase tracking-wider",
            isActive
              ? "bg-[#C8102E] text-white"
              : "bg-zinc-200 text-zinc-700"
          )}
        >
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              isActive ? "animate-pulse bg-white" : "bg-zinc-500"
            )}
          />
          {isActive ? "ON AIR" : "OFF AIR"}
        </span>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-6"
        >
          <div className="border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Stream Configuration
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              YouTube Live URL or Video ID *
            </label>
            <input
              type="text"
              required
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/live/... or watch?v=..."
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Broadcast Title (Telugu) *
            </label>
            <input
              type="text"
              required
              lang="te"
              value={titleTe}
              onChange={(e) => setTitleTe(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Broadcast Title (English) *
            </label>
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div className="flex items-center justify-between rounded border border-zinc-200 bg-[#F4F4F5] p-3.5">
            <div>
              <p className="text-sm font-bold text-[#121212]">
                Broadcast Status
              </p>
              <p className="text-xs text-zinc-600">
                Toggle ON AIR to show this stream on the homepage &amp; Live TV
                page.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              className={cn(
                "rounded px-4 py-1.5 text-xs font-bold uppercase transition-colors",
                isActive
                  ? "bg-[#C8102E] text-white"
                  : "bg-zinc-300 text-zinc-800"
              )}
            >
              {isActive ? "ON AIR" : "OFF AIR"}
            </button>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded bg-[#C8102E] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
          >
            {isPending ? "Updating..." : "Save Live Broadcast Settings"}
          </button>
        </form>

        {/* Live Embed Preview */}
        <div className="rounded border border-zinc-200 bg-[#121212] p-4 text-white lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              youtube-nocookie.com Embed Preview
            </span>
            <span className="text-xs text-zinc-400">
              {embedUrl ? "Valid YouTube Stream" : "Enter valid URL"}
            </span>
          </div>

          <div className="aspect-video w-full overflow-hidden rounded bg-zinc-900">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                title={titleEn || "Live stream preview"}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-zinc-400">
                Enter a valid YouTube Live URL or 11-character video ID to
                preview the broadcast player.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
