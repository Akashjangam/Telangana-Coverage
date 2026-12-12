import {
  NewsroomShell,
  type NewsroomNavItem,
} from "@/components/newsroom/NewsroomShell";
import { getPublicSiteSettings } from "@/data/site-settings";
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
  const [{ profile }, siteSettings] = await Promise.all([
    requireActiveReporter(),
    getPublicSiteSettings(),
  ]);

  async function handleReporterSignOut() {
    "use server";
    await logoutAction("/reporter/login");
  }

  return (
    <NewsroomShell
      portalTitle="Reporter Dispatch Desk"
      roleLabel="REPORTER DESK"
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
