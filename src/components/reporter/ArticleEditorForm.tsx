"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent } from "react";
import { saveReporterArticleAction } from "@/lib/reporter/actions";
import { cn } from "@/lib/utils/cn";
import { isVideoMediaUrl } from "@/lib/utils/media";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";
import type { ArticleStatus, Category, District } from "@/types/database";

export interface EditorGalleryItem {
  id: string;
  url: string;
  fileName: string;
}

export interface EditorReviewFeedback {
  decision: string;
  comments: string | null;
  createdAt: string;
}

export interface ArticleEditorInitialData {
  id: string;
  status: ArticleStatus;
  categoryId: string;
  districtId: string;
  featuredImageUrl: string;
  featuredMediaId: string;
  galleryMedia: EditorGalleryItem[];
  youtubeUrl: string;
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
  latestReview: EditorReviewFeedback | null;
}

interface ArticleEditorFormProps {
  mode: "create" | "edit";
  districts: District[];
  categories: Category[];
  defaultDistrictId?: string | null;
  initialData?: ArticleEditorInitialData;
}

interface LanguageDraft {
  title: string;
  subtitle: string;
  summary: string;
  content: string;
}

function isTranslationComplete(draft: LanguageDraft): boolean {
  return (
    draft.title.trim().length >= 5 &&
    draft.summary.trim().length >= 10 &&
    draft.content.trim().length >= 50
  );
}

