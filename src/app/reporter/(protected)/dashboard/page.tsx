import Link from "next/link";
import { requireActiveReporter } from "@/lib/auth/guards";
import {
  getReporterArticles,
  getReporterRecentReviews,
  STATUS_BADGE_STYLES,
} from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function ReporterDashboardPage() {
  const { user, profile } = await requireActiveReporter();
  const [articles, recentReviews] = await Promise.all([
    getReporterArticles(user.id),
    getReporterRecentReviews(user.id, 5),
  ]);

  const counts = {
    total: articles.length,
    draft: articles.filter((a) => a.status === "draft").length,
    pending_review: articles.filter((a) => a.status === "pending_review")
      .length,
    changes_requested: articles.filter(
      (a) => a.status === "changes_requested"
    ).length,
    approved: articles.filter((a) => a.status === "approved").length,
    published: articles.filter((a) => a.status === "published").length,
  };

  const summaryCards = [
    { label: "Total", value: counts.total, href: "/reporter/articles" },
    {
      label: "Drafts",
      value: counts.draft,
      href: "/reporter/articles?status=draft",
    },
    {
      label: "Pending Review",
      value: counts.pending_review,
      href: "/reporter/articles?status=pending_review",
    },
    {
      label: "Changes Requested",
      value: counts.changes_requested,
      href: "/reporter/articles?status=changes_requested",
    },
    {
      label: "Approved",
      value: counts.approved,
      href: "/reporter/articles?status=approved",
    },
    {
      label: "Published",
      value: counts.published,
      href: "/reporter/articles?status=published",
    },
  ];

  const recentSubmissions = articles.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            Reporter Workspace
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Welcome back,{" "}
            <span className="font-semibold">{profile.full_name}</span>
          </p>
        </div>

        <Link
          href="/reporter/articles/new"
          className="rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
        >
          + New Article
        </Link>
      </div>

      {/* 6 Status Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {summaryCards.map((card) => (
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
        {/* Recent Submissions Table */}
        <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              Recent Submissions
            </h2>
            <Link
              href="/reporter/articles"
              className="text-xs font-semibold text-tc-red hover:underline"
            >
              View all →
            </Link>
          </div>

          {recentSubmissions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="pb-2 pr-3">Headline</th>
                    <th className="pb-2 pr-3">Category</th>
                    <th className="pb-2 pr-3">Status</th>
                    <th className="pb-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tc-border">
                  {recentSubmissions.map((item) => {
                    const badge = STATUS_BADGE_STYLES[item.status];
                    return (
                      <tr key={item.id}>
                        <td className="py-3 pr-3">
                          <p className="line-clamp-1 font-semibold text-tc-black">
                            {item.headlineEn || item.headlineTe || item.slug}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {formatIstDateTime(item.updated_at, "en")}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs text-tc-ink-muted">
                          {item.categoryName}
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
                            href={`/reporter/articles/${item.id}/edit`}
                            className="text-xs font-semibold text-tc-red hover:underline"
                          >
                            {item.status === "draft" ||
                            item.status === "changes_requested"
                              ? "Edit"
                              : "View"}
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
              No submissions yet. Create your first bilingual dispatch using the{" "}
              <Link
                href="/reporter/articles/new"
                className="font-semibold text-tc-red hover:underline"
              >
                New Article
              </Link>{" "}
              editor.
            </div>
          )}
        </section>

        {/* Recent Owner Feedback Panel */}
        <section className="rounded-lg border border-tc-border bg-tc-white p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-tc-black">
              Recent Owner Feedback
            </h2>
            <Link
              href="/reporter/notifications"
              className="text-xs font-semibold text-tc-red hover:underline"
            >
              Alerts →
            </Link>
          </div>

          {recentReviews.length > 0 ? (
            <ul className="space-y-3">
              {recentReviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded border border-tc-border bg-tc-surface p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-amber-800">
                      {review.decision.replace("_", " ")}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {formatIstDateTime(review.created_at, "en")}
                    </span>
                  </div>
                  <Link
                    href={`/reporter/articles/${review.article_id}/edit`}
                    className="mt-1 block line-clamp-1 text-xs font-bold text-tc-black hover:text-tc-red"
                  >
                    {review.articleTitle}
                  </Link>
                  <p className="mt-1 text-xs text-tc-ink-muted">
                    {review.comments || "No additional notes provided."}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-tc-ink-muted">
              No editorial review feedback recorded yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
