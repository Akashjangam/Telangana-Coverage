"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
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
  ads: Advertisement[];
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

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

function normalizePlacement(raw: string): AdminPlacement {
  if ((ADMIN_AD_PLACEMENTS as readonly string[]).includes(raw)) {
    return raw as AdminPlacement;
  }
  if (raw === "sidebar_top") return "homepage_sidebar";
  if (raw === "sidebar_bottom") return "article_sidebar";
  if (raw === "in_article") return "article_in_content";
  if (raw === "footer_banner") return "footer";
  return "header_banner";
}

export function AdvertisementsManager({ ads }: AdvertisementsManagerProps) {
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
  } | null>(null);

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
    setTitle(ad.title);
    setSponsorName(ad.sponsor_name);
    setBannerImageUrl(ad.image_url);
    setTargetUrl(ad.target_url);
    setPlacement(normalizePlacement(ad.placement));
    setStartDate(toDateInputValue(ad.starts_at));
    setEndDate(toDateInputValue(ad.ends_at));
    setIsActive(ad.is_active);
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
          title: ad.title,
          sponsorName: ad.sponsor_name,
          bannerImageUrl: ad.image_url,
          targetUrl: ad.target_url,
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
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Advertisements &amp; Sponsorships
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Upload sponsor banners, assign ad placements, and schedule campaign
          dates.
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

      {/* Campaign Builder Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-5 rounded-lg border border-tc-border bg-tc-white p-4 sm:gap-6 sm:p-5 lg:grid-cols-12"
      >
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              {editingId ? "Edit Advertisement" : "Create Advertisement Campaign"}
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
                Campaign Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Sponsor Name
              </label>
              <input
                type="text"
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder="Optional (defaults to title)"
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Placement Slot *
              </label>
              <select
                value={placement}
                onChange={(e) =>
                  setPlacement(e.target.value as AdminPlacement)
                }
                className="mt-1 w-full rounded border border-tc-border bg-white px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              >
                {ADMIN_AD_PLACEMENTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {PLACEMENT_LABELS[slot]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Destination URL *
              </label>
              <input
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://sponsor-website.com"
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-tc-black">
                Banner Image URL *
              </label>
              <label className="cursor-pointer text-xs font-semibold text-tc-red hover:underline">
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
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-tc-black">
                Start Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-tc-black">
                End Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-tc-red"
              />
              <span>Campaign Active</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark disabled:opacity-60"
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
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Live Banner Preview ({PLACEMENT_LABELS[placement]})
          </p>
          <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-tc-border bg-tc-surface">
            {bannerImageUrl ? (
              <Image
                src={bannerImageUrl}
                alt={title || "Advertisement preview"}
                fill
                unoptimized
                className="object-contain"
              />
            ) : (
              <span className="px-4 text-center text-xs text-zinc-400">
                Upload or enter a banner image URL to preview
              </span>
            )}
          </div>
        </div>
      </form>

      {/* Campaigns List */}
      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {ads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Banner</th>
                  <th className="px-4 py-3">Campaign &amp; Placement</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {ads.map((ad) => (
                  <tr key={ad.id}>
                    <td className="px-4 py-3">
                      <div className="relative h-14 w-28 overflow-hidden rounded border border-tc-border bg-tc-surface">
                        <Image
                          src={ad.image_url}
                          alt={ad.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-tc-black">{ad.title}</p>
                      <p className="text-xs text-zinc-500">
                        {ad.placement} • {ad.sponsor_name}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      <p>
                        Start:{" "}
                        {ad.starts_at
                          ? formatIstDateTime(ad.starts_at, "en")
                          : "Always"}
                      </p>
                      <p>
                        End:{" "}
                        {ad.ends_at
                          ? formatIstDateTime(ad.ends_at, "en")
                          : "No end"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(ad)}
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          ad.is_active
                            ? "bg-tc-success/15 text-tc-success"
                            : "bg-zinc-200 text-zinc-700"
                        )}
                      >
                        {ad.is_active ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => startEdit(ad)}
                        className="rounded border border-tc-border px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-black"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(ad)}
                        className="rounded border border-tc-red/40 px-2.5 py-1 text-xs font-semibold text-tc-red hover:bg-tc-red hover:text-white"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            No advertisement campaigns created yet.
          </div>
        )}
      </div>
    </div>
  );
}
