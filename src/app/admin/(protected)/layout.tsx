import {
  NewsroomShell,
  type NewsroomNavItem,
} from "@/components/newsroom/NewsroomShell";
import { getPublicSiteSettings } from "@/data/site-settings";
import { logoutAction } from "@/lib/auth/actions";
import { requireOwner } from "@/lib/auth/guards";

const ADMIN_NAV_ITEMS: NewsroomNavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "News", href: "/admin/news" },
  { label: "Approvals", href: "/admin/approvals" },
  { label: "Reporters", href: "/admin/reporters" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Districts", href: "/admin/districts" },
  { label: "Media", href: "/admin/media" },
  { label: "Videos", href: "/admin/videos" },
  { label: "Live Stream", href: "/admin/live" },
  { label: "Breaking News", href: "/admin/breaking-news" },
  { label: "Advertisements", href: "/admin/advertisements" },
  { label: "Feedback", href: "/admin/feedback" },
  { label: "Analytics", href: "/admin/analytics" },
  { label: "Settings", href: "/admin/settings" },
  { label: "Audit Logs", href: "/admin/audit-logs" },
];

export default async function AdminProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ profile }, siteSettings] = await Promise.all([
    requireOwner(),
    getPublicSiteSettings(),
  ]);

  async function handleAdminSignOut() {
    "use server";
    await logoutAction("/admin/login");
  }

  return (
    <NewsroomShell
      portalTitle="Editorial Owner Console"
      roleLabel="OWNER / EDITOR-IN-CHIEF"
      brandNameEn={siteSettings.brandNameEn}
      brandNameTe={siteSettings.brandNameTe}
      dashboardHref="/admin/dashboard"
      profile={profile}
      navItems={ADMIN_NAV_ITEMS}
      signOutAction={handleAdminSignOut}
    >
      {children}
    </NewsroomShell>
  );
}
