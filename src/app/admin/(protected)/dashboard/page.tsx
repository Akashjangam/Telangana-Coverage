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
    {
      label: "Total Articles",
      value: metrics.totalArticles,
      href: "/admin/news",
      accent: false,
    },
    {
      label: "Published",
      value: metrics.publishedArticles,
      href: "/admin/news?status=published",
      accent: false,
    },
    {
      label: "Pending Approvals",
      value: metrics.pendingApprovals,
      href: "/admin/approvals",
      accent: metrics.pendingApprovals > 0,
    },
    {
      label: "Drafts",
      value: metrics.draftArticles,
      href: "/admin/news?status=draft",
      accent: false,
    },
    {
      label: "Active Reporters",
      value: metrics.activeReporters,
      href: "/admin/reporters",
      accent: false,
    },
    {
      label: "Total Views",
      value: metrics.totalViews.toLocaleString(),
      href: "/admin/analytics",
      accent: false,
    },
    {
      label: "Today's Editions",
      value: metrics.todaysPublications,
      href: "/admin/news?status=published",
      accent: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial Desk Header & Quick Actions */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">
            Owner / Editor-in-Chief Desk
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Editorial Command Center
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Signed in as{" "}
            <span className="font-semibold text-[#121212]">
              {profile.full_name}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/news/create"
            className="inline-flex min-h-[38px] items-center rounded bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22]"
          >
            + New Story
          </Link>
          <Link
            href="/admin/approvals"
            className="inline-flex min-h-[38px] items-center rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
          >
            Review Queue ({metrics.pendingApprovals})
          </Link>
          <Link
            href="/admin/advertisements"
            className="inline-flex min-h-[38px] items-center rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
          >
            Manage Ads
          </Link>
          <Link
            href="/admin/media"
            className="inline-flex min-h-[38px] items-center rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
          >
            Media Library
          </Link>
        </div>
      </div>

      {/* Editorial Newsroom Desk KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {metricCards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className={cn(
              "group flex flex-col justify-between rounded border bg-white p-4 transition-colors hover:border-[#C8102E]",
              card.accent
                ? "border-[#C8102E]/60 border-t-2 border-t-[#C8102E]"
                : "border-zinc-200"
            )}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
              {card.label}
            </p>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p
                className={cn(
                  "text-2xl font-extrabold tabular-nums tracking-tight",
                  card.accent ? "text-[#C8102E]" : "text-[#121212]"
                )}
              >
                {card.value}
              </p>
              <span className="text-[11px] font-semibold text-zinc-400 transition-colors group-hover:text-[#C8102E]">
                →
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pending Approval Queue Preview */}
        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Pending Approval Queue
            </h2>
            <Link
              href="/admin/approvals"
              className="shrink-0 text-xs font-bold text-[#C8102E] hover:underline"
            >
              Open full queue →
            </Link>
          </div>

          {pendingQueue.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-3 py-2.5">Headline</th>
                    <th className="px-3 py-2.5">Reporter</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {pendingQueue.map((item) => {
                    const badge = STATUS_BADGE_STYLES[item.status];
                    return (
                      <tr key={item.id} className="hover:bg-zinc-50">
                        <td className="px-3 py-3">
                          <p className="line-clamp-1 font-semibold text-[#121212]" lang="te">
                            {item.titleTe || item.titleEn || item.slug}
                          </p>
                          <p className="text-xs text-zinc-600">
                            {item.categoryName}
                            {item.districtName ? ` • ${item.districtName}` : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-xs font-medium text-zinc-600">
                          {item.reporterName}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-block rounded px-2 py-0.5 text-[11px] font-bold",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Link
                            href={`/admin/approvals/${item.id}`}
                            className="text-xs font-bold text-[#C8102E] hover:underline"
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
            <div className="rounded border border-dashed border-zinc-200 bg-[#F4F4F5] p-6 text-center text-sm text-zinc-600">
              No stories are currently waiting in the approval queue.
            </div>
          )}
        </section>

        {/* Recent Audit Activity */}
        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Recent Audit Activity
            </h2>
            <Link
              href="/admin/audit-logs"
              className="shrink-0 text-xs font-bold text-[#C8102E] hover:underline"
            >
              All logs →
            </Link>
          </div>

          {recentAuditLogs.length > 0 ? (
            <ul className="space-y-2.5">
              {recentAuditLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded border border-zinc-200 bg-[#F4F4F5] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#121212]">
                      {log.action}
                    </span>
                    <span className="tabular-nums text-[11px] text-zinc-500">
                      {formatIstDateTime(log.created_at, "en")}
                    </span>
                  </div>
                  <p className="mt-1 text-zinc-600">
                    By {log.actorName} • {log.entity_type}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-600">
              No audit log activity recorded yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
