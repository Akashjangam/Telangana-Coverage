import Link from "next/link";
import { getAdminApprovalQueue } from "@/lib/admin/queries";
import { requireOwner } from "@/lib/auth/guards";
import { getEditorialPriorityMeta } from "@/lib/editorial/priority";
import { STATUS_BADGE_STYLES } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function AdminApprovalsPage() {
  await requireOwner();
  const queue = await getAdminApprovalQueue();

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Editorial Approval Queue
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Review reporter submissions awaiting approval or revision
            verification. Approving never auto-publishes—stories must be
            explicitly published from Review or News Management.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {queue.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Story Headline</th>
                  <th className="px-4 py-3">Languages</th>
                  <th className="px-4 py-3">District / Category</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {queue.map((item) => {
                  const badge = STATUS_BADGE_STYLES[item.status];
                  const priorityMeta = getEditorialPriorityMeta(
                    item.suggestedPriority
                  );
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#121212]">
                          {item.titleEn || item.titleTe || item.slug}
                        </p>
                        {item.titleTe && item.titleEn && (
                          <p className="mt-0.5 text-xs text-zinc-600" lang="te">
                            {item.titleTe}
                          </p>
                        )}
                        {item.suggestedPriority !== "standard" && (
                          <span
                            className={cn(
                              "mt-1.5 inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                              priorityMeta.badgeClassName
                            )}
                          >
                            Suggested: {priorityMeta.shortLabel}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 text-[11px] font-bold">
                          <span
                            className={cn(
                              "rounded px-2 py-0.5",
                              item.teComplete
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            )}
                          >
                            TE {item.teComplete ? "✓" : "!"}
                          </span>
                          <span
                            className={cn(
                              "rounded px-2 py-0.5",
                              item.enComplete
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            )}
                          >
                            EN {item.enComplete ? "✓" : "!"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        <span className="font-semibold text-[#121212]">
                          {item.categoryName}
                        </span>
                        <span className="block text-zinc-500">
                          {item.districtName ?? "Statewide"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-zinc-600">
                        {item.reporterName}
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
                        {item.submittedAt
                          ? formatIstDateTime(item.submittedAt, "en")
                          : formatIstDateTime(item.updatedAt, "en")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/approvals/${item.id}`}
                          className="inline-flex rounded bg-[#C8102E] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#9E0B22]"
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
          <div className="p-8 text-center text-sm text-zinc-600">
            All submitted articles have been reviewed. No pending stories right
            now.
          </div>
        )}
      </div>
    </div>
  );
}
