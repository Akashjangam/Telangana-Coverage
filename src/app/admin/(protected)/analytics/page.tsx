import Link from "next/link";
import { getAdminAnalyticsData } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function AdminAnalyticsPage() {
  await requireOwner();
  const data = await getAdminAnalyticsData();
  const maxDailyViews = Math.max(
    1,
    ...data.dailyReaderTrend.map((point) => point.uniqueViews)
  );
  const totalLocationViews = Math.max(
    1,
    data.uniqueViews30d ||
      data.topReaderLocations.reduce((sum, item) => sum + item.uniqueViews, 0)
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Newsroom &amp; Readership Analytics
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            IP-verified unique readership (IST), regional reach, and editorial
            performance across published stories, districts, and reporters.
          </p>
        </div>
      </div>

      {!data.ipAnalyticsAvailable && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          IP-deduplicated analytics table (<code>article_view_events</code>) is
          not active in Supabase yet. Apply migration{" "}
          <code>20261215000001_article_ip_view_analytics.sql</code> to populate
          unique-IP metrics.
        </div>
      )}

      {/* IP-Verified Unique Readership KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Unique IP Views Today (IST)
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#C8102E]">
            {data.uniqueViewsToday.toLocaleString()}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Last 7 Days (Unique IPs)
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#121212]">
            {data.uniqueViews7d.toLocaleString()}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Last 30 Days (Unique IPs)
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#121212]">
            {data.uniqueViews30d.toLocaleString()}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Total Verified Views
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-600">
            {data.totalVerifiedViews.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Editorial Output Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Total Article Views (Cumulative)
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#121212]">
            {data.totalViews.toLocaleString()}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Published Stories
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-600">
            {data.publishedArticles.toLocaleString()}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            Total Stories in Newsroom
          </p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#121212]">
            {data.totalArticles.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Daily Unique Readers Trend & Top Reader Cities / Regions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Daily Unique Readers Trend (Last 14 Days — IST)
            </h2>
          </div>
          {data.dailyReaderTrend.length > 0 ? (
            <div className="space-y-2.5">
              {data.dailyReaderTrend.map((point) => {
                const widthPercent =
                  point.uniqueViews > 0
                    ? Math.max(4, Math.round((point.uniqueViews / maxDailyViews) * 100))
                    : 0;
                return (
                  <div
                    key={point.date}
                    className="grid grid-cols-[64px_1fr_56px] items-center gap-3 text-xs"
                  >
                    <span className="font-semibold tabular-nums text-zinc-600">
                      {point.label}
                    </span>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                      <div
                        className="h-full rounded-full bg-[#C8102E] transition-all"
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                    <span className="text-right font-bold tabular-nums text-[#121212]">
                      {point.uniqueViews.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-600">
              No daily IP-verified reader events recorded yet.
            </p>
          )}
        </section>

        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="mb-3 border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Top Reader Cities / Regions (Last 30 Days)
            </h2>
          </div>
          {data.topReaderLocations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-3 py-2.5">City / Region</th>
                    <th className="px-3 py-2.5 text-right">Unique Views</th>
                    <th className="px-3 py-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {data.topReaderLocations.map((loc) => {
                    const sharePercent = Math.round(
                      (loc.uniqueViews / totalLocationViews) * 100
                    );
                    return (
                      <tr key={loc.location} className="hover:bg-zinc-50">
                        <td className="px-3 py-2 font-medium text-[#121212]">
                          {loc.location}
                        </td>
                        <td className="px-3 py-2 text-right text-xs font-bold tabular-nums text-[#121212]">
                          {loc.uniqueViews.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums text-zinc-500">
                          {sharePercent}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-600">
              No reader city or region telemetry recorded yet.
            </p>
          )}
        </section>
      </div>

      {/* Top 10 Most-Viewed Articles */}
      <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
        <div className="mb-3 border-b border-zinc-200 pb-3">
          <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Top 10 Most-Viewed Articles
          </h2>
        </div>
        {data.topArticles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Headline</th>
                  <th className="px-3 py-2.5">Category / District</th>
                  <th className="px-3 py-2.5">Published</th>
                  <th className="px-3 py-2.5 text-right">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {data.topArticles.map((art, index) => (
                  <tr key={art.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-zinc-400">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#121212]">
                      <Link
                        href={`/te/news/${art.slug}`}
                        target="_blank"
                        className="hover:text-[#C8102E]"
                      >
                        {art.title}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-600">
                      {art.categoryName}
                      {art.districtName ? ` • ${art.districtName}` : ""}
                    </td>
                    <td className="px-3 py-2.5 text-xs tabular-nums text-zinc-500">
                      {art.publishedAt
                        ? formatIstDateTime(art.publishedAt, "en")
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-sm font-extrabold tabular-nums text-[#C8102E]">
                      {art.viewCount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            No published article view data yet.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Districts by Article Volume & Views */}
        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="mb-3 border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Top Districts by Volume &amp; Views
            </h2>
          </div>
          {data.topDistricts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-3 py-2.5">District</th>
                    <th className="px-3 py-2.5 text-right">Articles</th>
                    <th className="px-3 py-2.5 text-right">Total Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {data.topDistricts.map((dist) => (
                    <tr key={dist.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-2 font-medium text-[#121212]">
                        {dist.nameEn}{" "}
                        <span className="text-xs text-zinc-500" lang="te">
                          ({dist.nameTe})
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums">
                        {dist.articleCount}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold tabular-nums text-[#121212]">
                        {dist.totalViews.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-600">
              No district data available yet.
            </p>
          )}
        </section>

        {/* Category Performance Breakdown */}
        <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="mb-3 border-b border-zinc-200 pb-3">
            <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
              Category Performance Breakdown
            </h2>
          </div>
          {data.categoryBreakdown.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5 text-right">Articles</th>
                    <th className="px-3 py-2.5 text-right">Total Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {data.categoryBreakdown.map((cat) => (
                    <tr key={cat.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-2 font-medium text-[#121212]">
                        {cat.nameEn}{" "}
                        <span className="text-xs text-zinc-500" lang="te">
                          ({cat.nameTe})
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums">
                        {cat.articleCount}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold tabular-nums text-[#121212]">
                        {cat.totalViews.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-600">
              No category data available yet.
            </p>
          )}
        </section>
      </div>

      {/* Reporter Productivity Table */}
      <section className="min-w-0 rounded border border-zinc-200 bg-white p-4 sm:p-5">
        <div className="mb-3 border-b border-zinc-200 pb-3">
          <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Reporter Productivity Table
          </h2>
        </div>
        {data.reporterProductivity.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-3 py-2.5">Reporter</th>
                  <th className="px-3 py-2.5">District</th>
                  <th className="px-3 py-2.5 text-right">Submitted</th>
                  <th className="px-3 py-2.5 text-right">Published</th>
                  <th className="px-3 py-2.5 text-right">Total Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {data.reporterProductivity.map((rep) => (
                  <tr key={rep.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#121212]">
                        {rep.fullName}
                      </p>
                      <p className="text-xs text-zinc-500">{rep.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-600">
                      {rep.districtName ?? "Statewide"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums">
                      {rep.submittedCount}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-emerald-600">
                      {rep.publishedCount}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-[#121212]">
                      {rep.totalViews.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            No active reporters provisioned yet.
          </p>
        )}
      </section>
    </div>
  );
}
