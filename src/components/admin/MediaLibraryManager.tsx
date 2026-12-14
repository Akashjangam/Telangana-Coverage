"use client";

import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import { deleteMediaAction } from "@/lib/admin/governance-actions";
import type { AdminMediaListItem } from "@/lib/admin/governance-queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";
import { isVideoMediaUrl } from "@/lib/utils/media";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";

interface MediaLibraryManagerProps {
  mediaItems: AdminMediaListItem[];
  initialSearch: string;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryManager({
  mediaItems,
  initialSearch,
}: MediaLibraryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setBanner(null);
    setUploadProgress(0);
    setUploading(true);
    try {
      let uploadedCount = 0;
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const uploaded = await uploadMediaViaApi(file, {
          onProgress: (percent) => {
            const overall = Math.round(((i + percent / 100) / files.length) * 100);
            setUploadProgress(overall);
          },
        });
        if (!uploaded.ok) {
          setBanner({ type: "error", text: uploaded.error });
          return;
        }
        uploadedCount += 1;
      }

      setBanner({
        type: "success",
        text: `Uploaded ${uploadedCount} media asset(s).`,
      });
      router.refresh();
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  async function handleCopyUrl(item: AdminMediaListItem) {
    try {
      await navigator.clipboard.writeText(item.public_url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  function handleDelete(item: AdminMediaListItem) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Permanently delete "${item.file_name}"?`)
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteMediaAction(item.id);
        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to delete media asset."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Media Library
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Browse, upload, copy URLs, and manage newsroom assets stored in
            Cloudinary.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22]">
          {uploading && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          <span>
            {uploading ? `Uploading ${uploadProgress}%` : "+ Upload Image / Video"}
          </span>
          <input
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
            multiple
            disabled={uploading}
            onChange={handleUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Search Bar */}
      <form action="/admin/media" method="get" className="flex max-w-md gap-2">
        <input
          type="search"
          name="q"
          defaultValue={initialSearch}
          placeholder="Filter by file name..."
          className="flex-1 rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
        <button
          type="submit"
          className="rounded border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
        >
          Filter
        </button>
      </form>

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

      {mediaItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {mediaItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded border border-zinc-200 bg-white"
            >
              <div className="relative aspect-video w-full border-b border-zinc-200 bg-[#F4F4F5]">
                {isVideoMediaUrl(item.public_url, item.mime_type) ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={item.public_url}
                    className="h-full w-full bg-black object-cover"
                  />
                ) : (
                  <Image
                    src={item.public_url}
                    alt={item.alt_text_en || item.file_name}
                    fill
                    unoptimized
                    className="object-contain p-1"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5 text-xs">
                <div>
                  <p className="truncate font-bold text-[#121212]">
                    {item.file_name}
                  </p>
                  <p className="mt-1 tabular-nums text-zinc-500">
                    {item.mime_type} • {formatFileSize(item.size_bytes)}
                  </p>
                  <p className="mt-0.5 truncate text-zinc-500">
                    Uploader: {item.uploaderName}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-zinc-400">
                    {formatIstDateTime(item.created_at, "en")}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-zinc-200 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item)}
                    className="flex-1 rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 font-bold text-[#121212] hover:border-[#121212]"
                  >
                    {copiedId === item.id ? "Copied!" : "Copy URL"}
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(item)}
                    className="rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-white disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
          No media assets found. Upload images above or via the article editor.
        </div>
      )}
    </div>
  );
}
