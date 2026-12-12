import Link from "next/link";
import { getAdminAnalyticsData } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function AdminAnalyticsPage() {
  await requireOwner();
  const data = await getAdminAnalyticsData();

  return (
    <div className="space-y-6">
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Newsroom &amp; Readership Analytics
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Live editorial performance across published stories, districts,
          categories, and reporter output.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-tc-border bg-tc-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Total Article Views
          </p>
          <p className="mt-2 text-3xl font-extrabold text-tc-black">
            {data.totalViews.toLocaleString()}
          </p>
        </div>

        <div className="rounded-lg border border-tc-border bg-tc-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Published Stories
          </p>
          <p className="mt-2 text-3xl font-extrabold text-tc-success">
            {data.publishedArticles.toLocaleString()}
          </p>
        </div>

        <div className="rounded-lg border border-tc-border bg-tc-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Total Stories in Newsroom
          </p>
          <p className="mt-2 text-3xl font-extrabold text-tc-black">
            {data.totalArticles.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Top 10 Most-Viewed Articles */}
      <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5">
        <h2 className="border-b border-tc-border pb-3 text-base font-bold text-tc-black">
          Top 10 Most-Viewed Articles
        </h2>
        {data.topArticles.length > 0 ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                <tr>
                  <th className="pb-2 pr-3">#</th>
                  <th className="pb-2 pr-3">Headline</th>
                  <th className="pb-2 pr-3">Category / District</th>
                  <th className="pb-2 pr-3">Published</th>
                  <th className="pb-2 text-right">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {data.topArticles.map((art, index) => (
                  <tr key={art.id}>
                    <td className="py-2.5 pr-3 text-xs font-bold text-zinc-400">
                      {index + 1}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-tc-black">
                      <Link
                        href={`/te/news/${art.slug}`}
                        target="_blank"
                        className="hover:text-tc-red"
                      >
                        {art.title}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-tc-ink-muted">
                      {art.categoryName}
                      {art.districtName ? ` • ${art.districtName}` : ""}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-zinc-500">
                      {art.publishedAt
                        ? formatIstDateTime(art.publishedAt, "en")
                        : "—"}
                    </td>
                    <td className="py-2.5 text-right text-sm font-extrabold text-tc-red">
                      {art.viewCount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-tc-ink-muted">
            No published article view data yet.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Districts by Article Volume & Views */}
        <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5">
          <h2 className="border-b border-tc-border pb-3 text-base font-bold text-tc-black">
            Top Districts by Volume &amp; Views
          </h2>
          {data.topDistricts.length > 0 ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="pb-2 pr-3">District</th>
                    <th className="pb-2 pr-3 text-right">Articles</th>
                    <th className="pb-2 text-right">Total Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tc-border">
                  {data.topDistricts.map((dist) => (
                    <tr key={dist.id}>
                      <td className="py-2 pr-3 font-medium text-tc-black">
                        {dist.nameEn}{" "}
                        <span className="text-xs text-zinc-500" lang="te">
                          ({dist.nameTe})
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right text-xs font-semibold">
                        {dist.articleCount}
                      </td>
                      <td className="py-2 text-right text-xs font-bold text-tc-black">
                        {dist.totalViews.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-tc-ink-muted">
              No district data available yet.
            </p>
          )}
        </section>

        {/* Category Performance Breakdown */}
        <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5">
          <h2 className="border-b border-tc-border pb-3 text-base font-bold text-tc-black">
            Category Performance Breakdown
          </h2>
          {data.categoryBreakdown.length > 0 ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="pb-2 pr-3">Category</th>
                    <th className="pb-2 pr-3 text-right">Articles</th>
                    <th className="pb-2 text-right">Total Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tc-border">
                  {data.categoryBreakdown.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-2 pr-3 font-medium text-tc-black">
                        {cat.nameEn}{" "}
                        <span className="text-xs text-zinc-500" lang="te">
                          ({cat.nameTe})
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right text-xs font-semibold">
                        {cat.articleCount}
                      </td>
                      <td className="py-2 text-right text-xs font-bold text-tc-black">
                        {cat.totalViews.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-tc-ink-muted">
              No category data available yet.
            </p>
          )}
        </section>
      </div>

      {/* Reporter Productivity Table */}
      <section className="min-w-0 rounded-lg border border-tc-border bg-tc-white p-4 sm:p-5">
        <h2 className="border-b border-tc-border pb-3 text-base font-bold text-tc-black">
          Reporter Productivity Table
        </h2>
        {data.reporterProductivity.length > 0 ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border text-xs uppercase text-zinc-500">
                <tr>
                  <th className="pb-2 pr-3">Reporter</th>
                  <th className="pb-2 pr-3">District</th>
                  <th className="pb-2 pr-3 text-right">Submitted</th>
                  <th className="pb-2 pr-3 text-right">Published</th>
                  <th className="pb-2 text-right">Total Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {data.reporterProductivity.map((rep) => (
                  <tr key={rep.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-tc-black">
                        {rep.fullName}
                      </p>
                      <p className="text-xs text-zinc-500">{rep.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-tc-ink-muted">
                      {rep.districtName ?? "Statewide"}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-xs font-semibold">
                      {rep.submittedCount}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-xs font-bold text-tc-success">
                      {rep.publishedCount}
                    </td>
                    <td className="py-2.5 text-right text-xs font-bold text-tc-black">
                      {rep.totalViews.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-tc-ink-muted">
            No active reporters provisioned yet.
          </p>
        )}
      </section>
    </div>
  );
}
