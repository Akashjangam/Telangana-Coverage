"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent } from "react";
import { saveOwnerArticleAction } from "@/lib/admin/actions";
import { formatAdminError } from "@/lib/admin/error-utils";
import { cn } from "@/lib/utils/cn";
import { isVideoMediaUrl } from "@/lib/utils/media";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";
import type { ArticleStatus, Category, District } from "@/types/database";

export interface OwnerEditorGalleryItem {
  id: string;
  url: string;
  fileName: string;
}

export interface OwnerArticleInitialData {
  id: string;
  status: ArticleStatus;
  categoryId: string;
  districtId: string;
  featuredImageUrl: string;
  featuredMediaId: string;
  galleryMedia: OwnerEditorGalleryItem[];
  youtubeUrl: string;
  isBreaking: boolean;
  isLead: boolean;
  isSupporting: boolean;
  te: {
    title: string;
    subtitle: string;
    summary: string;
    content: string;
  };
  en: {
    title: string;
    subtitle: string;
    summary: string;
    content: string;
  };
}

interface OwnerArticleEditorFormProps {
  mode: "create" | "edit";
  districts: District[];
  categories: Category[];
  initialData?: OwnerArticleInitialData;
}

interface LanguageDraft {
  title: string;
  subtitle: string;
  summary: string;
  content: string;
}

