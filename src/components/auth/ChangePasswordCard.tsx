"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  PASSWORD_RULE_HINT,
  validateNewPassword,
} from "@/lib/auth/password-validation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

interface ChangePasswordCardProps {
  className?: string;
}

export function ChangePasswordCard({ className }: ChangePasswordCardProps) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
      setBanner({ type: "error", text: validationError });
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setBanner({
          type: "error",
          text: error.message || "Unable to update password.",
        });
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setBanner({
        type: "success",
        text: "Password updated successfully. You remain signed in.",
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        text: "Unable to connect to authentication service. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      className={cn(
        "space-y-5 rounded border border-zinc-200 bg-white p-5 sm:p-6",
        className
      )}
    >
      <div className="border-b border-zinc-200 pb-3">
        <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
          Change Password
        </h2>
        <p className="mt-1.5 text-xs text-zinc-600">
          Update your account password anytime without signing out.{" "}
          {PASSWORD_RULE_HINT}
        </p>
      </div>

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded border px-3.5 py-2.5 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="change-new-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              New Password
            </label>
            <input
              id="change-new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>

          <div>
            <label
              htmlFor="change-confirm-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              Confirm New Password
            </label>
            <input
              id="change-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
          >
            {isSubmitting ? "Updating Password..." : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}
