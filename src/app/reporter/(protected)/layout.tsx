import {
  NewsroomShell,
  type NewsroomNavItem,
} from "@/components/newsroom/NewsroomShell";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveDistricts } from "@/data/taxonomy";
import { logoutAction } from "@/lib/auth/actions";
import { requireActiveReporter } from "@/lib/auth/guards";

const REPORTER_NAV_ITEMS: NewsroomNavItem[] = [
  { label: "Dashboard", href: "/reporter/dashboard" },
  { label: "My Articles", href: "/reporter/articles" },
  { label: "New Article", href: "/reporter/articles/new" },
  { label: "Notifications", href: "/reporter/notifications" },
  { label: "Profile", href: "/reporter/profile" },
];

export default async function ReporterProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ profile }, siteSettings, districts] = await Promise.all([
    requireActiveReporter(),
    getPublicSiteSettings(),
    getActiveDistricts(),
  ]);

  const assignedDistrict = profile.assigned_district_id
    ? districts.find((d) => d.id === profile.assigned_district_id)
    : null;
  const roleBadge = assignedDistrict
    ? `REPORTER • ${assignedDistrict.name_en.toUpperCase()}`
    : "REPORTER DESK";

  async function handleReporterSignOut() {
    "use server";
    await logoutAction("/reporter/login");
  }

  return (
    <NewsroomShell
      portalTitle="Reporter Dispatch Portal"
      roleLabel={roleBadge}
      sidebarLabel="REPORTER DESK"
      brandNameEn={siteSettings.brandNameEn}
      brandNameTe={siteSettings.brandNameTe}
      dashboardHref="/reporter/dashboard"
      profile={profile}
      navItems={REPORTER_NAV_ITEMS}
      signOutAction={handleReporterSignOut}
    >
      {children}
    </NewsroomShell>
  );
}
