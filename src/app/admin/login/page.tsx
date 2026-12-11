import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentProfile } from "@/lib/auth/guards";

export default async function AdminLoginPage() {
  const session = await getCurrentProfile();
  if (session && session.profile.is_active && session.profile.role === "owner") {
    redirect("/admin/dashboard");
  }

  return (
    <LoginForm
      portalRole="owner"
      title="Editorial Owner Sign In"
      subtitle="Restricted access for Telangana Coverage managing editors and administrators."
    />
  );
}
