import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { getAdminCategoriesData } from "@/lib/admin/governance-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminCategoriesPage() {
  await requireOwner();
  const categories = await getAdminCategoriesData();

  return <CategoriesManager categories={categories} />;
}
