import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";
import { getAdminMediaLibrary } from "@/lib/admin/governance-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireOwner();
  const resolved = await searchParams;
  const search = (resolved.q ?? "").trim();

  const mediaItems = await getAdminMediaLibrary(search || undefined);

  return <MediaLibraryManager mediaItems={mediaItems} initialSearch={search} />;
}
