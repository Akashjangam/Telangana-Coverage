import { LiveStreamManager } from "@/components/admin/LiveStreamManager";
import { getAdminLiveStream } from "@/lib/admin/media-ads-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminLiveStreamPage() {
  await requireOwner();
  const initialStream = await getAdminLiveStream();

  return <LiveStreamManager initialStream={initialStream} />;
}