export function ArticleEditorForm({
  mode,
  districts,
  categories,
  defaultDistrictId,
  initialData,
}: ArticleEditorFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const status: ArticleStatus = initialData?.status ?? "draft";
  const isReadOnly =
    status === "published" ||
    status === "approved" ||
    status === "pending_review" ||
    status === "rejected" ||
    status === "archived";

  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId || categories[0]?.id || ""
  );
  const [districtId, setDistrictId] = useState(
    initialData?.districtId || defaultDistrictId || ""
  );
  const [featuredImageUrl, setFeaturedImageUrl] = useState(
    initialData?.featuredImageUrl || ""
  );
  const [featuredMediaId, setFeaturedMediaId] = useState(
    initialData?.featuredMediaId || ""
  );
  const [galleryMedia, setGalleryMedia] = useState<EditorGalleryItem[]>(
    initialData?.galleryMedia || []
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialData?.youtubeUrl || "");

  const [te, setTe] = useState<LanguageDraft>(
    initialData?.te ?? { title: "", subtitle: "", summary: "", content: "" }
  );
  const [en, setEn] = useState<LanguageDraft>(
    initialData?.en ?? { title: "", subtitle: "", summary: "", content: "" }
  );

  const [layoutMode, setLayoutMode] = useState<"split" | "tabs">("split");
  const [activeTab, setActiveTab] = useState<"te" | "en">("te");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<"te" | "en">("te");

  const [uploadingFeatured, setUploadingFeatured] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const youtubeEmbedUrl = getYouTubeEmbedUrl(youtubeUrl);
  const teReady = isTranslationComplete(te);
  const enReady = isTranslationComplete(en);

  async function handleFeaturedUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFeedbackBanner(null);
    setUploadingFeatured(true);
    try {
      const uploaded = await uploadMediaViaApi(file);
      if (!uploaded.ok) {
        setFeedbackBanner({ type: "error", text: uploaded.error });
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

    setFeedbackBanner(null);
    setUploadingGallery(true);
    try {
      for (const file of files) {
        const uploaded = await uploadMediaViaApi(file);
        if (!uploaded.ok) {
          setFeedbackBanner({ type: "error", text: uploaded.error });
          break;
        }
        if (!uploaded.mediaId) {
          setFeedbackBanner({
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

  function handleSave(intent: "draft" | "submit") {
    setFeedbackBanner(null);

    startTransition(async () => {
      const result = await saveReporterArticleAction({
        articleId: initialData?.id || "",
        intent,
        categoryId,
        districtId,
        featuredImageUrl,
        featuredMediaId,
        galleryMediaIds: galleryMedia.map((item) => item.id),
        youtubeUrl,
        te,
        en,
      });

      if (result.status === "error") {
        setFeedbackBanner({ type: "error", text: result.message });
        return;
      }

      setFeedbackBanner({ type: "success", text: result.message });

      if (mode === "create" && result.articleId) {
        router.push(`/reporter/articles/${result.articleId}/edit`);
      } else {
        router.refresh();
      }
    });
  }

  function renderLanguagePanel(
    lang: "te" | "en",
    draft: LanguageDraft,
    setDraft: (next: LanguageDraft) => void
  ) {
    const isTelugu = lang === "te";
    const complete = isTranslationComplete(draft);

    return (
      <div className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-4">
        <div className="flex items-center justify-between border-b border-tc-border pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-tc-black">
              {isTelugu ? "తెలుగు ఎడిషన్ (Telugu)" : "English Edition"}
            </h3>
            <p className="text-[11px] text-zinc-500">
              {isTelugu
                ? "ప్రచురణ సమీక్షకు తెలుగు శీర్షిక, సారాంశం మరియు కథనం అవసరం"
                : "Required for bilingual Owner review & publication"}
            </p>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              complete
                ? "bg-tc-success/15 text-tc-success"
                : "bg-amber-100 text-amber-800"
            )}
          >
            {complete ? "Complete" : "Incomplete"}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-tc-black">
              {isTelugu ? "హెడ్‌లైన్ (Headline) *" : "Headline *"}
            </label>
            <span className="text-[11px] text-zinc-500">
              {draft.title.trim().length} / 240
            </span>
          </div>
          <input
            type="text"
            lang={lang}
            disabled={isReadOnly}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder={
              isTelugu
                ? "తెలుగులో ఆకర్షణీయమైన వార్తా శీర్షిక..."
                : "Enter crisp, factual English headline..."
            }
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-tc-black">
              {isTelugu ? "సబ్-హెడ్‌లైన్ (Subheadline)" : "Subheadline"}
            </label>
            <span className="text-[11px] text-zinc-500">
              {draft.subtitle.trim().length} / 300
            </span>
          </div>
          <input
            type="text"
            lang={lang}
            disabled={isReadOnly}
            value={draft.subtitle}
            onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            placeholder={
              isTelugu
                ? "ఐచ్ఛిక ఉప శీర్షిక..."
                : "Optional supporting deck or subheadline..."
            }
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-tc-black">
              {isTelugu ? "సంక్షిప్త సారాంశం (Short Summary) *" : "Short Summary *"}
            </label>
            <span className="text-[11px] text-zinc-500">
              {draft.summary.trim().length} / 600 (min 10)
            </span>
          </div>
          <textarea
            lang={lang}
            rows={2}
            disabled={isReadOnly}
            value={draft.summary}
            onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            placeholder={
              isTelugu
                ? "2-3 వాక్యాలలో వార్త సారాంశం..."
                : "2-3 sentence summary shown on story cards and SEO..."
            }
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-tc-black">
              {isTelugu ? "పూర్తి వార్త (Full Article Content) *" : "Full Article Content *"}
            </label>
            <span className="text-[11px] text-zinc-500">
              {draft.content.trim().length} chars (min 50)
            </span>
          </div>
          <textarea
            lang={lang}
            rows={10}
            disabled={isReadOnly}
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            placeholder={
              isTelugu
                ? "పూర్తి వార్తా నివేదికను పేరాలుగా రాయండి..."
                : "Write the full verified news dispatch separated by paragraphs..."
            }
            className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm leading-relaxed text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          />
        </div>
      </div>
    );
  }

  const previewData = previewLocale === "te" ? te : en;
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const selectedDistrict = districts.find((d) => d.id === districtId);

  return (
    <div className="space-y-6">
      {/* Owner Feedback Banner for changes_requested */}
      {status === "changes_requested" && (
        <div
          role="alert"
          className="rounded-lg border-2 border-amber-500 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold uppercase tracking-wide text-amber-900">
              Owner Feedback — Changes Requested
            </span>
            {initialData?.latestReview?.createdAt && (
              <span className="text-xs text-amber-800">
                {new Date(initialData.latestReview.createdAt).toLocaleString()}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm">
            {initialData?.latestReview?.comments ||
              "The Managing Editor requested revisions before this story can be approved. Update the content below and resubmit."}
          </p>
        </div>
      )}

      {/* Read-Only Banner */}
      {isReadOnly && (
        <div className="rounded-lg border border-tc-border bg-zinc-100 p-4 text-sm text-tc-ink-muted">
          {status === "published" || status === "approved"
            ? `This article is currently "${status}". Approved and published articles can only be modified by the Owner.`
            : `This article is currently "${status}" and cannot be edited right now.`}
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className={cn(
            "rounded-lg border px-4 py-3 text-sm font-medium",
            feedbackBanner.type === "success"
              ? "border-tc-success/40 bg-tc-success/10 text-tc-success"
              : "border-tc-red/40 bg-tc-red/10 text-tc-red"
          )}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Taxonomy & Media Metadata Card */}
      <div className="grid grid-cols-1 gap-6 rounded-lg border border-tc-border bg-tc-white p-5 lg:grid-cols-2">
        <div>
          <label
            htmlFor="article-category"
            className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted"
          >
            Category *
          </label>
          <select
            id="article-category"
            disabled={isReadOnly}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name_en} ({cat.name_te})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="article-district"
            className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted"
          >
            Telangana District (33 Districts)
          </label>
          <select
            id="article-district"
            disabled={isReadOnly}
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          >
            <option value="">-- State / General (No specific district) --</option>
            {districts.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.name_en} ({dist.name_te})
              </option>
            ))}
          </select>
        </div>

        {/* Featured Media Uploader (Image or Short Video) */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
            Featured Media (Image max 10 MB / Video max 100 MB)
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
              {!isReadOnly && (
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
              )}
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-tc-border bg-tc-surface p-6 text-center hover:border-tc-red">
              <span className="text-sm font-semibold text-tc-black">
                {uploadingFeatured
                  ? "Uploading featured media..."
                  : "Click to upload featured image or video"}
              </span>
              <span className="mt-1 text-xs text-zinc-500">
                16:9 recommended • JPG, PNG, WebP, GIF, AVIF or MP4, WebM, MOV
              </span>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                disabled={isReadOnly || uploadingFeatured}
                onChange={handleFeaturedUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* YouTube URL & Live Preview */}
        <div className="space-y-2">
          <label
            htmlFor="article-youtube"
            className="block text-xs font-semibold uppercase tracking-wider text-tc-ink-muted"
          >
            YouTube Video URL / ID (Optional)
          </label>
          <input
            id="article-youtube"
            type="text"
            disabled={isReadOnly}
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
            className="w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none disabled:bg-tc-surface"
          />

          {youtubeUrl.trim() && !youtubeEmbedUrl && (
            <p className="text-xs text-tc-red">
              Enter a valid YouTube URL or 11-character video ID.
            </p>
          )}

          {youtubeEmbedUrl && (
            <div className="aspect-video w-full overflow-hidden rounded-md border border-tc-border bg-tc-black">
              <iframe
                src={youtubeEmbedUrl}
                title="YouTube video preview"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </div>

        {/* Additional Gallery Images Uploader */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-tc-ink-muted">
              Additional Gallery Media ({galleryMedia.length})
            </label>
            {!isReadOnly && (
              <label className="cursor-pointer rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-xs font-semibold text-tc-black hover:border-tc-red hover:text-tc-red">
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
            )}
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
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryMedia((prev) =>
                          prev.filter((entry) => entry.id !== item.id)
                        )
                      }
                      className="absolute right-1.5 top-1.5 rounded bg-tc-black/80 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-tc-red"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bilingual Editor Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-tc-black">Completeness:</span>
          <span
            className={cn(
              "rounded px-2 py-0.5 font-semibold",
              teReady
                ? "bg-tc-success/15 text-tc-success"
                : "bg-zinc-200 text-zinc-700"
            )}
          >
            తెలుగు: {teReady ? "Ready" : "Incomplete"}
          </span>
          <span
            className={cn(
              "rounded px-2 py-0.5 font-semibold",
              enReady
                ? "bg-tc-success/15 text-tc-success"
                : "bg-zinc-200 text-zinc-700"
            )}
          >
            English: {enReady ? "Ready" : "Incomplete"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLayoutMode("split")}
            className={cn(
              "rounded px-3 py-1 text-xs font-semibold",
              layoutMode === "split"
                ? "bg-tc-black text-white"
                : "border border-tc-border bg-white text-tc-ink-muted"
            )}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode("tabs")}
            className={cn(
              "rounded px-3 py-1 text-xs font-semibold",
              layoutMode === "tabs"
                ? "bg-tc-black text-white"
                : "border border-tc-border bg-white text-tc-ink-muted"
            )}
          >
            Tabbed
          </button>
        </div>
      </div>

      {layoutMode === "split" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {renderLanguagePanel("te", te, setTe)}
          {renderLanguagePanel("en", en, setEn)}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-tc-border pb-2">
            <button
              type="button"
              onClick={() => setActiveTab("te")}
              className={cn(
                "rounded px-4 py-1.5 text-sm font-semibold",
                activeTab === "te"
                  ? "bg-tc-red text-white"
                  : "bg-tc-white text-tc-ink-muted"
              )}
            >
              తెలుగు (Telugu)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("en")}
              className={cn(
                "rounded px-4 py-1.5 text-sm font-semibold",
                activeTab === "en"
                  ? "bg-tc-red text-white"
                  : "bg-tc-white text-tc-ink-muted"
              )}
            >
              English
            </button>
          </div>
          {activeTab === "te"
            ? renderLanguagePanel("te", te, setTe)
            : renderLanguagePanel("en", en, setEn)}
        </div>
      )}

      {/* Action Bar: Preview + Save Draft + Submit for Owner Review (Strictly NO Publish button) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-tc-border bg-tc-white p-4">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="rounded-md border border-tc-border bg-tc-surface px-4 py-2 text-sm font-semibold text-tc-black transition-colors hover:border-tc-black"
        >
          Preview Article
        </button>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave("draft")}
              className="rounded-md border border-tc-black bg-tc-white px-5 py-2 text-sm font-semibold text-tc-black transition-colors hover:bg-tc-surface disabled:opacity-60"
            >
              {isPending ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave("submit")}
              className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
            >
              {isPending ? "Submitting..." : "Submit for Owner Review"}
            </button>
          </div>
        )}
      </div>

      {/* Interactive Preview Article Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Article preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-tc-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-tc-border bg-tc-white px-6 py-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-tc-black">
                  Article Preview
                </span>
                <div className="flex rounded border border-tc-border p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewLocale("te")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-semibold",
                      previewLocale === "te"
                        ? "bg-tc-red text-white"
                        : "text-tc-ink-muted"
                    )}
                  >
                    తెలుగు
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLocale("en")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-semibold",
                      previewLocale === "en"
                        ? "bg-tc-red text-white"
                        : "text-tc-ink-muted"
                    )}
                  >
                    English
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded border border-tc-border px-3 py-1 text-xs font-semibold text-tc-black hover:border-tc-red hover:text-tc-red"
              >
                Close
              </button>
            </div>

            <div lang={previewLocale} className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {selectedCategory && (
                  <span className="rounded bg-tc-red px-2.5 py-0.5 text-white">
                    {previewLocale === "te"
                      ? selectedCategory.name_te
                      : selectedCategory.name_en}
                  </span>
                )}
                {selectedDistrict && (
                  <span className="rounded bg-tc-surface px-2.5 py-0.5 text-tc-ink-muted">
                    {previewLocale === "te"
                      ? selectedDistrict.name_te
                      : selectedDistrict.name_en}
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-extrabold text-tc-black">
                {previewData.title || "(No headline entered yet)"}
              </h2>

              {previewData.subtitle && (
                <p className="text-base font-medium text-tc-ink-muted">
                  {previewData.subtitle}
                </p>
              )}

              {featuredImageUrl && (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-tc-border bg-tc-surface">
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
                      alt={previewData.title || "Featured"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  )}
                </div>
              )}

              {youtubeEmbedUrl && (
                <div className="aspect-video w-full overflow-hidden rounded-lg border border-tc-border bg-tc-black">
                  <iframe
                    src={youtubeEmbedUrl}
                    title="Preview YouTube embed"
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              )}

              {previewData.summary && (
                <div className="rounded-r-lg border-l-4 border-tc-red bg-tc-surface p-3 text-sm font-medium text-tc-black">
                  {previewData.summary}
                </div>
              )}

              <div className="space-y-3 text-sm text-tc-ink-muted whitespace-pre-line">
                {previewData.content || "(No article content entered yet)"}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
