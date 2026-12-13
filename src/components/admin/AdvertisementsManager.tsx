"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  ADMIN_AD_PLACEMENTS,
  deleteAdvertisementAction,
  saveAdvertisementAction,
} from "@/lib/admin/media-ads-actions";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";
import { uploadImageViaApi } from "@/lib/utils/upload-client";
import type { Advertisement } from "@/types/database";

interface AdvertisementsManagerProps {
  initialAds?: Advertisement[];
  initialError?: string | null;
}

type AdminPlacement = (typeof ADMIN_AD_PLACEMENTS)[number];

const PLACEMENT_LABELS: Record<AdminPlacement, string> = {
  header_banner: "Header Banner (728×90)",
  homepage_sidebar: "Homepage Sidebar (300×250)",
  homepage_in_feed: "Homepage In-Feed",
  article_sidebar: "Article Sidebar (300×250)",
  article_in_content: "Article In-Content",
  footer: "Footer Banner",
};

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso || typeof iso !== "string" || !iso.trim()) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

function formatScheduleDate(
  iso: string | null | undefined,
  fallback: string
): string {
  if (!iso || typeof iso !== "string" || !iso.trim()) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  try {
    return formatIstDateTime(d, "en") || fallback;
  } catch {
    return fallback;
  }
}

function isRenderableImageSrc(src: string | null | undefined): boolean {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("blob:")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function normalizePlacement(raw: string | null | undefined): AdminPlacement {
  if (raw && (ADMIN_AD_PLACEMENTS as readonly string[]).includes(raw)) {
    return raw as AdminPlacement;
  }
  if (raw === "sidebar_top") return "homepage_sidebar";
  if (raw === "sidebar_bottom") return "article_sidebar";
  if (raw === "in_article") return "article_in_content";
  if (raw === "footer_banner") return "footer";
  return "header_banner";
}

export function AdvertisementsManager({
  initialAds,
  initialError = null,
}: AdvertisementsManagerProps) {
  const safeInitialAds = Array.isArray(initialAds) ? initialAds : [];
  const [ads, setAds] = useState<Advertisement[]>(safeInitialAds);
  const [prevInitialAds, setPrevInitialAds] = useState<
    Advertisement[] | undefined
  >(initialAds);

  if (initialAds !== prevInitialAds) {
    setPrevInitialAds(initialAds);
    setAds(safeInitialAds);
  }

  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [sponsorName, setSponsorName] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [placement, setPlacement] = useState<AdminPlacement>("header_banner");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(initialError ? { type: "error", text: initialError } : null);

  function resetForm() {
    setEditingId("");
    setTitle("");
    setSponsorName("");
    setBannerImageUrl("");
    setTargetUrl("");
    setPlacement("header_banner");
    setStartDate("");
    setEndDate("");
    setIsActive(true);
  }

  function startEdit(ad: Advertisement) {
    setEditingId(ad.id);
    setTitle(ad.title ?? "");
    setSponsorName(ad.sponsor_name ?? "");
    setBannerImageUrl(ad.image_url ?? "");
    setTargetUrl(ad.target_url ?? "");
    setPlacement(normalizePlacement(ad.placement));
    setStartDate(toDateInputValue(ad.starts_at));
    setEndDate(toDateInputValue(ad.ends_at));
    setIsActive(Boolean(ad.is_active));
    setBanner(null);
  }

  async function handleBannerUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setUploading(true);
    try {
      const uploaded = await uploadImageViaApi(file, { folder: "ad-banners" });
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setBannerImageUrl(uploaded.url);
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await saveAdvertisementAction({
          id: editingId || undefined,
          title,
          sponsorName,
          bannerImageUrl,
          targetUrl,
          placement,
          startDate,
          endDate,
          isActive,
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
          text: formatAdminError(err, "Unable to save advertisement."),
        });
      }
    });
  }

  function handleToggleActive(ad: Advertisement) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveAdvertisementAction({
          id: ad.id,
          title: ad.title ?? "",
          sponsorName: ad.sponsor_name ?? "",
          bannerImageUrl: ad.image_url ?? "",
          targetUrl: ad.target_url ?? "",
          placement: normalizePlacement(ad.placement),
          startDate: ad.starts_at ?? "",
          endDate: ad.ends_at ?? "",
          isActive: !ad.is_active,
        });

        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          setAds((prev) =>
            Array.isArray(prev)
              ? prev.map((item) =>
                  item.id === ad.id
                    ? { ...item, is_active: !item.is_active }
                    : item
                )
              : []
          );
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to toggle advertisement."),
        });
      }
    });
  }

  function handleDelete(ad: Advertisement) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete advertisement "${ad.title}"?`)
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteAdvertisementAction(ad.id);
        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          setAds((prev) =>
            Array.isArray(prev) ? prev.filter((item) => item.id !== ad.id) : []
          );
          if (editingId === ad.id) resetForm();
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to delete advertisement."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Advertisements &amp; Sponsorships
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Upload sponsor banners, assign ad placements, and schedule campaign
            dates.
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

      {/* Campaign Builder Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-5 rounded border border-zinc-200 bg-white p-4 sm:gap-6 sm:p-5 lg:grid-cols-12"
      >
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              {editingId ? "Edit Advertisement" : "Create Advertisement Campaign"}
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
                Campaign Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Sponsor Name
              </label>
              <input
                type="text"
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder="Optional (defaults to title)"
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Placement Slot *
              </label>
              <select
                value={placement}
                onChange={(e) =>
                  setPlacement(e.target.value as AdminPlacement)
                }
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              >
                {(Array.isArray(ADMIN_AD_PLACEMENTS)
                  ? ADMIN_AD_PLACEMENTS
                  : []
                ).map((slot) => (
                  <option key={slot} value={slot}>
                    {PLACEMENT_LABELS[slot] ?? slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Destination URL *
              </label>
              <input
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://sponsor-website.com"
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Banner Image URL *
              </label>
              <label className="cursor-pointer text-xs font-bold text-[#C8102E] hover:underline">
                {uploading ? "Uploading..." : "Upload Image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  disabled={uploading}
                  onChange={handleBannerUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              required
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
              placeholder="Upload above or paste image URL..."
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Start Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                End Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-[#121212]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Campaign Active</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
            >
              {isPending
                ? "Saving..."
                : editingId
                  ? "Update Ad"
                  : "+ Save Campaign"}
            </button>
          </div>
        </div>

        {/* Live Banner Preview */}
        <div className="min-w-0 space-y-2 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Live Banner Preview ({PLACEMENT_LABELS[placement] ?? placement})
          </p>
          <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded border border-dashed border-zinc-200 bg-[#F4F4F5]">
            {isRenderableImageSrc(bannerImageUrl) ? (
              <Image
                src={bannerImageUrl.trim()}
                alt={title || "Advertisement preview"}
                fill
                unoptimized
                className="object-contain"
              />
            ) : (
              <span className="px-4 text-center text-xs text-zinc-500">
                {bannerImageUrl.trim()
                  ? "Enter a valid https://, http://, or /... image URL to preview"
                  : "Upload or enter a banner image URL to preview"}
              </span>
            )}
          </div>
        </div>
      </form>

      {/* Campaigns List */}
      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {Array.isArray(ads) && ads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Banner</th>
                  <th className="px-4 py-3">Campaign &amp; Placement</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {(Array.isArray(ads) ? ads : []).map((ad) => {
                  const normalizedSlot = normalizePlacement(ad.placement);
                  const safeImage = isRenderableImageSrc(ad.image_url)
                    ? (ad.image_url ?? "").trim()
                    : null;
                  return (
                  <tr key={ad.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="relative flex h-14 w-28 items-center justify-center overflow-hidden rounded border border-zinc-200 bg-[#F4F4F5]">
                        {safeImage ? (
                          <Image
                            src={safeImage}
                            alt={ad.title || "Advertisement banner"}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                            No image
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#121212]">
                        {ad.title || "Untitled Campaign"}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {PLACEMENT_LABELS[normalizedSlot]}
                        {ad.sponsor_name ? ` • ${ad.sponsor_name}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-zinc-500">
                      <p>
                        Start: {formatScheduleDate(ad.starts_at, "Always")}
                      </p>
                      <p>
                        End: {formatScheduleDate(ad.ends_at, "No end")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(ad)}
                        className={cn(
                          "rounded px-2.5 py-0.5 text-[11px] font-bold",
                          ad.is_active
                            ? "bg-emerald-600 text-white"
                            : "bg-zinc-200 text-zinc-700"
                        )}
                      >
                        {ad.is_active ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="space-x-2 px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(ad)}
                        className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-[#121212] hover:border-[#121212]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(ad)}
                        className="rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-white"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-zinc-600">
            No advertisement campaigns created yet.
          </div>
        )}
      </div>
    </div>
  );
}
