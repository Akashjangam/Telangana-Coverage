"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ChangeEvent } from "react";
import {
  RichArticleEditor,
  type RichArticleEditorHandle,
  type RichEditorGalleryItem,
} from "@/components/editor/RichArticleEditor";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import {
  EDITORIAL_PRIORITY_OPTIONS,
  getEditorialPriorityMeta,
  type SuggestedEditorialPriority,
} from "@/lib/editorial/priority";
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
  suggestedPriority?: SuggestedEditorialPriority;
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
  const [suggestedPriority, setSuggestedPriority] =
    useState<SuggestedEditorialPriority>(
      initialData?.suggestedPriority ?? "standard"
    );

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
  const [activeEditorLang, setActiveEditorLang] = useState<"te" | "en">("te");
  const teEditorRef = useRef<RichArticleEditorHandle | null>(null);
  const enEditorRef = useRef<RichArticleEditorHandle | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const youtubeEmbedUrl = getYouTubeEmbedUrl(youtubeUrl);
  const teReady = isTranslationComplete(te);
  const enReady = isTranslationComplete(en);

  function handleInlineMediaUploaded(item: RichEditorGalleryItem) {
    setGalleryMedia((prev) =>
      prev.some((existing) => existing.id === item.id) ? prev : [...prev, item]
    );
  }

  function handleInsertGalleryItem(item: EditorGalleryItem) {
    const targetLang = layoutMode === "tabs" ? activeTab : activeEditorLang;
    const targetRef =
      targetLang === "en" ? enEditorRef.current : teEditorRef.current;
    targetRef?.insertMedia({
      url: item.url,
      kind: isVideoMediaUrl(item.url) ? "video" : "image",
    });
  }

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
        suggestedPriority,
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

  const inputClass =
    "mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]";

  function renderLanguagePanel(
    lang: "te" | "en",
    draft: LanguageDraft,
    setDraft: (next: LanguageDraft) => void
  ) {
    const isTelugu = lang === "te";
    const complete = isTranslationComplete(draft);

    return (
      <div className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              {isTelugu ? "తెలుగు ఎడిషన్ (Telugu)" : "English Edition"}
            </h3>
            <p className="mt-1 text-[11px] text-zinc-500">
              {isTelugu
                ? "ప్రచురణ సమీక్షకు తెలుగు శీర్షిక, సారాంశం మరియు కథనం అవసరం"
                : "Required for bilingual Owner review & publication"}
            </p>
          </div>
          <span
            className={cn(
              "rounded px-2.5 py-0.5 text-[11px] font-bold",
              complete
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            )}
          >
            {complete ? "Complete" : "Incomplete"}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[#121212]">
              {isTelugu ? "హెడ్‌లైన్ (Headline) *" : "Headline *"}
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500">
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
            className={inputClass}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[#121212]">
              {isTelugu ? "సబ్-హెడ్‌లైన్ (Subheadline)" : "Subheadline"}
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500">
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
            className={inputClass}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[#121212]">
              {isTelugu ? "సంక్షిప్త సారాంశం (Short Summary) *" : "Short Summary *"}
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500">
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
            className={inputClass}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor={`reporter-${lang}-content`}
              className="text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              {isTelugu ? "పూర్తి వార్త (Full Article Content) *" : "Full Article Content *"}
            </label>
            <span className="text-[11px] tabular-nums text-zinc-500">
              {draft.content.trim().length} chars (min 50)
            </span>
          </div>
          <RichArticleEditor
            ref={isTelugu ? teEditorRef : enEditorRef}
            id={`reporter-${lang}-content`}
            name={`${lang}_content`}
            lang={lang}
            rows={12}
            disabled={isReadOnly}
            value={draft.content}
            onChange={(nextContent) =>
              setDraft({ ...draft, content: nextContent })
            }
            placeholder={
              isTelugu
                ? "పూర్తి వార్తా నివేదికను పేరాలుగా రాయండి..."
                : "Write the full verified news dispatch separated by paragraphs..."
            }
            previewTitle={draft.title}
            previewSummary={draft.summary}
            galleryItems={galleryMedia}
            onMediaUploaded={handleInlineMediaUploaded}
            onEditorFocus={() => setActiveEditorLang(lang)}
          />
        </div>
      </div>
    );
  }

  const previewData = previewLocale === "te" ? te : en;
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const selectedDistrict = districts.find((d) => d.id === districtId);
  const selectedPriorityMeta = getEditorialPriorityMeta(suggestedPriority);

  return (
    <div className="space-y-6">
      {/* Owner Feedback Banner for changes_requested */}
      {status === "changes_requested" && (
        <div
          role="alert"
          className="rounded border-2 border-amber-500 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold uppercase tracking-wide text-amber-900">
              Owner Feedback — Changes Requested
            </span>
            {initialData?.latestReview?.createdAt && (
              <span className="text-xs tabular-nums text-amber-800">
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
        <div className="rounded border border-zinc-200 bg-[#F4F4F5] p-4 text-sm text-zinc-600">
          {status === "published" || status === "approved"
            ? `This article is currently "${status}". Approved and published articles can only be modified by the Owner.`
            : `This article is currently "${status}" and cannot be edited right now.`}
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className={cn(
            "rounded border px-4 py-3 text-sm font-medium",
            feedbackBanner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Taxonomy & Media Metadata Card */}
      <div className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Beat, Taxonomy &amp; Field Media
          </span>
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <label
              htmlFor="article-category"
              className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              Category *
            </label>
            <select
              id="article-category"
              disabled={isReadOnly}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={inputClass}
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
              className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              Telangana District (33 Districts)
            </label>
            <select
              id="article-district"
              disabled={isReadOnly}
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className={inputClass}
            >
              <option value="">-- State / General (No specific district) --</option>
              {districts.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {dist.name_en} ({dist.name_te})
                </option>
              ))}
            </select>
          </div>

          {/* Suggested Placement / Editorial Priority */}
          <div className="space-y-2.5 lg:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                id="suggested-priority-label"
                className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
              >
                Suggested Placement / Editorial Priority
              </label>
              <span className="text-[11px] text-zinc-500">
                Advisory tag for the Owner desk — confirmed upon editorial approval
              </span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="suggested-priority-label"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {EDITORIAL_PRIORITY_OPTIONS.map((option) => {
                const isSelected = suggestedPriority === option.value;
                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer flex-col justify-between rounded border p-3 transition-colors",
                      isReadOnly && "cursor-not-allowed opacity-70",
                      isSelected
                        ? "border-[#C8102E] bg-[#C8102E]/5 ring-1 ring-[#C8102E]"
                        : "border-zinc-200 bg-[#F4F4F5]/60 hover:border-zinc-400"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="suggestedPriority"
                        value={option.value}
                        disabled={isReadOnly}
                        checked={isSelected}
                        onChange={() => setSuggestedPriority(option.value)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#C8102E]"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold uppercase tracking-wide text-[#121212]">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-zinc-600">
                          {option.description}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Featured Media Uploader (Image or Short Video) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Featured Media (Image max 10 MB / Video max 100 MB)
            </label>

            {featuredImageUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded border border-zinc-200 bg-[#F4F4F5]">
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
                    className="object-contain p-1"
                  />
                )}
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setFeaturedImageUrl("");
                      setFeaturedMediaId("");
                    }}
                    className="absolute right-2 top-2 rounded bg-[#121212]/85 px-2.5 py-1 text-xs font-bold text-white hover:bg-[#C8102E]"
                  >
                    Remove
                  </button>
                )}
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded border border-dashed border-zinc-200 bg-[#F4F4F5] p-6 text-center transition-colors hover:border-[#C8102E]">
                <span className="text-sm font-bold text-[#121212]">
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
              className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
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
              className={inputClass}
            />

            {youtubeUrl.trim() && !youtubeEmbedUrl && (
              <p className="text-xs font-medium text-[#C8102E]">
                Enter a valid YouTube URL or 11-character video ID.
              </p>
            )}

            {youtubeEmbedUrl && (
              <div className="aspect-video w-full overflow-hidden rounded border border-zinc-200 bg-[#121212]">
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
              <label className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                Additional Gallery Media ({galleryMedia.length})
              </label>
              {!isReadOnly && (
                <label className="cursor-pointer rounded border border-zinc-200 bg-[#F4F4F5] px-3 py-1.5 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]">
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
                    className="relative aspect-video overflow-hidden rounded border border-zinc-200 bg-[#F4F4F5]"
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
                        className="object-contain p-1"
                      />
                    )}
                    {!isReadOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleInsertGalleryItem(item)}
                          title={`Insert into ${(layoutMode === "tabs" ? activeTab : activeEditorLang) === "en" ? "English" : "Telugu"} editor at cursor`}
                          className="absolute left-1.5 top-1.5 rounded bg-[#121212]/90 px-2 py-0.5 text-[11px] font-bold text-white transition-colors hover:bg-[#C8102E]"
                        >
                          Insert into Article
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryMedia((prev) =>
                              prev.filter((entry) => entry.id !== item.id)
                            )
                          }
                          className="absolute right-1.5 top-1.5 rounded bg-[#121212]/85 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#C8102E]"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bilingual Editor Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-[#121212]">Completeness:</span>
          <span
            className={cn(
              "rounded px-2 py-0.5 font-bold",
              teReady
                ? "bg-emerald-50 text-emerald-700"
                : "bg-zinc-200 text-zinc-700"
            )}
          >
            తెలుగు: {teReady ? "Ready" : "Incomplete"}
          </span>
          <span
            className={cn(
              "rounded px-2 py-0.5 font-bold",
              enReady
                ? "bg-emerald-50 text-emerald-700"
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
              "rounded px-3 py-1 text-xs font-bold transition-colors",
              layoutMode === "split"
                ? "bg-[#121212] text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-[#121212]"
            )}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode("tabs")}
            className={cn(
              "rounded px-3 py-1 text-xs font-bold transition-colors",
              layoutMode === "tabs"
                ? "bg-[#121212] text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-[#121212]"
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
          <div className="flex gap-2 border-b border-zinc-200 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab("te")}
              className={cn(
                "rounded px-4 py-1.5 text-sm font-bold transition-colors",
                activeTab === "te"
                  ? "bg-[#C8102E] text-white"
                  : "border border-zinc-200 bg-white text-zinc-600"
              )}
            >
              తెలుగు (Telugu)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("en")}
              className={cn(
                "rounded px-4 py-1.5 text-sm font-bold transition-colors",
                activeTab === "en"
                  ? "bg-[#C8102E] text-white"
                  : "border border-zinc-200 bg-white text-zinc-600"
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-zinc-200 bg-white p-4">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="rounded border border-zinc-200 bg-[#F4F4F5] px-4 py-2 text-sm font-bold text-[#121212] transition-colors hover:border-[#121212]"
        >
          Preview Article
        </button>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave("draft")}
              className="rounded border border-[#121212] bg-white px-5 py-2 text-sm font-bold text-[#121212] transition-colors hover:bg-[#F4F4F5] disabled:opacity-60"
            >
              {isPending ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave("submit")}
              className="rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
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
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-[#C8102E]" />
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <div className="flex items-center gap-2">
                <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
                  Article Preview
                </span>
                <div className="flex rounded border border-zinc-200 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewLocale("te")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-bold",
                      previewLocale === "te"
                        ? "bg-[#C8102E] text-white"
                        : "text-zinc-600"
                    )}
                  >
                    తెలుగు
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLocale("en")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-bold",
                      previewLocale === "en"
                        ? "bg-[#C8102E] text-white"
                        : "text-zinc-600"
                    )}
                  >
                    English
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded border border-zinc-200 px-3 py-1 text-xs font-bold text-[#121212] hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                Close
              </button>
            </div>

            <div lang={previewLocale} className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                {selectedCategory && (
                  <span className="rounded bg-[#C8102E] px-2.5 py-0.5 text-white">
                    {previewLocale === "te"
                      ? selectedCategory.name_te
                      : selectedCategory.name_en}
                  </span>
                )}
                {selectedDistrict && (
                  <span className="rounded bg-[#F4F4F5] px-2.5 py-0.5 text-zinc-600">
                    {previewLocale === "te"
                      ? selectedDistrict.name_te
                      : selectedDistrict.name_en}
                  </span>
                )}
                {suggestedPriority !== "standard" && (
                  <span
                    className={cn(
                      "rounded px-2.5 py-0.5 uppercase tracking-wide",
                      selectedPriorityMeta.badgeClassName
                    )}
                  >
                    {selectedPriorityMeta.label}
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-extrabold text-[#121212]">
                {previewData.title || "(No headline entered yet)"}
              </h2>

              {previewData.subtitle && (
                <p className="text-base font-medium text-zinc-600">
                  {previewData.subtitle}
                </p>
              )}

              {featuredImageUrl && (
                <div className="overflow-hidden rounded border border-zinc-200 bg-[#F8F9FA]">
                  {isVideoMediaUrl(featuredImageUrl) ? (
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={featuredImageUrl}
                      className="aspect-video w-full bg-black object-contain"
                    />
                  ) : (
                    <Image
                      src={featuredImageUrl}
                      alt={previewData.title || "Featured"}
                      width={1200}
                      height={800}
                      unoptimized
                      className="mx-auto h-auto max-h-[420px] w-full bg-[#F8F9FA] object-contain"
                    />
                  )}
                </div>
              )}

              {youtubeEmbedUrl && (
                <div className="aspect-video w-full overflow-hidden rounded border border-zinc-200 bg-[#121212]">
                  <iframe
                    src={youtubeEmbedUrl}
                    title="Preview YouTube embed"
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              )}

              {previewData.summary && (
                <div className="rounded-r border-l-4 border-[#C8102E] bg-[#F4F4F5] p-3 text-sm font-medium text-[#121212]">
                  {previewData.summary}
                </div>
              )}

              {previewData.content.trim() || galleryMedia.length > 0 ? (
                <ArticleBodyRenderer
                  content={previewData.content}
                  locale={previewLocale}
                  bodyId="reporter-preview-body"
                  additionalMedia={galleryMedia.map((item) => ({
                    id: item.id,
                    publicUrl: item.url,
                    alt: item.fileName,
                    caption: null,
                  }))}
                  className="mt-0 text-sm sm:text-base"
                />
              ) : (
                <p className="text-sm text-zinc-500">
                  (No article content entered yet)
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
