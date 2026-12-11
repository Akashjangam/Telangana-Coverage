import { FeedbackInboxManager } from "@/components/admin/FeedbackInboxManager";
import { getAdminFeedbackList } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireOwner();
  const resolved = await searchParams;
  const activeFilter = resolved.status || "all";

  const items = await getAdminFeedbackList(activeFilter);

  return <FeedbackInboxManager items={items} activeFilter={activeFilter} />;
}
