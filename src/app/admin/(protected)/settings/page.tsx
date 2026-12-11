import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { getAdminSiteSettings } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminSettingsPage() {
  await requireOwner();
  const settings = await getAdminSiteSettings();

  return <SiteSettingsForm initialSettings={settings} />;
}
