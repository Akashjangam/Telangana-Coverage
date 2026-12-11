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
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
      {prev && (
        <span className="rounded bg-zinc-200 px-2 py-0.5 text-zinc-800">
          {prev}
        </span>
      )}
      {prev && next && <span className="text-zinc-400">→</span>}
      {next && (
        <span className="rounded bg-tc-red/10 px-2 py-0.5 text-tc-red">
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
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Newsroom Audit Logs
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Chronological, immutable trail of editorial reviews, publishing
          actions, reporter provisioning, and taxonomy updates.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Timestamp (IST)</th>
                  <th className="px-4 py-3">Actor & Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Status Transition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-500">
                      {formatIstDateTime(log.created_at, "en")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-tc-black">
                        {log.actorName}
                      </span>
                      <span
                        className={cn(
                          "ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          log.actorRole === "owner"
                            ? "bg-tc-red/10 text-tc-red"
                            : log.actorRole === "reporter"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-zinc-200 text-zinc-700"
                        )}
                      >
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-tc-black">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-tc-ink-muted">
                      <span className="font-medium">{log.entity_type}</span>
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
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            No audit log entries recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
