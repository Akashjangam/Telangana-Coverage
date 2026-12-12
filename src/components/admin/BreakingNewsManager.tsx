"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  deleteBreakingNewsAction,
  saveBreakingNewsAction,
} from "@/lib/admin/media-ads-actions";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";
import type { BreakingNewsItem } from "@/types/database";

interface BreakingNewsManagerProps {
  items: BreakingNewsItem[];
  publishedArticles: Array<{ id: string; slug: string; title: string }>;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function BreakingNewsManager({
  items,
  publishedArticles,
}: BreakingNewsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [editingId, setEditingId] = useState("");
  const [headlineTe, setHeadlineTe] = useState("");
  const [headlineEn, setHeadlineEn] = useState("");
  const [articleId, setArticleId] = useState("");
  const [priority, setPriority] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function resetForm() {
    setEditingId("");
    setHeadlineTe("");
    setHeadlineEn("");
    setArticleId("");
    setPriority(10);
    setIsActive(true);
    setStartsAt("");
    setEndsAt("");
  }

  function startEdit(item: BreakingNewsItem) {
    setEditingId(item.id);
    setHeadlineTe(item.text_te);
    setHeadlineEn(item.text_en);
    setArticleId(item.article_id ?? "");
    setPriority(item.priority);
    setIsActive(item.is_active);
    setStartsAt(toDatetimeLocalValue(item.starts_at));
    setEndsAt(toDatetimeLocalValue(item.expires_at));
    setBanner(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await saveBreakingNewsAction({
          id: editingId || undefined,
          headlineTe,
          headlineEn,
          articleId,
          priority: Number(priority) || 0,
          isActive,
          startsAt,
          endsAt,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        resetForm();
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to save breaking news item."),
        });
      }
    });
  }

  function handleToggleActive(item: BreakingNewsItem) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveBreakingNewsAction({
          id: item.id,
          headlineTe: item.text_te,
          headlineEn: item.text_en,
          articleId: item.article_id ?? "",
          priority: item.priority,
          isActive: !item.is_active,
          startsAt: item.starts_at ?? "",
          endsAt: item.expires_at ?? "",
        });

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
          text: formatAdminError(err, "Unable to toggle breaking news item."),
        });
      }
    });
  }

  function handleDelete(item: BreakingNewsItem) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete breaking news "${item.text_en}"?`)
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteBreakingNewsAction(item.id);
        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          if (editingId === item.id) resetForm();
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to delete breaking news item."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Breaking News Ticker
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Publish bilingual breaking news alerts with priority ordering and
            optional start/end schedules.
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded border border-zinc-200 bg-white p-5"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            {editingId ? "Edit Breaking News Item" : "Add Breaking News Ticker"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#C8102E] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Telugu Ticker Headline *
            </label>
            <input
              type="text"
              required
              lang="te"
              value={headlineTe}
              onChange={(e) => setHeadlineTe(e.target.value)}
              placeholder="బ్రేకింగ్ న్యూస్ తెలుగు శీర్షిక..."
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              English Ticker Headline *
            </label>
            <input
              type="text"
              required
              value={headlineEn}
              onChange={(e) => setHeadlineEn(e.target.value)}
              placeholder="Breaking news English headline..."
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Link Published Article
            </label>
            <select
              value={articleId}
              onChange={(e) => setArticleId(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            >
              <option value="">-- No linked story --</option>
              {publishedArticles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Priority (Higher = First)
            </label>
            <input
              type="number"
              min={0}
              max={999}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Starts At (Optional)
            </label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Ends / Expires At (Optional)
            </label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm font-medium text-[#121212]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#C8102E]"
            />
            <span>Active on Public Ticker</span>
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
          >
            {isPending
              ? "Saving..."
              : editingId
                ? "Update Ticker"
                : "+ Add Breaking News"}
          </button>
        </div>
      </form>

      {/* Ticker Items Table */}
      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Bilingual Ticker</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-xs font-extrabold tabular-nums text-[#121212]">
                      {item.priority}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#121212]">
                        {item.text_en}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600" lang="te">
                        {item.text_te}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-zinc-500">
                      <p>
                        Start:{" "}
                        {item.starts_at
                          ? formatIstDateTime(item.starts_at, "en")
                          : "Immediate"}
                      </p>
                      <p>
                        End:{" "}
                        {item.expires_at
                          ? formatIstDateTime(item.expires_at, "en")
                          : "No expiry"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(item)}
                        className={cn(
                          "rounded px-2.5 py-0.5 text-[11px] font-bold",
                          item.is_active
                            ? "bg-emerald-600 text-white"
                            : "bg-zinc-200 text-zinc-700"
                        )}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="space-x-2 px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-[#121212] hover:border-[#121212]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(item)}
                        className="rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-white"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-zinc-600">
            No breaking news items configured yet.
          </div>
        )}
      </div>
    </div>
  );
}
