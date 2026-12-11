"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  deleteVideoAction,
  saveVideoAction,
} from "@/lib/admin/media-ads-actions";
import { cn } from "@/lib/utils/cn";
import { getYouTubeThumbnailUrl } from "@/lib/utils/youtube";
import type { Category, Video } from "@/types/database";

interface VideosManagerProps {
  videos: Video[];
  categories: Category[];
}

export function VideosManager({ videos, categories }: VideosManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [editingId, setEditingId] = useState<string>("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [titleTe, setTitleTe] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const previewThumb = getYouTubeThumbnailUrl(youtubeUrl, "hqdefault");
  const categoryMap = new Map(categories.map((c) => [c.id, c.name_en]));

  function resetForm() {
    setEditingId("");
    setYoutubeUrl("");
    setTitleTe("");
    setTitleEn("");
    setCategoryId("");
    setDisplayOrder(0);
    setIsFeatured(false);
    setIsPublished(true);
  }

  function startEdit(video: Video) {
    setEditingId(video.id);
    setYoutubeUrl(video.youtube_url);
    setTitleTe(video.title_te);
    setTitleEn(video.title_en);
    setCategoryId(video.category_id ?? "");
    setDisplayOrder(video.display_order ?? 0);
    setIsFeatured(video.is_featured);
    setIsPublished(video.is_published);
    setBanner(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await saveVideoAction({
          id: editingId || undefined,
          youtubeUrl,
          titleTe,
          titleEn,
          categoryId,
          isFeatured,
          isPublished,
          displayOrder: Number(displayOrder) || 0,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        resetForm();
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to save video."),
        });
      }
    });
  }

  function handleQuickToggle(video: Video, field: "isFeatured" | "isPublished") {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveVideoAction({
          id: video.id,
          youtubeUrl: video.youtube_url,
          titleTe: video.title_te,
          titleEn: video.title_en,
          categoryId: video.category_id ?? "",
          isFeatured:
            field === "isFeatured" ? !video.is_featured : video.is_featured,
          isPublished:
            field === "isPublished" ? !video.is_published : video.is_published,
          displayOrder: video.display_order ?? 0,
        });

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
          text: formatAdminError(err, "Unable to update video."),
        });
      }
    });
  }

  function handleDelete(video: Video) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete video "${video.title_en}"?`)
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteVideoAction(video.id);
        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          if (editingId === video.id) resetForm();
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to delete video."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          YouTube Videos Manager
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Add, edit, reorder, feature, and publish YouTube news bulletins for
          the homepage and Video Gallery.
        </p>
      </div>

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

      {/* Add / Edit Video Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-lg border border-tc-border bg-tc-white p-5 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              {editingId ? "Edit Video" : "Add YouTube Video"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-tc-red hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-tc-black">
                YouTube URL or Video ID *
              </label>
              <input
                type="text"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border bg-white px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              >
                <option value="">-- General / None --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name_en} ({cat.name_te})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Telugu Title *
              </label>
              <input
                type="text"
                required
                lang="te"
                value={titleTe}
                onChange={(e) => setTitleTe(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-tc-black">
                English Title *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className="mr-2 text-xs font-semibold text-tc-black">
                Display Order:
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-20 rounded border border-tc-border px-2.5 py-1 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-tc-red"
              />
              <span>Featured</span>
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-tc-red"
              />
              <span>Published</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="ml-auto rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark disabled:opacity-60"
            >
              {isPending
                ? "Saving..."
                : editingId
                  ? "Update Video"
                  : "+ Add Video"}
            </button>
          </div>
        </div>

        {/* Thumbnail Preview */}
        <div className="lg:col-span-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            YouTube Thumbnail Preview
          </p>
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-tc-border bg-tc-surface">
            {previewThumb ? (
              <Image
                src={previewThumb}
                alt="YouTube thumbnail preview"
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-zinc-400">
                Enter a valid YouTube URL to preview thumbnail
              </div>
            )}
          </div>
        </div>
      </form>

      {/* Videos Grid */}
      {videos.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const thumb =
              video.thumbnail_url ||
              getYouTubeThumbnailUrl(video.youtube_video_id, "hqdefault");
            return (
              <article
                key={video.id}
                className="flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white"
              >
                <div className="relative aspect-video w-full bg-tc-black">
                  {thumb && (
                    <Image
                      src={thumb}
                      alt={video.title_en}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  )}
                  <span className="absolute left-2 top-2 rounded bg-tc-black/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                    #{video.display_order ?? 0}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 text-xs">
                  <div>
                    <p className="font-bold text-tc-black">{video.title_en}</p>
                    <p className="mt-0.5 text-tc-ink-muted" lang="te">
                      {video.title_te}
                    </p>
                    {video.category_id && (
                      <p className="mt-1 text-zinc-500">
                        Category:{" "}
                        {categoryMap.get(video.category_id) ?? "General"}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-tc-border pt-3">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickToggle(video, "isPublished")}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-semibold",
                        video.is_published
                          ? "bg-tc-success/15 text-tc-success"
                          : "bg-zinc-200 text-zinc-700"
                      )}
                    >
                      {video.is_published ? "Published" : "Hidden"}
                    </button>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickToggle(video, "isFeatured")}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-semibold",
                        video.is_featured
                          ? "bg-tc-red/15 text-tc-red"
                          : "bg-zinc-100 text-zinc-600"
                      )}
                    >
                      {video.is_featured ? "Featured ★" : "Feature"}
                    </button>

                    <div className="ml-auto flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(video)}
                        className="rounded border border-tc-border px-2.5 py-1 font-semibold text-tc-black hover:border-tc-black"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(video)}
                        className="rounded border border-tc-red/40 px-2.5 py-1 font-semibold text-tc-red hover:bg-tc-red hover:text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-white p-8 text-center text-sm text-tc-ink-muted">
          No YouTube videos added yet.
        </div>
      )}
    </div>
  );
}
