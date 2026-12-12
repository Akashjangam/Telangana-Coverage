import Link from "next/link";
import { getAdminDashboardData } from "@/lib/admin/queries";
import { requireOwner } from "@/lib/auth/guards";
import { STATUS_BADGE_STYLES } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function AdminDashboardPage() {
  const { profile } = await requireOwner();
  const { metrics, pendingQueue, recentAuditLogs } =
    await getAdminDashboardData();

  const metricCards = [
    { label: "Total Articles", value: metrics.totalArticles, href: "/admin/news" },
    {
      label: "Published",
      value: metrics.publishedArticles,
      href: "/admin/news?status=published",
    },
    {
      label: "Pending Approvals",
      value: metrics.pendingApprovals,
      href: "/admin/approvals",
    },
    {
      label: "Drafts",
      value: metrics.draftArticles,
      href: "/admin/news?status=draft",
    },
    {
      label: "Active Reporters",
      value: metrics.activeReporters,
      href: "/admin/reporters",
    },
    {
      label: "Total Views",
      value: metrics.totalViews.toLocaleString(),
      href: "/admin/analytics",
    },
    {
      label: "Today's Publications",
      value: metrics.todaysPublications,
      href: "/admin/news?status=published",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            Editorial Command Center
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Signed in as <span className="font-semibold">{profile.full_name}</span>{" "}
            (Owner)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/approvals"
            className="rounded-md border border-tc-border bg-white px-4 py-2 text-sm font-semibold text-tc-black hover:border-tc-red"
          >
            Approval Queue ({metrics.pendingApprovals})
          </Link>
          <Link
            href="/admin/news/create"
            className="rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark"
          >
            + New Article
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {metricCards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-lg border border-tc-border bg-tc-white p-4 transition-colors hover:border-tc-red"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-extrabold text-tc-black">
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pending Approval Queue Preview */}
        <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              Pending Approval Queue
            </h2>
            <Link
              href="/admin/approvals"
              className="text-xs font-semibold text-tc-red hover:underline"
            >
              Open full queue →
            </Link>
          </div>

          {pendingQueue.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="pb-2 pr-3">Headline</th>
                    <th className="pb-2 pr-3">Reporter</th>
                    <th className="pb-2 pr-3">Status</th>
                    <th className="pb-2 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tc-border">
                  {pendingQueue.map((item) => {
                    const badge = STATUS_BADGE_STYLES[item.status];
                    return (
                      <tr key={item.id}>
                        <td className="py-3 pr-3">
                          <p className="line-clamp-1 font-semibold text-tc-black">
                            {item.titleEn || item.titleTe || item.slug}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {item.categoryName}
                            {item.districtName ? ` • ${item.districtName}` : ""}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs text-tc-ink-muted">
                          {item.reporterName}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            href={`/admin/approvals/${item.id}`}
                            className="text-xs font-semibold text-tc-red hover:underline"
                          >
                            Review Story
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded border border-dashed border-tc-border bg-tc-surface p-6 text-center text-sm text-tc-ink-muted">
              No stories are currently waiting in the approval queue.
            </div>
          )}
        </section>

        {/* Recent Audit Activity */}
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              Recent Audit Activity
            </h2>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-semibold text-tc-red hover:underline"
            >
              All logs →
            </Link>
          </div>

          {recentAuditLogs.length > 0 ? (
            <ul className="space-y-3">
              {recentAuditLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded border border-tc-border bg-tc-surface p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-tc-black">{log.action}</span>
                    <span className="text-[11px] text-zinc-500">
                      {formatIstDateTime(log.created_at, "en")}
                    </span>
                  </div>
                  <p className="mt-1 text-tc-ink-muted">
                    By {log.actorName} • {log.entity_type}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-tc-ink-muted">
              No audit log activity recorded yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
