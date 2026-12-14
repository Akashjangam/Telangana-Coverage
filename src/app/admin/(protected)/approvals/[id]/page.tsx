import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalReviewPanel } from "@/components/admin/ApprovalReviewPanel";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import { getAdminApprovalDetail } from "@/lib/admin/queries";
import { requireOwner } from "@/lib/auth/guards";
import { STATUS_BADGE_STYLES } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export default async function AdminApprovalReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;

  const detail = await getAdminApprovalDetail(id);
  if (!detail) {
    notFound();
  }

  const badge = STATUS_BADGE_STYLES[detail.status];
  const youtubeEmbedUrl = getYouTubeEmbedUrl(detail.youtubeVideoId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <Link
            href="/admin/approvals"
            className="text-xs font-bold text-[#C8102E] hover:underline"
          >
            ← Back to Approval Queue
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3 border-l-4 border-[#C8102E] pl-3">
            <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
              Editorial Review
            </h1>
            <span
              className={cn(
                "rounded px-2.5 py-0.5 text-xs font-bold",
                badge.className
              )}
            >
              {badge.label}
            </span>
          </div>
        </div>

        <div className="text-right text-xs text-zinc-600">
          <p className="font-bold text-[#121212]">
            {detail.categoryName}
            {detail.districtName ? ` • ${detail.districtName}` : ""}
          </p>
          {detail.submittedAt && (
            <p className="tabular-nums">
              Submitted: {formatIstDateTime(detail.submittedAt, "en")}
            </p>
          )}
        </div>
      </div>

      {/* Reporter Info */}
      <div className="rounded border border-zinc-200 bg-white p-4 text-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Submitted By Reporter:
        </span>{" "}
        <span className="font-bold text-[#121212]">
          {detail.reporter.fullName}
        </span>{" "}
        <span className="text-zinc-600">({detail.reporter.email})</span>
        {detail.reporter.phone && (
          <span className="ml-3 text-xs text-zinc-600">
            Phone: {detail.reporter.phone}
          </span>
        )}
      </div>

      {/* Review Decision Controls */}
      <ApprovalReviewPanel
        articleId={detail.id}
        currentStatus={detail.status}
        suggestedPriority={detail.suggestedPriority}
        initialPlacement={{
          isLead: detail.isLead,
          isSupporting: detail.isSupporting,
          isBreaking: detail.isBreaking,
        }}
      />

      {/* Media Assets (Featured Image + YouTube + Gallery) */}
      {(detail.featuredImageUrl ||
        youtubeEmbedUrl ||
        detail.galleryMedia.length > 0) && (
        <div className="grid grid-cols-1 gap-6 rounded border border-zinc-200 bg-white p-5 lg:grid-cols-2">
          {detail.featuredImageUrl && (
            <div>
              <h2 className="mb-3 border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
                Featured Image
              </h2>
              <div className="relative aspect-video overflow-hidden rounded border border-zinc-200 bg-[#F8F9FA]">
                <Image
                  src={detail.featuredImageUrl}
                  alt={detail.en?.title || detail.te?.title || "Featured image"}
                  fill
                  unoptimized
                  className="object-contain p-1"
                />
              </div>
            </div>
          )}

          {youtubeEmbedUrl && (
            <div>
              <h2 className="mb-3 border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
                Attached YouTube Video
              </h2>
              <div className="aspect-video overflow-hidden rounded border border-zinc-200 bg-[#121212]">
                <iframe
                  src={youtubeEmbedUrl}
                  title="Attached video"
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {detail.galleryMedia.length > 0 && (
            <div className="lg:col-span-2">
              <h2 className="mb-3 border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
                Gallery Images ({detail.galleryMedia.length})
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {detail.galleryMedia.map((media) => (
                  <div
                    key={media.id}
                    className="relative aspect-video overflow-hidden rounded border border-zinc-200 bg-[#F8F9FA]"
                  >
                    <Image
                      src={media.public_url}
                      alt={media.file_name}
                      fill
                      unoptimized
                      className="object-contain p-1"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Side-by-Side Telugu & English Editorial Content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section
          lang="te"
          className="space-y-3 rounded border border-zinc-200 bg-white p-5"
        >
          <div className="border-b border-zinc-200 pb-2">
            <span className="border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
              తెలుగు ఎడిషన్ (Telugu)
            </span>
          </div>
          {detail.te ? (
            <>
              <h2 className="text-xl font-bold text-[#121212]">
                {detail.te.title}
              </h2>
              {detail.te.subtitle && (
                <p className="text-sm font-medium text-zinc-600">
                  {detail.te.subtitle}
                </p>
              )}
              {detail.te.summary && (
                <div className="rounded border-l-4 border-[#C8102E] bg-[#F4F4F5] p-3 text-sm font-medium text-[#121212]">
                  {detail.te.summary}
                </div>
              )}
              <ArticleBodyRenderer
                content={detail.te.content}
                locale="te"
                bodyId="approval-review-te-body"
                className="mt-2 text-sm"
              />
            </>
          ) : (
            <p className="text-sm font-medium text-[#C8102E]">
              No Telugu translation provided yet.
            </p>
          )}
        </section>

        <section
          lang="en"
          className="space-y-3 rounded border border-zinc-200 bg-white p-5"
        >
          <div className="border-b border-zinc-200 pb-2">
            <span className="border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
              English Edition
            </span>
          </div>
          {detail.en ? (
            <>
              <h2 className="text-xl font-bold text-[#121212]">
                {detail.en.title}
              </h2>
              {detail.en.subtitle && (
                <p className="text-sm font-medium text-zinc-600">
                  {detail.en.subtitle}
                </p>
              )}
              {detail.en.summary && (
                <div className="rounded border-l-4 border-[#C8102E] bg-[#F4F4F5] p-3 text-sm font-medium text-[#121212]">
                  {detail.en.summary}
                </div>
              )}
              <ArticleBodyRenderer
                content={detail.en.content}
                locale="en"
                bodyId="approval-review-en-body"
                className="mt-2 text-sm"
              />
            </>
          ) : (
            <p className="text-sm font-medium text-[#C8102E]">
              No English translation provided yet.
            </p>
          )}
        </section>
      </div>

      {/* Revision History */}
      <section className="rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Revision History ({detail.reviews.length})
          </span>
        </h2>
        {detail.reviews.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {detail.reviews.map((rev) => (
              <li
                key={rev.id}
                className="rounded border border-zinc-200 bg-[#F4F4F5] p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase text-[#121212]">
                    {rev.decision.replace("_", " ")} — {rev.reviewerName}
                  </span>
                  <span className="tabular-nums text-zinc-500">
                    {formatIstDateTime(rev.created_at, "en")}
                  </span>
                </div>
                <p className="mt-1 text-zinc-600">
                  {rev.comments || "No feedback notes."}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-zinc-600">
            No previous editorial reviews recorded for this article.
          </p>
        )}
      </section>
    </div>
  );
}
