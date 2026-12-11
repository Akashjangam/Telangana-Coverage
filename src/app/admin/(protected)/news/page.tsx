import Link from "next/link";
import { AdminNewsTableActions } from "@/components/admin/AdminNewsTableActions";
import { getAdminNewsList } from "@/lib/admin/queries";
import { requireOwner } from "@/lib/auth/guards";
import { STATUS_BADGE_STYLES } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

const NEWS_FILTERS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Pending Review" },
  { key: "approved", label: "Approved" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
  { key: "changes_requested", label: "Changes Requested" },
  { key: "archived", label: "Archived" },
];

export default async function AdminNewsManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireOwner();
  const resolved = await searchParams;
  const activeFilter = resolved.status || "all";

  const articles = await getAdminNewsList(activeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            News Management
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Publish, schedule, unpublish, feature as Lead/Supporting, archive,
            or edit bilingual articles.
          </p>
        </div>

        <Link
          href="/admin/news/create"
          className="rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark"
        >
          + Create Article
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {NEWS_FILTERS.map((tab) => {
          const isCurrent = activeFilter === tab.key;
          const href =
            tab.key === "all"
              ? "/admin/news"
              : `/admin/news?status=${tab.key}`;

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

      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {articles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Headline / Taxonomy</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Status & Schedule</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {articles.map((article) => {
                  const badge = STATUS_BADGE_STYLES[article.status];
                  return (
                    <tr key={article.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-tc-black">
                          {article.titleEn || article.titleTe || article.slug}
                        </p>
                        {article.titleTe && article.titleEn && (
                          <p className="mt-0.5 text-xs text-tc-ink-muted">
                            {article.titleTe}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-zinc-500">
                          {article.categoryName}
                          {article.districtName
                            ? ` • ${article.districtName}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-tc-ink-muted">
                        {article.reporterName}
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
                        {article.scheduledFor && (
                          <p className="mt-1 text-[11px] text-blue-700">
                            Scheduled:{" "}
                            {formatIstDateTime(article.scheduledFor, "en")}
                          </p>
                        )}
                        {article.publishedAt && (
                          <p className="mt-1 text-[11px] text-zinc-500">
                            Published:{" "}
                            {formatIstDateTime(article.publishedAt, "en")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-tc-black">
                        {article.viewCount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <AdminNewsTableActions
                          articleId={article.id}
                          slug={article.slug}
                          status={article.status}
                          isLead={article.isLead}
                          isSupporting={article.isSupporting}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            No articles found for filter &ldquo;{activeFilter.replace("_", " ")}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
