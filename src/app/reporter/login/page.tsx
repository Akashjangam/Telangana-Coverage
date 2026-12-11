import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentProfile } from "@/lib/auth/guards";

export default async function ReporterLoginPage() {
  const session = await getCurrentProfile();
  if (
    session &&
    session.profile.is_active &&
    session.profile.role === "reporter"
  ) {
    redirect("/reporter/dashboard");
  }

  return (
    <LoginForm
      portalRole="reporter"
      title="Reporter Portal Sign In"
      subtitle="File district dispatches, upload media, and track editorial review status."
      notice="Invite-only portal: Reporter accounts are provisioned and activated exclusively by the Telangana Coverage editorial desk."
    />
  );
}
