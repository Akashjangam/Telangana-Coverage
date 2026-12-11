import { VideosManager } from "@/components/admin/VideosManager";
import { getAdminVideosData } from "@/lib/admin/media-ads-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminVideosPage() {
  await requireOwner();
  const { videos, categories } = await getAdminVideosData();

  return <VideosManager videos={videos} categories={categories} />;
}
