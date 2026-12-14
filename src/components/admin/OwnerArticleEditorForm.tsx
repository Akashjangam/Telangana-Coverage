"use client";

import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ChangeEvent } from "react";
import {
  RichArticleEditor,
  type RichArticleEditorHandle,
  type RichEditorGalleryItem,
} from "@/components/editor/RichArticleEditor";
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
  en?: {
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
  const [currentStatus, setCurrentStatus] = useState<ArticleStatus>(
    initialData?.status ?? "draft"
  );

  const [te, setTe] = useState<LanguageDraft>(
    initialData?.te ?? { title: "", subtitle: "", summary: "", content: "" }
  );

  const [uploadingFeatured, setUploadingFeatured] = useState(false);
  const [featuredProgress, setFeaturedProgress] = useState(0);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryProgress, setGalleryProgress] = useState(0);
  const [savingIntent, setSavingIntent] = useState<
    "draft" | "approved" | "published" | null
  >(null);
  const teEditorRef = useRef<RichArticleEditorHandle | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
    needsRefresh?: boolean;
  } | null>(null);

  function handleInlineMediaUploaded(item: RichEditorGalleryItem) {
    setGalleryMedia((prev) =>
      prev.some((existing) => existing.id === item.id) ? prev : [...prev, item]
    );
  }

  function handleInsertGalleryItem(item: OwnerEditorGalleryItem) {
    teEditorRef.current?.insertMedia({
      url: item.url,
      kind: isVideoMediaUrl(item.url) ? "video" : "image",
    });
  }

  const youtubeEmbedUrl = getYouTubeEmbedUrl(youtubeUrl);

  function renderBanner() {
    if (!banner) return null;
    return (
      <div
        role="status"
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded border px-4 py-3 text-sm font-medium",
          banner.type === "success"
            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
            : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
        )}
      >
        <span>{banner.text}</span>
        {banner.needsRefresh && (
          <button
            type="button"
            onClick={() => router.refresh()}
            className="shrink-0 rounded bg-[#121212] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#C8102E]"
          >
            Refresh Page
          </button>
        )}
      </div>
    );
  }

  async function handleFeaturedUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setFeaturedProgress(0);
    setUploadingFeatured(true);
    try {
      const uploaded = await uploadMediaViaApi(file, {
        onProgress: (percent) => setFeaturedProgress(percent),
      });
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setFeaturedImageUrl(uploaded.url);
      setFeaturedMediaId(uploaded.mediaId ?? "");
    } catch (err) {
      setBanner({
        type: "error",
        text: formatAdminError(err, "Unable to upload featured media."),
      });
    } finally {
      setUploadingFeatured(false);
      setFeaturedProgress(0);
    }
  }

  async function handleGalleryUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setBanner(null);
    setGalleryProgress(0);
    setUploadingGallery(true);
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const uploaded = await uploadMediaViaApi(file, {
          onProgress: (percent) => {
            const overall = Math.round(((i + percent / 100) / files.length) * 100);
            setGalleryProgress(overall);
          },
        });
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
    } catch (err) {
      setBanner({
        type: "error",
        text: formatAdminError(err, "Unable to upload gallery media."),
      });
    } finally {
      setUploadingGallery(false);
      setGalleryProgress(0);
    }
  }

  function handleSave(intent: "draft" | "approved" | "published") {
    if (uploadingFeatured || uploadingGallery) {
      setBanner({
        type: "error",
        text: "Please wait for media uploads to finish before saving.",
      });
      return;
    }

    setBanner(null);
    setSavingIntent(intent);
    startTransition(async () => {
      try {
        const result = await saveOwnerArticleAction({
          articleId: initialData?.id || "",
          intent,
          categoryId,
          districtId: districtId.trim(),
          featuredImageUrl: featuredImageUrl.trim(),
          featuredMediaId: featuredMediaId.trim(),
          galleryMediaIds: galleryMedia.map((m) => m.id),
          youtubeUrl: youtubeUrl.trim(),
          isBreaking,
          isLead,
          isSupporting,
          te,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setCurrentStatus(intent);
        setBanner({ type: "success", text: result.message });
        if (mode === "create" && result.articleId) {
          router.push(`/admin/news/${result.articleId}/edit`);
        } else {
          router.refresh();
        }
      } catch (err) {
        const rawMessage = formatAdminError(err, "Unable to save article.");
        const lower = rawMessage.toLowerCase();
        const isDeploymentSkew =
          lower.includes("failed to find server action") ||
          lower.includes("unexpected response") ||
          lower.includes("server action") ||
          lower.includes("chunkloaderror") ||
          lower.includes("409");

        setBanner({
          type: "error",
          text: isDeploymentSkew
            ? "A new version was deployed or the request conflicted—please copy any unsaved text and click Refresh Page before saving again."
            : rawMessage,
          needsRefresh: isDeploymentSkew,
        });
      } finally {
        setSavingIntent(null);
      }
    });
  }

  const inputClass =
    "mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20";

  function renderTeluguEditionInputs() {
    return (
      <div className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h3 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            తెలుగు ఎడిషన్ (Telugu Edition)
          </span>
        </h3>

        <div>
          <label
            htmlFor="owner-te-title"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            హెడ్‌లైన్ (Headline) *
          </label>
          <input
            id="owner-te-title"
            type="text"
            lang="te"
            value={te.title}
            onChange={(e) => setTe({ ...te, title: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="owner-te-subtitle"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            సబ్-హెడ్‌లైన్ (Subheadline)
          </label>
          <input
            id="owner-te-subtitle"
            type="text"
            lang="te"
            value={te.subtitle}
            onChange={(e) => setTe({ ...te, subtitle: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="owner-te-summary"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            సంక్షిప్త సారాంశం (Short Summary) *
          </label>
          <textarea
            id="owner-te-summary"
            lang="te"
            rows={2}
            value={te.summary}
            onChange={(e) => setTe({ ...te, summary: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="owner-te-content"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            పూర్తి వార్త (Full Article Content) *
          </label>
          <RichArticleEditor
            ref={teEditorRef}
            id="owner-te-content"
            name="te_content"
            lang="te"
            rows={12}
            value={te.content}
            onChange={(nextContent) => setTe({ ...te, content: nextContent })}
            placeholder="పూర్తి వార్తా కథనాన్ని పేరాలు, శీర్షికలు, బుల్లెట్లతో రాయండి..."
            previewTitle={te.title}
            previewSummary={te.summary}
            galleryItems={galleryMedia}
            onMediaUploaded={handleInlineMediaUploaded}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderBanner()}

      <div className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Classification, Placement &amp; Media
          </span>
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Category *
            </label>
            <select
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
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Telangana District
            </label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className={inputClass}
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
          <div className="flex flex-wrap items-center gap-6 rounded border border-zinc-200 bg-[#F4F4F5] px-4 py-3 lg:col-span-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isLead}
                onChange={(e) => setIsLead(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Lead Story</span>
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isSupporting}
                onChange={(e) => setIsSupporting(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Supporting Story</span>
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Breaking News Badge</span>
            </label>
          </div>

          {/* Featured Image / Video */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Featured Media (Image or Short Video)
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
                <div className="absolute right-2 top-2 flex items-center gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#121212]/85 px-2.5 py-1 text-xs font-bold text-white hover:bg-[#121212]">
                    {uploadingFeatured && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {uploadingFeatured ? `Uploading ${featuredProgress}%` : "Replace"}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                      disabled={uploadingFeatured}
                      onChange={handleFeaturedUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={uploadingFeatured}
                    onClick={() => {
                      setFeaturedImageUrl("");
                      setFeaturedMediaId("");
                    }}
                    className="rounded bg-[#121212]/85 px-2.5 py-1 text-xs font-bold text-white hover:bg-[#C8102E] disabled:opacity-60"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded border border-dashed border-zinc-200 bg-[#F4F4F5] p-6 text-center transition-colors hover:border-[#C8102E]">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#121212]">
                  {uploadingFeatured && (
                    <Loader2 className="h-4 w-4 animate-spin text-[#C8102E]" aria-hidden="true" />
                  )}
                  <span>
                    {uploadingFeatured
                      ? `Uploading featured media... ${featuredProgress}%`
                      : "Upload Featured Image or Video"}
                  </span>
                </span>
                {uploadingFeatured && (
                  <div className="mt-2 h-1.5 w-48 max-w-full overflow-hidden rounded-full bg-zinc-200">
                    <div
                      className="h-full bg-[#C8102E] transition-all duration-150"
                      style={{ width: `${featuredProgress}%` }}
                    />
                  </div>
                )}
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
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              YouTube Video URL / ID
            </label>
            <input
              type="text"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className={inputClass}
            />
            {youtubeEmbedUrl && (
              <div className="aspect-video w-full overflow-hidden rounded border border-zinc-200 bg-[#121212]">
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
              <span className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                Gallery Media ({galleryMedia.length})
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-zinc-200 bg-[#F4F4F5] px-3 py-1.5 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]">
                {uploadingGallery && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C8102E]" aria-hidden="true" />
                )}
                <span>
                  {uploadingGallery
                    ? `Uploading ${galleryProgress}%`
                    : "+ Add Gallery Image / Video"}
                </span>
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
                    <button
                      type="button"
                      onClick={() => handleInsertGalleryItem(item)}
                      title="Insert into Telugu article at cursor"
                      className="absolute left-1.5 top-1.5 rounded bg-[#121212]/90 px-2 py-0.5 text-[11px] font-bold text-white transition-colors hover:bg-[#C8102E]"
                    >
                      Insert into Article
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryMedia((prev) =>
                          prev.filter((g) => g.id !== item.id)
                        )
                      }
                      className="absolute right-1.5 top-1.5 rounded bg-[#121212]/85 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#C8102E]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Telugu Edition Editor */}
      {renderTeluguEditionInputs()}

      {/* Bottom Status Feedback */}
      {renderBanner()}

      {/* Owner Save & Publish Controls */}
      <div className="flex flex-wrap items-center justify-end gap-3 rounded border border-zinc-200 bg-white p-4">
        <button
          type="button"
          disabled={isPending || uploadingFeatured || uploadingGallery}
          onClick={() => handleSave("draft")}
          className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-[#121212] transition-colors hover:border-[#121212] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && savingIntent === "draft" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && savingIntent === "draft"
              ? "Saving Draft..."
              : "Save as Draft"}
          </span>
        </button>

        <button
          type="button"
          disabled={isPending || uploadingFeatured || uploadingGallery}
          onClick={() => handleSave("approved")}
          className="inline-flex items-center gap-1.5 rounded border border-emerald-600 bg-white px-4 py-2 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && savingIntent === "approved" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && savingIntent === "approved"
              ? "Approving..."
              : "Save as Approved"}
          </span>
        </button>

        <button
          type="button"
          disabled={isPending || uploadingFeatured || uploadingGallery}
          onClick={() => handleSave("published")}
          className="inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && savingIntent === "published" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && savingIntent === "published"
              ? "Publishing..."
              : currentStatus === "published"
                ? "Update & Publish Live"
                : "Publish Live"}
          </span>
        </button>
      </div>
    </div>
  );
}
