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
        "space-y-4 rounded-lg border border-tc-border bg-tc-white p-5 sm:p-6",
        className
      )}
    >
      <div className="border-b border-tc-border pb-3">
        <h2 className="text-base font-bold text-tc-black">Change Password</h2>
        <p className="mt-1 text-xs text-tc-ink-muted">
          Update your account password anytime without signing out.{" "}
          {PASSWORD_RULE_HINT}
        </p>
      </div>

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded-md border px-3.5 py-2.5 text-sm font-medium",
            banner.type === "success"
              ? "border-tc-success/40 bg-tc-success/10 text-tc-success"
              : "border-tc-red/40 bg-tc-red/10 text-tc-red"
          )}
        >
          {banner.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="change-new-password"
              className="block text-xs font-semibold text-tc-black"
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
              className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="change-confirm-password"
              className="block text-xs font-semibold text-tc-black"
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
              className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
          >
            {isSubmitting ? "Updating Password..." : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}
