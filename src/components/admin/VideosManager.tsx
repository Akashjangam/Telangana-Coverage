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
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            YouTube Videos Manager
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Add, edit, reorder, feature, and publish YouTube news bulletins for
            the homepage and Video Gallery.
          </p>
        </div>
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

      {/* Add / Edit Video Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-5 rounded border border-zinc-200 bg-white p-5 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              {editingId ? "Edit Video" : "Add YouTube Video"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-[#C8102E] hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                YouTube URL or Video ID *
              </label>
              <input
                type="text"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Telugu Title *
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
                English Title *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className="mr-2 text-xs font-bold uppercase tracking-wider text-[#121212]">
                Display Order:
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-20 rounded border border-zinc-200 bg-white px-2.5 py-1 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-[#121212]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Featured</span>
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-[#121212]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Published</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="ml-auto rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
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
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-600">
            YouTube Thumbnail Preview
          </p>
          <div className="relative aspect-video w-full overflow-hidden rounded border border-zinc-200 bg-[#F4F4F5]">
            {previewThumb ? (
              <Image
                src={previewThumb}
                alt="YouTube thumbnail preview"
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-zinc-500">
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
                className="flex flex-col overflow-hidden rounded border border-zinc-200 bg-white"
              >
                <div className="relative aspect-video w-full bg-[#121212]">
                  {thumb && (
                    <Image
                      src={thumb}
                      alt={video.title_en}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  )}
                  <span className="absolute left-2 top-2 rounded bg-[#121212]/85 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                    #{video.display_order ?? 0}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 text-xs">
                  <div>
                    <p className="font-bold text-[#121212]">{video.title_en}</p>
                    <p className="mt-0.5 text-zinc-600" lang="te">
                      {video.title_te}
                    </p>
                    {video.category_id && (
                      <p className="mt-1 text-zinc-500">
                        Category:{" "}
                        {categoryMap.get(video.category_id) ?? "General"}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-200 pt-3">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickToggle(video, "isPublished")}
                      className={cn(
                        "rounded px-2.5 py-0.5 font-bold",
                        video.is_published
                          ? "bg-emerald-600 text-white"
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
                        "rounded px-2.5 py-0.5 font-bold",
                        video.is_featured
                          ? "bg-[#C8102E] text-white"
                          : "bg-[#F4F4F5] text-zinc-600"
                      )}
                    >
                      {video.is_featured ? "Featured ★" : "Feature"}
                    </button>

                    <div className="ml-auto flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(video)}
                        className="rounded border border-zinc-200 bg-white px-2.5 py-1 font-bold text-[#121212] hover:border-[#121212]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(video)}
                        className="rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-white"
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
        <div className="rounded border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
          No YouTube videos added yet.
        </div>
      )}
    </div>
  );
}
