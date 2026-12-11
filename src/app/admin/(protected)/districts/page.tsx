import { DistrictsManager } from "@/components/admin/DistrictsManager";
import { getAdminDistrictsData } from "@/lib/admin/governance-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminDistrictsPage() {
  await requireOwner();
  const districts = await getAdminDistrictsData();

  return <DistrictsManager districts={districts} />;
}
