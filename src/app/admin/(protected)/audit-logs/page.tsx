import { getAdminAuditLogs } from "@/lib/admin/governance-queries";
import { requireOwner } from "@/lib/auth/guards";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

function renderStatusTransition(metadata: Record<string, unknown>) {
  const prev =
    typeof metadata.previous_status === "string"
      ? metadata.previous_status
      : null;
  const next =
    typeof metadata.new_status === "string"
      ? metadata.new_status
      : typeof metadata.status === "string"
        ? metadata.status
        : typeof metadata.decision === "string"
          ? metadata.decision
          : null;

  if (!prev && !next) {
    return <span className="text-xs text-zinc-400">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
      {prev && (
        <span className="rounded border border-zinc-200 bg-[#F4F4F5] px-2 py-0.5 text-zinc-700">
          {prev}
        </span>
      )}
      {prev && next && <span className="text-zinc-400">to</span>}
      {next && (
        <span className="rounded bg-[#C8102E]/10 px-2 py-0.5 text-[#C8102E]">
          {next}
        </span>
      )}
    </div>
  );
}

export default async function AdminAuditLogsPage() {
  await requireOwner();
  const logs = await getAdminAuditLogs(100);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Newsroom Audit Logs
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Chronological, immutable trail of editorial reviews, publishing
            actions, reporter provisioning, and taxonomy updates.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Timestamp (IST)</th>
                  <th className="px-4 py-3">Actor &amp; Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Status Transition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-50">
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-zinc-500">
                      {formatIstDateTime(log.created_at, "en")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#121212]">
                        {log.actorName}
                      </span>
                      <span
                        className={cn(
                          "ml-2 rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                          log.actorRole === "owner"
                            ? "bg-[#C8102E]/10 text-[#C8102E]"
                            : log.actorRole === "reporter"
                              ? "border border-zinc-300 bg-[#F4F4F5] text-[#121212]"
                              : "bg-zinc-200 text-zinc-700"
                        )}
                      >
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#121212]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      <span className="font-semibold">{log.entity_type}</span>
                      {log.entity_id && (
                        <span className="ml-1.5 font-mono text-[11px] text-zinc-400">
                          {log.entity_id.slice(0, 8)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {renderStatusTransition(log.metadata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-zinc-600">
            No audit log entries recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
