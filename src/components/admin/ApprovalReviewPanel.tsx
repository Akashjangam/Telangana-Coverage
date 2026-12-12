"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  publishArticleAction,
  reviewArticleAction,
} from "@/lib/admin/actions";
import { cn } from "@/lib/utils/cn";
import type { ArticleStatus, ReviewDecision } from "@/types/database";

interface ApprovalReviewPanelProps {
  articleId: string;
  currentStatus: ArticleStatus;
}

export function ApprovalReviewPanel({
  articleId,
  currentStatus,
}: ApprovalReviewPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleDecision(decision: ReviewDecision) {
    setBanner(null);

    if (decision === "changes_requested" && !feedback.trim()) {
      setBanner({
        type: "error",
        text: "Please enter revision feedback before requesting changes.",
      });
      return;
    }

    startTransition(async () => {
      try {
        const result = await reviewArticleAction({
          articleId,
          decision,
          feedback,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        if (decision !== "approved") {
          setFeedback("");
        }
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Failed to submit review decision."),
        });
      }
    });
  }

  function handlePublishNow() {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await publishArticleAction({
          articleId,
          mode: "now",
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Failed to publish article."),
        });
      }
    });
  }

  return (
    <div className="space-y-5 rounded border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
        <div>
          <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Editorial Review Decision
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Approving marks the story ready; publishing remains a separate
            Owner action.
          </p>
        </div>

        <Link
          href={`/admin/news/${articleId}/edit`}
          className="rounded border border-zinc-200 bg-[#F4F4F5] px-3 py-1.5 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
        >
          Edit Bilingual Content
        </Link>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded border px-3.5 py-2.5 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      <div>
        <label
          htmlFor="review-feedback"
          className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
        >
          Editorial Feedback / Revision Notes (Required for Request Changes)
        </label>
        <textarea
          id="review-feedback"
          rows={3}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Specify factual checks, Telugu spelling adjustments, headline edits, or image requirements..."
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("approved")}
          className="rounded bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
        >
          {isPending ? "Working..." : "Approve Story"}
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("changes_requested")}
          className="rounded bg-amber-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
        >
          Request Changes
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("rejected")}
          className="rounded border border-[#C8102E] bg-white px-4 py-2 text-sm font-bold text-[#C8102E] transition-colors hover:bg-[#C8102E] hover:text-white disabled:opacity-60"
        >
          Reject
        </button>

        {currentStatus === "approved" && (
          <button
            type="button"
            disabled={isPending}
            onClick={handlePublishNow}
            className="ml-auto rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
          >
            Publish Now →
          </button>
        )}
      </div>
    </div>
  );
}
