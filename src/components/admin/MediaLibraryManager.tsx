"use client";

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
    setUploading(true);
    try {
      let uploadedCount = 0;
      for (const file of files) {
        const uploaded = await uploadMediaViaApi(file);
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            Media Library
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Browse, upload, copy URLs, and manage newsroom assets stored in
            Cloudinary.
          </p>
        </div>

        <label className="cursor-pointer rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-tc-red-dark">
          {uploading ? "Uploading..." : "+ Upload Image / Video"}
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
          className="flex-1 rounded-md border border-tc-border bg-white px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-md border border-tc-border bg-tc-white px-4 py-2 text-sm font-semibold text-tc-black hover:border-tc-red"
        >
          Filter
        </button>
      </form>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded-lg border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-tc-success/40 bg-tc-success/10 text-tc-success"
              : "border-tc-red/40 bg-tc-red/10 text-tc-red"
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
              className="flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white"
            >
              <div className="relative aspect-video w-full border-b border-tc-border bg-tc-surface">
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
                    className="object-cover"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5 text-xs">
                <div>
                  <p className="truncate font-bold text-tc-black">
                    {item.file_name}
                  </p>
                  <p className="mt-1 text-zinc-500">
                    {item.mime_type} • {formatFileSize(item.size_bytes)}
                  </p>
                  <p className="mt-0.5 truncate text-zinc-500">
                    Uploader: {item.uploaderName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    {formatIstDateTime(item.created_at, "en")}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-tc-border pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item)}
                    className="flex-1 rounded border border-tc-border bg-tc-surface px-2.5 py-1 font-semibold text-tc-black hover:border-tc-black"
                  >
                    {copiedId === item.id ? "Copied!" : "Copy URL"}
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(item)}
                    className="rounded border border-tc-red/40 px-2.5 py-1 font-semibold text-tc-red hover:bg-tc-red hover:text-white disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-white p-8 text-center text-sm text-tc-ink-muted">
          No media assets found. Upload images above or via the article editor.
        </div>
      )}
    </div>
  );
}
