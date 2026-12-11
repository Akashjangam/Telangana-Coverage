import Link from "next/link";
import { requireActiveReporter } from "@/lib/auth/guards";
import {
  getReporterArticles,
  STATUS_BADGE_STYLES,
} from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

const FILTER_TABS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "pending_review", label: "Pending Review" },
  { key: "changes_requested", label: "Changes Requested" },
  { key: "approved", label: "Approved" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
];

export default async function ReporterArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { user } = await requireActiveReporter();
  const resolved = await searchParams;
  const activeStatus = resolved.status || "all";

  const articles = await getReporterArticles(user.id, activeStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">My Articles</h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Manage drafts, address Owner revision notes, and track published
            stories.
          </p>
        </div>

        <Link
          href="/reporter/articles/new"
          className="rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
        >
          + New Article
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => {
          const isCurrent = activeStatus === tab.key;
          const href =
            tab.key === "all"
              ? "/reporter/articles"
              : `/reporter/articles?status=${tab.key}`;

          return (
            <Link
              key={tab.key}
              href={href}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                isCurrent
                  ? "border-tc-red bg-tc-red text-white"
                  : "border-tc-border bg-white text-tc-ink-muted hover:border-tc-red hover:text-tc-red"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Articles Table */}
      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {articles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Headline (EN / TE)</th>
                  <th className="px-4 py-3">Category / District</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {articles.map((article) => {
                  const badge = STATUS_BADGE_STYLES[article.status];
                  const canEdit =
                    article.status === "draft" ||
                    article.status === "changes_requested";

                  return (
                    <tr key={article.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-tc-black">
                          {article.headlineEn || article.headlineTe || article.slug}
                        </p>
                        {article.headlineTe && article.headlineEn && (
                          <p className="mt-0.5 text-xs text-tc-ink-muted">
                            {article.headlineTe}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-tc-ink-muted">
                        <span className="font-medium text-tc-black">
                          {article.categoryName}
                        </span>
                        {article.districtName && (
                          <span className="block text-zinc-500">
                            {article.districtName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {formatIstDateTime(article.updated_at, "en")}
                      </td>
                      <td className="px-4 py-3 text-right space-x-3">
                        <Link
                          href={`/reporter/articles/${article.id}/edit`}
                          className="text-xs font-semibold text-tc-red hover:underline"
                        >
                          {canEdit ? "Edit" : "Inspect"}
                        </Link>
                        {article.status === "published" && (
                          <Link
                            href={`/te/news/${article.slug}`}
                            target="_blank"
                            className="text-xs font-semibold text-tc-black hover:underline"
                          >
                            View Public ↗
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            No articles found for filter &ldquo;{activeStatus.replace("_", " ")}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
