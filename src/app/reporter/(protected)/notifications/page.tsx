import Link from "next/link";
import { requireActiveReporter } from "@/lib/auth/guards";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/reporter/actions";
import { getReporterNotifications } from "@/lib/reporter/queries";
import { cn } from "@/lib/utils/cn";
import { formatIstDateTime } from "@/lib/utils/date";

export default async function ReporterNotificationsPage() {
  const { profile } = await requireActiveReporter();
  const notifications = await getReporterNotifications(profile.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Editorial review updates, revision requests, and publication alerts (
            {unreadCount} unread).
          </p>
        </div>

        {unreadCount > 0 && (
          <form action={markAllNotificationsReadAction}>
            <button
              type="submit"
              className="rounded-md border border-tc-border bg-tc-white px-4 py-2 text-xs font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
            >
              Mark All as Read
            </button>
          </form>
        )}
      </div>

      {notifications.length > 0 ? (
        <ul className="space-y-3">
          {notifications.map((item) => {
            const markOne = markNotificationReadAction.bind(null, item.id);
            return (
              <li
                key={item.id}
                className={cn(
                  "rounded-lg border p-4 transition-colors",
                  item.is_read
                    ? "border-tc-border bg-tc-white"
                    : "border-tc-red/40 bg-tc-red/5"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {!item.is_read && (
                        <span className="h-2 w-2 rounded-full bg-tc-red" />
                      )}
                      <h2 className="text-sm font-bold text-tc-black">
                        {item.title}
                      </h2>
                    </div>
                    <p className="mt-1 text-sm text-tc-ink-muted">
                      {item.message}
                    </p>
                    <p className="mt-2 text-xs text-zinc-500">
                      {formatIstDateTime(item.created_at, "en")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.article_id && (
                      <Link
                        href={`/reporter/articles/${item.article_id}/edit`}
                        className="rounded bg-tc-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-tc-red-dark"
                      >
                        Open Article
                      </Link>
                    )}
                    {!item.is_read && (
                      <form action={markOne}>
                        <button
                          type="submit"
                          className="rounded border border-tc-border bg-white px-3 py-1.5 text-xs font-semibold text-tc-black hover:border-tc-black"
                        >
                          Mark as Read
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-white p-8 text-center text-sm text-tc-ink-muted">
          You have no notifications right now.
        </div>
      )}
    </div>
  );
}
