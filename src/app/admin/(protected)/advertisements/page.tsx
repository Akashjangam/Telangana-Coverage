import { AdvertisementsManager } from "@/components/admin/AdvertisementsManager";
import { getAdminAdvertisements } from "@/lib/admin/media-ads-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminAdvertisementsPage() {
  await requireOwner();
  const { ads, errorMessage } = await getAdminAdvertisements();

  return <AdvertisementsManager initialAds={ads} initialError={errorMessage} />;
}
