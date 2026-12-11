import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalReviewPanel } from "@/components/admin/ApprovalReviewPanel";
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <Link
            href="/admin/approvals"
            className="text-xs font-semibold text-tc-red hover:underline"
          >
            ← Back to Approval Queue
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-tc-black">
              Editorial Review
            </h1>
            <span
              className={cn(
                "rounded-full px-3 py-0.5 text-xs font-semibold",
                badge.className
              )}
            >
              {badge.label}
            </span>
          </div>
        </div>

        <div className="text-right text-xs text-zinc-500">
          <p className="font-semibold text-tc-black">
            {detail.categoryName}
            {detail.districtName ? ` • ${detail.districtName}` : ""}
          </p>
          {detail.submittedAt && (
            <p>Submitted: {formatIstDateTime(detail.submittedAt, "en")}</p>
          )}
        </div>
      </div>

      {/* Reporter Info */}
      <div className="rounded-lg border border-tc-border bg-tc-white p-4 text-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Submitted By Reporter:
        </span>{" "}
        <span className="font-semibold text-tc-black">
          {detail.reporter.fullName}
        </span>{" "}
        <span className="text-zinc-500">({detail.reporter.email})</span>
        {detail.reporter.phone && (
          <span className="ml-3 text-xs text-tc-ink-muted">
            Phone: {detail.reporter.phone}
          </span>
        )}
      </div>

      {/* Review Decision Controls */}
      <ApprovalReviewPanel
        articleId={detail.id}
        currentStatus={detail.status}
      />

      {/* Media Assets (Featured Image + YouTube + Gallery) */}
      {(detail.featuredImageUrl ||
        youtubeEmbedUrl ||
        detail.galleryMedia.length > 0) && (
        <div className="grid grid-cols-1 gap-6 rounded-lg border border-tc-border bg-tc-white p-5 lg:grid-cols-2">
          {detail.featuredImageUrl && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                Featured Image
              </h2>
              <div className="relative aspect-video overflow-hidden rounded border border-tc-border bg-tc-surface">
                <Image
                  src={detail.featuredImageUrl}
                  alt={detail.en?.title || detail.te?.title || "Featured image"}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            </div>
          )}

          {youtubeEmbedUrl && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                Attached YouTube Video
              </h2>
              <div className="aspect-video overflow-hidden rounded border border-tc-border bg-tc-black">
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
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                Gallery Images ({detail.galleryMedia.length})
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {detail.galleryMedia.map((media) => (
                  <div
                    key={media.id}
                    className="relative aspect-video overflow-hidden rounded border border-tc-border bg-tc-surface"
                  >
                    <Image
                      src={media.public_url}
                      alt={media.file_name}
                      fill
                      unoptimized
                      className="object-cover"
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
          className="space-y-3 rounded-lg border border-tc-border bg-tc-white p-5"
        >
          <div className="border-b border-tc-border pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-tc-red">
              తెలుగు ఎడిషన్ (Telugu)
            </span>
          </div>
          {detail.te ? (
            <>
              <h2 className="text-xl font-bold text-tc-black">
                {detail.te.title}
              </h2>
              {detail.te.subtitle && (
                <p className="text-sm font-medium text-tc-ink-muted">
                  {detail.te.subtitle}
                </p>
              )}
              {detail.te.summary && (
                <div className="rounded border-l-4 border-tc-red bg-tc-surface p-3 text-sm font-medium text-tc-black">
                  {detail.te.summary}
                </div>
              )}
              <div className="whitespace-pre-line text-sm text-tc-ink-muted">
                {detail.te.content}
              </div>
            </>
          ) : (
            <p className="text-sm text-tc-red">
              No Telugu translation provided yet.
            </p>
          )}
        </section>

        <section
          lang="en"
          className="space-y-3 rounded-lg border border-tc-border bg-tc-white p-5"
        >
          <div className="border-b border-tc-border pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-tc-red">
              English Edition
            </span>
          </div>
          {detail.en ? (
            <>
              <h2 className="text-xl font-bold text-tc-black">
                {detail.en.title}
              </h2>
              {detail.en.subtitle && (
                <p className="text-sm font-medium text-tc-ink-muted">
                  {detail.en.subtitle}
                </p>
              )}
              {detail.en.summary && (
                <div className="rounded border-l-4 border-tc-red bg-tc-surface p-3 text-sm font-medium text-tc-black">
                  {detail.en.summary}
                </div>
              )}
              <div className="whitespace-pre-line text-sm text-tc-ink-muted">
                {detail.en.content}
              </div>
            </>
          ) : (
            <p className="text-sm text-tc-red">
              No English translation provided yet.
            </p>
          )}
        </section>
      </div>

      {/* Revision History */}
      <section className="rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Revision History ({detail.reviews.length})
        </h2>
        {detail.reviews.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {detail.reviews.map((rev) => (
              <li
                key={rev.id}
                className="rounded border border-tc-border bg-tc-surface p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase text-tc-black">
                    {rev.decision.replace("_", " ")} — {rev.reviewerName}
                  </span>
                  <span className="text-zinc-500">
                    {formatIstDateTime(rev.created_at, "en")}
                  </span>
                </div>
                <p className="mt-1 text-tc-ink-muted">
                  {rev.comments || "No feedback notes."}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-tc-ink-muted">
            No previous editorial reviews recorded for this article.
          </p>
        )}
      </section>
    </div>
  );
}
