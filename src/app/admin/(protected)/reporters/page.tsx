import { ReportersManager } from "@/components/admin/ReportersManager";
import { getAdminReportersData } from "@/lib/admin/governance-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminReportersPage() {
  await requireOwner();
  const { reporters, districts } = await getAdminReportersData();

  return <ReportersManager reporters={reporters} districts={districts} />;
}
