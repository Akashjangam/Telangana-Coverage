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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#121212] sm:text-2xl">
            My Articles
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage drafts, address Owner revision notes, and track published
            stories.
          </p>
        </div>

        <Link
          href="/reporter/articles/new"
          className="inline-flex min-h-[38px] items-center rounded bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22]"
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
                "rounded border px-3.5 py-1.5 text-xs font-bold transition-colors",
                isCurrent
                  ? "border-[#C8102E] bg-[#C8102E] text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-[#C8102E] hover:text-[#C8102E]"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Articles Table */}
      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {articles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Headline (EN / TE)</th>
                  <th className="px-4 py-3">Category / District</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {articles.map((article) => {
                  const badge = STATUS_BADGE_STYLES[article.status];
                  const canEdit =
                    article.status === "draft" ||
                    article.status === "changes_requested";

                  return (
                    <tr key={article.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#121212]">
                          {article.headlineEn || article.headlineTe || article.slug}
                        </p>
                        {article.headlineTe && article.headlineEn && (
                          <p className="mt-0.5 text-xs text-zinc-600" lang="te">
                            {article.headlineTe}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        <span className="font-semibold text-[#121212]">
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
                            "inline-block rounded px-2 py-0.5 text-[11px] font-bold",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-zinc-500">
                        {formatIstDateTime(article.updated_at, "en")}
                      </td>
                      <td className="space-x-3 px-4 py-3 text-right">
                        <Link
                          href={`/reporter/articles/${article.id}/edit`}
                          className="text-xs font-bold text-[#C8102E] hover:underline"
                        >
                          {canEdit ? "Edit" : "Inspect"}
                        </Link>
                        {article.status === "published" && (
                          <Link
                            href={`/te/news/${article.slug}`}
                            target="_blank"
                            className="text-xs font-bold text-[#121212] hover:text-[#C8102E] hover:underline"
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
          <div className="p-8 text-center text-sm text-zinc-600">
            No articles found for filter &ldquo;{activeStatus.replace("_", " ")}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
