import { OwnerProfileForm } from "@/components/admin/OwnerProfileForm";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";
import { getAdminSiteSettings } from "@/lib/admin/settings-analytics-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminSettingsPage() {
  const [{ profile }, settings] = await Promise.all([
    requireOwner(),
    getAdminSiteSettings(),
  ]);

  return (
    <div className="space-y-8">
      <OwnerProfileForm
        initialProfile={{
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name,
          fullNameTe: profile.full_name_te ?? "",
          designation: profile.designation ?? "",
          avatarUrl: profile.avatar_url ?? "",
        }}
      />
      <SiteSettingsForm initialSettings={settings} />
      <ChangePasswordCard />
    </div>
  );
}
