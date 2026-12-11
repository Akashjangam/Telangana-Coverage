"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  deleteFeedbackAction,
  updateFeedbackStatusAction,
} from "@/lib/admin/settings-feedback-actions";
import type { AdminFeedbackRow } from "@/lib/admin/settings-analytics-queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";
import type { FeedbackStatus } from "@/types/database";

interface FeedbackInboxManagerProps {
  items: AdminFeedbackRow[];
  activeFilter: string;
}

const FILTERS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "reviewed", label: "Reviewed" },
  { key: "archived", label: "Archived" },
];

const STATUS_STYLE: Record<FeedbackStatus, string> = {
  new: "bg-blue-100 text-blue-800",
  reviewed: "bg-tc-success/15 text-tc-success",
  archived: "bg-zinc-200 text-zinc-700",
};

export function FeedbackInboxManager({
  items,
  activeFilter,
}: FeedbackInboxManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleStatusChange(feedbackId: string, status: FeedbackStatus) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateFeedbackStatusAction({ feedbackId, status });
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
          text: formatAdminError(err, "Unable to update feedback status."),
        });
      }
    });
  }

  function handleDelete(feedbackId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Permanently delete this feedback message?")
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteFeedbackAction(feedbackId);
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
          text: formatAdminError(err, "Unable to delete feedback."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Reader Feedback Inbox
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Review reader news tips, editorial corrections, and public feedback
          submitted from the Contact page.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((tab) => {
          const href =
            tab.key === "all"
              ? "/admin/feedback"
              : `/admin/feedback?status=${tab.key}`;
          return (
            <Link
              key={tab.key}
              href={href}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                activeFilter === tab.key
                  ? "border-tc-red bg-tc-red text-white"
                  : "border-tc-border bg-white text-tc-ink-muted hover:border-tc-red hover:text-tc-red"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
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

      {items.length > 0 ? (
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-tc-border bg-tc-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-tc-border pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase",
                        STATUS_STYLE[item.status]
                      )}
                    >
                      {item.status}
                    </span>
                    <h2 className="text-base font-bold text-tc-black">
                      {item.subject}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    From <span className="font-semibold text-tc-black">{item.name}</span>
                    {item.email ? ` • ${item.email}` : ""}
                    {item.phone ? ` • ${item.phone}` : ""}
                    {item.districtName ? ` • ${item.districtName}` : ""}
                  </p>
                </div>

                <span className="text-xs text-zinc-500">
                  {formatIstDateTime(item.created_at, "en")}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-line text-sm text-tc-ink-muted">
                {item.message}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                {item.status !== "reviewed" && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusChange(item.id, "reviewed")}
                    className="rounded bg-tc-success px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    Mark Reviewed
                  </button>
                )}

                {item.status !== "archived" && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusChange(item.id, "archived")}
                    className="rounded border border-tc-border bg-tc-surface px-3 py-1.5 text-xs font-semibold text-tc-black hover:border-tc-black disabled:opacity-50"
                  >
                    Archive
                  </button>
                )}

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(item.id)}
                  className="rounded border border-tc-red/40 px-3 py-1.5 text-xs font-semibold text-tc-red hover:bg-tc-red hover:text-white disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-white p-8 text-center text-sm text-tc-ink-muted">
          No feedback messages in &ldquo;{activeFilter}&rdquo;.
        </div>
      )}
    </div>
  );
}
