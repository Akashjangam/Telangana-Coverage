import Link from "next/link";
import { getAdminApprovalQueue } from "@/lib/admin/queries";
import { requireOwner } from "@/lib/auth/guards";
import { STATUS_BADGE_STYLES } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function AdminApprovalsPage() {
  await requireOwner();
  const queue = await getAdminApprovalQueue();

  return (
    <div className="space-y-6">
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Editorial Approval Queue
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Review reporter submissions awaiting approval or revision
          verification. Approving never auto-publishes—stories must be explicitly
          published from Review or News Management.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {queue.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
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
              <tbody className="divide-y divide-tc-border">
                {queue.map((item) => {
                  const badge = STATUS_BADGE_STYLES[item.status];
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-tc-black">
                          {item.titleEn || item.titleTe || item.slug}
                        </p>
                        {item.titleTe && item.titleEn && (
                          <p className="mt-0.5 text-xs text-tc-ink-muted">
                            {item.titleTe}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
                          <span
                            className={cn(
                              "rounded px-2 py-0.5",
                              item.teComplete
                                ? "bg-tc-success/15 text-tc-success"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            TE {item.teComplete ? "✓" : "!"}
                          </span>
                          <span
                            className={cn(
                              "rounded px-2 py-0.5",
                              item.enComplete
                                ? "bg-tc-success/15 text-tc-success"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            EN {item.enComplete ? "✓" : "!"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-tc-ink-muted">
                        <span className="font-medium text-tc-black">
                          {item.categoryName}
                        </span>
                        <span className="block text-zinc-500">
                          {item.districtName ?? "Statewide"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-tc-ink-muted">
                        {item.reporterName}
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
                        {item.submittedAt
                          ? formatIstDateTime(item.submittedAt, "en")
                          : formatIstDateTime(item.updatedAt, "en")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/approvals/${item.id}`}
                          className="rounded bg-tc-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-tc-red-dark"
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
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            All submitted articles have been reviewed. No pending stories right
            now.
          </div>
        )}
      </div>
    </div>
  );
}
