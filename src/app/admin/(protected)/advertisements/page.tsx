import { AdvertisementsManager } from "@/components/admin/AdvertisementsManager";
import { getAdminAdvertisements } from "@/lib/admin/media-ads-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminAdvertisementsPage() {
  await requireOwner();
  const ads = await getAdminAdvertisements();

  return <AdvertisementsManager ads={ads} />;
}
