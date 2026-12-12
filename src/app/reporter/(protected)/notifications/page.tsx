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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#121212] sm:text-2xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Editorial review updates, revision requests, and publication alerts (
            <span className="font-bold tabular-nums text-[#121212]">
              {unreadCount}
            </span>{" "}
            unread).
          </p>
        </div>

        {unreadCount > 0 && (
          <form action={markAllNotificationsReadAction}>
            <button
              type="submit"
              className="rounded border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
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
                  "rounded border p-4 transition-colors",
                  item.is_read
                    ? "border-zinc-200 bg-white"
                    : "border-[#C8102E]/40 border-l-4 border-l-[#C8102E] bg-[#C8102E]/5"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {!item.is_read && (
                        <span className="h-2 w-2 rounded-full bg-[#C8102E]" />
                      )}
                      <h2 className="text-sm font-bold text-[#121212]">
                        {item.title}
                      </h2>
                    </div>
                    <p className="mt-1 text-sm text-zinc-600">{item.message}</p>
                    <p className="mt-2 text-xs tabular-nums text-zinc-500">
                      {formatIstDateTime(item.created_at, "en")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.article_id && (
                      <Link
                        href={`/reporter/articles/${item.article_id}/edit`}
                        className="rounded bg-[#C8102E] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#9E0B22]"
                      >
                        Open Article
                      </Link>
                    )}
                    {!item.is_read && (
                      <form action={markOne}>
                        <button
                          type="submit"
                          className="rounded border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-[#121212] hover:border-[#121212]"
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
        <div className="rounded border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
          You have no notifications right now.
        </div>
      )}
    </div>
  );
}
