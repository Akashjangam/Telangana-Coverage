"use client";

import { ClipboardCheck, Copy, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  publishArticleAction,
  updateArticleLifecycleAction,
} from "@/lib/admin/actions";
import {
  buildWhatsAppNewsShareText,
  copyTextWithFallback,
} from "@/lib/utils/share";
import type { ArticleStatus } from "@/types/database";

interface AdminNewsTableActionsProps {
  articleId: string;
  slug: string;
  status: ArticleStatus;
  isLead: boolean;
  isSupporting: boolean;
  title?: string;
  subtitle?: string | null;
  summary?: string | null;
  siteUrl?: string;
  whatsappChannelUrl?: string | null;
}

export function AdminNewsTableActions({
  articleId,
  slug,
  status,
  isLead,
  isSupporting,
  title,
  subtitle,
  summary,
  siteUrl,
  whatsappChannelUrl,
}: AdminNewsTableActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyWhatsAppPost() {
    const resolvedBase =
      siteUrl?.replace(/\/+$/, "") ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const articleUrl = `${resolvedBase}/te/news/${slug}`;
    const postText = buildWhatsAppNewsShareText({
      title: title || slug,
      subheadline: subtitle,
      summary,
      url: articleUrl,
      whatsappChannelUrl,
    });

    const didCopy = await copyTextWithFallback(postText);
    if (!didCopy) {
      setErrorText("Unable to copy WhatsApp post to clipboard.");
      return;
    }

    setErrorText(null);
    setCopiedWhatsApp(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => setCopiedWhatsApp(false), 2200);
  }

  function runPublish(mode: "now" | "schedule") {
    setErrorText(null);
    setActiveAction(`publish:${mode}`);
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
      } finally {
        setActiveAction(null);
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
    setActiveAction(action);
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
      } finally {
        setActiveAction(null);
      }
    });
  }

  return (
    <div className="space-y-2 text-right">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Link
          href={`/admin/news/${articleId}/edit`}
          className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-[#121212] transition-colors hover:border-[#121212]"
        >
          Edit
        </Link>

        {status === "pending_review" && (
          <Link
            href={`/admin/approvals/${articleId}`}
            className="rounded bg-[#121212] px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-[#C8102E]"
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
              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending && activeAction === "publish:now" && (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              )}
              <span>
                {isPending && activeAction === "publish:now"
                  ? "Publishing..."
                  : "Publish Now"}
              </span>
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setShowSchedule((prev) => !prev)}
              className="rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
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
              className="rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
            >
              Live ↗
            </Link>
            <button
              type="button"
              onClick={handleCopyWhatsAppPost}
              className={
                copiedWhatsApp
                  ? "inline-flex items-center gap-1 rounded border border-emerald-600/40 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"
                  : "inline-flex items-center gap-1 rounded border border-[#25D366]/50 bg-white px-2.5 py-1 text-xs font-bold text-[#128C7E] transition-colors hover:border-[#25D366] hover:bg-[#25D366]/10"
              }
            >
              {copiedWhatsApp ? (
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedWhatsApp ? "Copied Post!" : "Copy WhatsApp Post"}
              </span>
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => runLifecycle("unpublish")}
              className="inline-flex items-center gap-1 rounded border border-amber-500 bg-white px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending && activeAction === "unpublish" && (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              )}
              <span>Unpublish</span>
            </button>
          </>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => runLifecycle("toggle_lead")}
          className={
            isLead
              ? "rounded bg-[#C8102E] px-2.5 py-1 text-xs font-bold text-white"
              : "rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:border-[#C8102E] hover:text-[#C8102E]"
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
              ? "rounded bg-[#121212] px-2.5 py-1 text-xs font-bold text-white"
              : "rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:border-[#121212] hover:text-[#121212]"
          }
        >
          {isSupporting ? "Supporting ★" : "Supporting"}
        </button>

        {status !== "archived" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => runLifecycle("archive")}
            className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:border-zinc-800 hover:text-[#121212] disabled:opacity-50"
          >
            Archive
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => runLifecycle("delete")}
          className="inline-flex items-center gap-1 rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#C8102E] transition-colors hover:bg-[#C8102E] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending && activeAction === "delete" && (
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending && activeAction === "delete" ? "Deleting..." : "Delete"}
          </span>
        </button>
      </div>

      {showSchedule && (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded border border-zinc-200 bg-[#F4F4F5] p-2">
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
          <button
            type="button"
            disabled={isPending || !scheduledFor}
            onClick={() => runPublish("schedule")}
            className="rounded bg-[#121212] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#C8102E] disabled:opacity-50"
          >
            Confirm Schedule
          </button>
        </div>
      )}

      {errorText && (
        <p className="text-xs font-medium text-[#C8102E]">{errorText}</p>
      )}
    </div>
  );
}
