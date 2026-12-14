"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  publishArticleAction,
  reviewArticleAction,
} from "@/lib/admin/actions";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  getEditorialPriorityMeta,
  type SuggestedEditorialPriority,
} from "@/lib/editorial/priority";
import { cn } from "@/lib/utils/cn";
import type { ArticleStatus, ReviewDecision } from "@/types/database";

export interface ApprovalPlacementFlags {
  isLead: boolean;
  isSupporting: boolean;
  isBreaking: boolean;
}

interface ApprovalReviewPanelProps {
  articleId: string;
  currentStatus: ArticleStatus;
  suggestedPriority?: SuggestedEditorialPriority;
  initialPlacement?: ApprovalPlacementFlags;
}

export function ApprovalReviewPanel({
  articleId,
  currentStatus,
  suggestedPriority = "standard",
  initialPlacement,
}: ApprovalReviewPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isLead, setIsLead] = useState(initialPlacement?.isLead ?? false);
  const [isSupporting, setIsSupporting] = useState(
    initialPlacement?.isSupporting ?? false
  );
  const [isBreaking, setIsBreaking] = useState(
    initialPlacement?.isBreaking ?? false
  );
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const priorityMeta = getEditorialPriorityMeta(suggestedPriority);

  function getApproveButtonLabel(): string {
    if (currentStatus === "approved") {
      return "Update Approved Placement";
    }
    const activeCount = [isLead, isSupporting, isBreaking].filter(Boolean).length;
    if (activeCount > 1) return "Approve & Confirm Placement";
    if (isLead) return "Approve & Confirm Lead ★";
    if (isSupporting) return "Approve & Confirm Support ★";
    if (isBreaking) return "Approve & Confirm Breaking";
    return "Approve Story";
  }

  function handleDecision(
    decision: ReviewDecision,
    placementOverride?: ApprovalPlacementFlags
  ) {
    setBanner(null);

    if (decision === "changes_requested" && !feedback.trim()) {
      setBanner({
        type: "error",
        text: "Please enter revision feedback before requesting changes.",
      });
      return;
    }

    const activePlacement: ApprovalPlacementFlags = placementOverride ?? {
      isLead,
      isSupporting,
      isBreaking,
    };

    if (placementOverride) {
      setIsLead(placementOverride.isLead);
      setIsSupporting(placementOverride.isSupporting);
      setIsBreaking(placementOverride.isBreaking);
    }

    setActiveAction(decision);
    startTransition(async () => {
      try {
        const result = await reviewArticleAction({
          articleId,
          decision,
          feedback,
          placement: decision === "approved" ? activePlacement : undefined,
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
      } finally {
        setActiveAction(null);
      }
    });
  }

  function handleConfirmSuggestedApproval() {
    const placementMap: Record<
      Exclude<SuggestedEditorialPriority, "standard">,
      ApprovalPlacementFlags
    > = {
      lead: { isLead: true, isSupporting: false, isBreaking: false },
      supporting: { isLead: false, isSupporting: true, isBreaking: false },
      breaking: { isLead: false, isSupporting: false, isBreaking: true },
    };

    if (suggestedPriority === "standard") {
      handleDecision("approved", {
        isLead: false,
        isSupporting: false,
        isBreaking: false,
      });
      return;
    }

    handleDecision("approved", placementMap[suggestedPriority]);
  }

  function handlePublishNow() {
    setBanner(null);
    setActiveAction("publish");
    startTransition(async () => {
      try {
        const result = await publishArticleAction({
          articleId,
          mode: "now",
          placement: { isLead, isSupporting, isBreaking },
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
      } finally {
        setActiveAction(null);
      }
    });
  }

  const quickConfirmLabel =
    suggestedPriority === "lead"
      ? "Confirm Lead & Approve ★"
      : suggestedPriority === "supporting"
        ? "Confirm Support & Approve ★"
        : suggestedPriority === "breaking"
          ? "Confirm Breaking & Approve"
          : null;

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
          Edit Telugu Content
        </Link>
      </div>

      {/* Suggested Priority & Confirmed Editorial Placement */}
      <div className="space-y-3 rounded border border-zinc-200 bg-[#F4F4F5] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">
              Reporter Suggested Priority:
            </span>
            <span
              className={cn(
                "rounded px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide",
                priorityMeta.badgeClassName
              )}
            >
              {priorityMeta.label}
            </span>
            <span className="text-xs text-zinc-600">
              — {priorityMeta.description}
            </span>
          </div>

          {quickConfirmLabel &&
            currentStatus !== "approved" &&
            currentStatus !== "published" && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmSuggestedApproval}
                className="rounded bg-[#121212] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#C8102E] disabled:opacity-60"
              >
                {isPending ? "Working..." : quickConfirmLabel}
              </button>
            )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#121212]">
              Confirm Placement:
            </span>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isLead}
                onChange={(e) => setIsLead(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Lead Story</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isSupporting}
                onChange={(e) => setIsSupporting(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Supporting Story</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#121212]">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="h-4 w-4 accent-[#C8102E]"
              />
              <span>Breaking News</span>
            </label>
          </div>

          {(isLead || isSupporting || isBreaking) && (
            <button
              type="button"
              onClick={() => {
                setIsLead(false);
                setIsSupporting(false);
                setIsBreaking(false);
              }}
              className="text-xs font-bold text-zinc-600 underline hover:text-[#C8102E]"
            >
              Reset to Standard
            </button>
          )}
        </div>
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
          className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && activeAction === "approved" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && activeAction === "approved"
              ? "Approving..."
              : getApproveButtonLabel()}
          </span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("changes_requested")}
          className="inline-flex items-center gap-1.5 rounded bg-amber-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && activeAction === "changes_requested" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && activeAction === "changes_requested"
              ? "Sending..."
              : "Request Changes"}
          </span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("rejected")}
          className="inline-flex items-center gap-1.5 rounded border border-[#C8102E] bg-white px-4 py-2 text-sm font-bold text-[#C8102E] transition-colors hover:bg-[#C8102E] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && activeAction === "rejected" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && activeAction === "rejected"
              ? "Rejecting..."
              : "Reject"}
          </span>
        </button>

        {currentStatus === "approved" && (
          <button
            type="button"
            disabled={isPending}
            onClick={handlePublishNow}
            className="ml-auto inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending && activeAction === "publish" && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isPending && activeAction === "publish"
                ? "Publishing..."
                : "Publish Now →"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
