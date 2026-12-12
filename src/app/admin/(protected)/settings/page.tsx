import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";
import { getAdminSiteSettings } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminSettingsPage() {
  await requireOwner();
  const settings = await getAdminSiteSettings();

  return (
    <div className="space-y-8">
      <SiteSettingsForm initialSettings={settings} />
      <ChangePasswordCard />
    </div>
  );
}
