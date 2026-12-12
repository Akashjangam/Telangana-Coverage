import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getCurrentProfile } from "@/lib/auth/guards";

export default async function AdminLoginPage() {
  const [session, siteSettings] = await Promise.all([
    getCurrentProfile(),
    getPublicSiteSettings(),
  ]);

  if (session && session.profile.is_active && session.profile.role === "owner") {
    redirect("/admin/dashboard");
  }

  return (
    <LoginForm
      portalRole="owner"
      title="Editorial Owner Sign In"
      subtitle="Restricted access for Telangana Coverage managing editors and administrators."
      logoUrl={siteSettings.logoUrl}
      brandNameEn={siteSettings.brandNameEn}
      brandNameTe={siteSettings.brandNameTe}
    />
  );
}
