"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  publishArticleAction,
  updateArticleLifecycleAction,
} from "@/lib/admin/actions";
import type { ArticleStatus } from "@/types/database";

interface AdminNewsTableActionsProps {
  articleId: string;
  slug: string;
  status: ArticleStatus;
  isLead: boolean;
  isSupporting: boolean;
}

export function AdminNewsTableActions({
  articleId,
  slug,
  status,
  isLead,
  isSupporting,
}: AdminNewsTableActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  function runPublish(mode: "now" | "schedule") {
    setErrorText(null);
    startTransition(async () => {
      try {
        const result = await publishArticleAction({
          articleId,
          mode,
          scheduledFor,
        });
        if (result.status === "error") {
          setErrorText(result.message);
          return;
        }
        setShowSchedule(false);
        router.refresh();
      } catch (err) {
        setErrorText(formatAdminError(err, "Unable to publish article."));
      }
    });
  }

  function runLifecycle(
    action:
      | "unpublish"
      | "archive"
      | "delete"
      | "toggle_lead"
      | "toggle_supporting"
  ) {
    if (
      action === "delete" &&
      typeof window !== "undefined" &&
      !window.confirm("Permanently delete this article?")
    ) {
      return;
    }

    setErrorText(null);
    startTransition(async () => {
      try {
        const result = await updateArticleLifecycleAction({ articleId, action });
        if (result.status === "error") {
          setErrorText(result.message);
          return;
        }
        router.refresh();
      } catch (err) {
        setErrorText(formatAdminError(err, "Unable to update article."));
      }
    });
  }

  return (
    <div className="space-y-2 text-right">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Link
          href={`/admin/news/${articleId}/edit`}
          className="rounded border border-tc-border bg-white px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-black"
        >
          Edit
        </Link>

        {status === "pending_review" && (
          <Link
            href={`/admin/approvals/${articleId}`}
            className="rounded bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Review
          </Link>
        )}

        {status !== "published" && status !== "archived" && (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => runPublish("now")}
              className="rounded bg-tc-success px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              Publish Now
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setShowSchedule((prev) => !prev)}
              className="rounded border border-tc-border bg-tc-surface px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-red"
            >
              Schedule
            </button>
          </>
        )}

        {status === "published" && (
          <>
            <Link
              href={`/te/news/${slug}`}
              target="_blank"
              className="rounded border border-tc-border bg-tc-surface px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-red"
            >
              Live ↗
            </Link>
            <button
              type="button"
              disabled={isPending}
              onClick={() => runLifecycle("unpublish")}
              className="rounded border border-amber-500 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
            >
              Unpublish
            </button>
          </>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => runLifecycle("toggle_lead")}
          className={
            isLead
              ? "rounded bg-tc-red px-2.5 py-1 text-xs font-semibold text-white"
              : "rounded border border-tc-border bg-white px-2.5 py-1 text-xs font-semibold text-tc-ink-muted hover:border-tc-red"
          }
        >
          {isLead ? "Lead ★" : "Set Lead"}
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => runLifecycle("toggle_supporting")}
          className={
            isSupporting
              ? "rounded bg-tc-black px-2.5 py-1 text-xs font-semibold text-white"
              : "rounded border border-tc-border bg-white px-2.5 py-1 text-xs font-semibold text-tc-ink-muted hover:border-tc-black"
          }
        >
          {isSupporting ? "Supporting ★" : "Supporting"}
        </button>

        {status !== "archived" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => runLifecycle("archive")}
            className="rounded border border-tc-border bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:border-zinc-800 disabled:opacity-50"
          >
            Archive
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => runLifecycle("delete")}
          className="rounded border border-tc-red/40 bg-white px-2.5 py-1 text-xs font-semibold text-tc-red hover:bg-tc-red hover:text-white disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      {showSchedule && (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded border border-tc-border bg-tc-surface p-2">
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            className="rounded border border-tc-border bg-white px-2 py-1 text-xs text-tc-black"
          />
          <button
            type="button"
            disabled={isPending || !scheduledFor}
            onClick={() => runPublish("schedule")}
            className="rounded bg-tc-black px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            Confirm Schedule
          </button>
        </div>
      )}

      {errorText && (
        <p className="text-xs font-medium text-tc-red">{errorText}</p>
      )}
    </div>
  );
}