export function OwnerArticleEditorForm({
  mode,
  districts,
  categories,
  initialData,
}: OwnerArticleEditorFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId || categories[0]?.id || ""
  );
  const [districtId, setDistrictId] = useState(initialData?.districtId || "");
  const [featuredImageUrl, setFeaturedImageUrl] = useState(
    initialData?.featuredImageUrl || ""
  );
  const [featuredMediaId, setFeaturedMediaId] = useState(
    initialData?.featuredMediaId || ""
  );
  const [galleryMedia, setGalleryMedia] = useState<OwnerEditorGalleryItem[]>(
    initialData?.galleryMedia || []
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialData?.youtubeUrl || "");
  const [isBreaking, setIsBreaking] = useState(
    initialData?.isBreaking ?? false
  );
  const [isLead, setIsLead] = useState(initialData?.isLead ?? false);
  const [isSupporting, setIsSupporting] = useState(
    initialData?.isSupporting ?? false
  );

  const [te, setTe] = useState<LanguageDraft>(
    initialData?.te ?? { title: "", subtitle: "", summary: "", content: "" }
  );
  const [en, setEn] = useState<LanguageDraft>(
    initialData?.en ?? { title: "", subtitle: "", summary: "", content: "" }
  );

  const [uploadingFeatured, setUploadingFeatured] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const youtubeEmbedUrl = getYouTubeEmbedUrl(youtubeUrl);

  async function handleFeaturedUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setUploadingFeatured(true);
    try {
      const uploaded = await uploadMediaViaApi(file);
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setFeaturedImageUrl(uploaded.url);
      setFeaturedMediaId(uploaded.mediaId ?? "");
    } finally {
      setUploadingFeatured(false);
    }
  }

  async function handleGalleryUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setBanner(null);
    setUploadingGallery(true);
    try {
      for (const file of files) {
        const uploaded = await uploadMediaViaApi(file);
        if (!uploaded.ok) {
          setBanner({ type: "error", text: uploaded.error });
          break;
        }
        if (!uploaded.mediaId) {
          setBanner({
            type: "error",
            text: "Image uploaded, but failed to register gallery media record.",
          });
          break;
        }
        const mediaId = uploaded.mediaId;
        setGalleryMedia((prev) => [
          ...prev,
          {
            id: mediaId,
            url: uploaded.url,
            fileName: file.name,
          },
        ]);
      }
    } finally {
      setUploadingGallery(false);
    }
  }

  function handleSave(intent: "draft" | "approved" | "published") {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveOwnerArticleAction({
          articleId: initialData?.id || "",
          intent,
          categoryId,
          districtId,
          featuredImageUrl,
          featuredMediaId,
          galleryMediaIds: galleryMedia.map((m) => m.id),
          youtubeUrl,
          isBreaking,
          isLead,
          isSupporting,
          te,
          en,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        if (mode === "create" && result.articleId) {
          router.push(`/admin/news/${result.articleId}/edit`);
        } else {
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to save article."),
        });
      }
    });
  }

  function renderEditionInputs(
    lang: "te" | "en",
    draft: LanguageDraft,
    setDraft: (next: LanguageDraft) => void
  ) {
    const isTelugu = lang === "te";
    return (
      <div className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-4">
        <h3 className="border-b border-tc-border pb-2 text-sm font-bold text-tc-black">
          {isTelugu ? "తెలుగు ఎడిషన్ (Telugu)" : "English Edition"}
        </h3>

        <div>
          <label className="text-xs font-semibold text-tc-black">
            {isTelugu ? "హెడ్‌లైన్ (Headline) *" : "Headline *"}
          </label>
          <input
            type="text"
            lang={lang}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-tc-black">
            {isTelugu ? "సబ్-హెడ్‌లైన్ (Subheadline)" : "Subheadline"}
          </label>
          <input
            type="text"
            lang={lang}
            value={draft.subtitle}
            onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-tc-black">
            {isTelugu ? "సంక్షిప్త సారాంశం (Short Summary) *" : "Short Summary *"}
          </label>
          <textarea
            lang={lang}
            rows={2}
            value={draft.summary}
            onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-tc-black">
            {isTelugu ? "పూర్తి వార్త (Full Article Content) *" : "Full Article Content *"}
          </label>
          <textarea
            lang={lang}
            rows={10}
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm leading-relaxed text-tc-black focus:border-tc-red focus:outline-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 gap-6 rounded-lg border border-tc-border bg-tc-white p-5 lg:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
            Category *
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-tc-border bg-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name_en} ({cat.name_te})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
            Telangana District
          </label>
          <select
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-tc-border bg-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          >
            <option value="">-- State / General --</option>
            {districts.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.name_en} ({dist.name_te})
              </option>
            ))}
          </select>
        </div>

        {/* Placement Flags */}
        <div className="flex flex-wrap items-center gap-6 lg:col-span-2">
          <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
            <input
              type="checkbox"
              checked={isLead}
              onChange={(e) => setIsLead(e.target.checked)}
              className="h-4 w-4 accent-tc-red"
            />
            <span>Lead Story</span>
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
            <input
              type="checkbox"
              checked={isSupporting}
              onChange={(e) => setIsSupporting(e.target.checked)}
              className="h-4 w-4 accent-tc-red"
            />
            <span>Supporting Story</span>
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-tc-black">
            <input
              type="checkbox"
              checked={isBreaking}
              onChange={(e) => setIsBreaking(e.target.checked)}
              className="h-4 w-4 accent-tc-red"
            />
            <span>Breaking News Badge</span>
          </label>
        </div>

        {/* Featured Image / Video */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
            Featured Media (Image or Short Video)
          </label>
          {featuredImageUrl ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-tc-border bg-tc-surface">
              {isVideoMediaUrl(featuredImageUrl) ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={featuredImageUrl}
                  className="h-full w-full bg-black object-cover"
                />
              ) : (
                <Image
                  src={featuredImageUrl}
                  alt="Featured preview"
                  fill
                  unoptimized
                  className="object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setFeaturedImageUrl("");
                  setFeaturedMediaId("");
                }}
                className="absolute right-2 top-2 rounded bg-tc-black/80 px-2.5 py-1 text-xs font-semibold text-white hover:bg-tc-red"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-tc-border bg-tc-surface p-6 text-center hover:border-tc-red">
              <span className="text-sm font-semibold text-tc-black">
                {uploadingFeatured
                  ? "Uploading featured media..."
                  : "Upload Featured Image or Video"}
              </span>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                disabled={uploadingFeatured}
                onChange={handleFeaturedUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* YouTube Video */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
            YouTube Video URL / ID
          </label>
          <input
            type="text"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          {youtubeEmbedUrl && (
            <div className="aspect-video w-full overflow-hidden rounded-md border border-tc-border bg-tc-black">
              <iframe
                src={youtubeEmbedUrl}
                title="YouTube video preview"
                className="h-full w-full"
                allowFullScreen
              />
            </div>
          )}
        </div>

        {/* Gallery Uploader */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
              Gallery Media ({galleryMedia.length})
            </span>
            <label className="cursor-pointer rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-xs font-semibold text-tc-black hover:border-tc-red">
              {uploadingGallery ? "Uploading..." : "+ Add Gallery Image / Video"}
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                multiple
                disabled={uploadingGallery}
                onChange={handleGalleryUpload}
                className="hidden"
              />
            </label>
          </div>
          {galleryMedia.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {galleryMedia.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-video overflow-hidden rounded border border-tc-border bg-tc-surface"
                >
                  {isVideoMediaUrl(item.url) ? (
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={item.url}
                      className="h-full w-full bg-black object-cover"
                    />
                  ) : (
                    <Image
                      src={item.url}
                      alt={item.fileName}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryMedia((prev) =>
                        prev.filter((g) => g.id !== item.id)
                      )
                    }
                    className="absolute right-1.5 top-1.5 rounded bg-tc-black/80 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-tc-red"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bilingual Side-by-Side Inputs */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {renderEditionInputs("te", te, setTe)}
        {renderEditionInputs("en", en, setEn)}
      </div>

      {/* Owner Save & Publish Controls */}
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-lg border border-tc-border bg-tc-white p-4">
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSave("draft")}
          className="rounded-md border border-tc-border bg-white px-4 py-2 text-sm font-semibold text-tc-black hover:border-tc-black disabled:opacity-60"
        >
          Save as Draft
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSave("approved")}
          className="rounded-md border border-tc-success bg-white px-4 py-2 text-sm font-semibold text-tc-success hover:bg-tc-success hover:text-white disabled:opacity-60"
        >
          Save as Approved
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSave("published")}
          className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Publish Live"}
        </button>
      </div>
    </div>
  );
}
