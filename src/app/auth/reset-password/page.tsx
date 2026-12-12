"use client";

import type { EmailOtpType } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MastheadLogo } from "@/components/layout/MastheadLogo";
import {
  PASSWORD_RULE_HINT,
  validateNewPassword,
} from "@/lib/auth/password-validation";
import { createClient } from "@/lib/supabase/client";

type SessionVerificationState = "loading" | "valid" | "invalid";

export default function ResetPasswordPage() {
  const router = useRouter();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sessionState, setSessionState] =
    useState<SessionVerificationState>("loading");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successInfo, setSuccessInfo] = useState<{
    message: string;
    destination: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (
        (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") &&
        session?.user
      ) {
        setSessionState("valid");
      }
    });

    async function verifyRecoverySession() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const type = params.get("type") as EmailOtpType | null;
        const callbackError = params.get("error");

        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
          window.history.replaceState({}, "", "/auth/reset-password");
        } else if (tokenHash && type) {
          await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          window.history.replaceState({}, "", "/auth/reset-password");
        }

        await supabase.auth.getSession();
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!error && user) {
          setSessionState("valid");
        } else if (callbackError || error || !user) {
          setSessionState("invalid");
        }
      } catch {
        if (active) {
          setSessionState("invalid");
        }
      }
    }

    void verifyRecoverySession();

    return () => {
      active = false;
      subscription.unsubscribe();
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage("");

    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { data: updated, error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        setErrorMessage(
          updateError.message || "Unable to update your password."
        );
        return;
      }

      const userId =
        updated.user?.id ?? (await supabase.auth.getUser()).data.user?.id;

      let destination = "/reporter/dashboard";
      let roleLabel = "Reporter";

      if (userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();

        if (profile?.role === "owner") {
          destination = "/admin/dashboard";
          roleLabel = "Owner";
        } else if (profile?.role === "reporter") {
          destination = "/reporter/dashboard";
          roleLabel = "Reporter";
        }
      }

      setSuccessInfo({
        message: `Password updated successfully. Redirecting to your ${roleLabel} Dashboard...`,
        destination,
      });

      redirectTimerRef.current = setTimeout(() => {
        router.replace(destination);
        router.refresh();
      }, 900);
    } catch {
      setErrorMessage(
        "Unable to connect to authentication service. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F4F5] px-4 py-10 sm:px-6">
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="h-1.5 w-full bg-[#C8102E]" />

        <div className="border-b border-zinc-200 bg-white px-6 py-5 text-center">
          <Link href="/te" className="inline-flex justify-center">
            <MastheadLogo
              logoUrl={null}
              brandNameEn="TELANGANA COVERAGE"
              brandNameTe="తెలంగాణ కవరేజ్"
              locale="en"
              align="center"
              theme="light"
            />
          </Link>
          <div className="mt-3">
            <span className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#121212]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
              SET NEW PASSWORD
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="border-l-4 border-[#C8102E] pl-3">
            <h1 className="text-lg font-extrabold uppercase tracking-wide text-[#121212]">
              Reset Password
            </h1>
          </div>

          {sessionState === "loading" && (
            <div className="mt-6 rounded border border-zinc-200 bg-[#F4F4F5] px-4 py-6 text-center text-sm text-zinc-600">
              Verifying your password reset session...
            </div>
          )}

          {sessionState === "invalid" && (
            <div className="mt-4 space-y-5">
              <div
                role="alert"
                className="rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-4 py-3 text-sm font-medium text-[#C8102E]"
              >
                This password reset link is invalid or has expired. Please
                request a new reset link from your sign-in portal.
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href="/admin/login"
                  className="rounded border border-zinc-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
                >
                  Owner Sign In
                </Link>
                <Link
                  href="/reporter/login"
                  className="rounded bg-[#C8102E] px-4 py-2.5 text-center text-sm font-bold text-white transition-colors hover:bg-[#9E0B22]"
                >
                  Reporter Sign In
                </Link>
              </div>
            </div>
          )}

          {sessionState === "valid" && (
            <>
              <p className="mt-2 text-sm text-zinc-600">{PASSWORD_RULE_HINT}</p>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-medium text-[#C8102E]"
                >
                  {errorMessage}
                </div>
              )}

              {successInfo ? (
                <div className="mt-4 space-y-4">
                  <div
                    role="status"
                    className="rounded border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-sm font-medium text-emerald-800"
                  >
                    {successInfo.message}
                  </div>
                  <Link
                    href={successInfo.destination}
                    className="block w-full rounded bg-[#C8102E] px-4 py-2.5 text-center text-sm font-bold text-white transition-colors hover:bg-[#9E0B22]"
                  >
                    Continue to Dashboard
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                    >
                      New Password
                    </label>
                    <input
                      id="new-password"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-password"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded bg-[#C8102E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
                  >
                    {isSubmitting ? "Updating password..." : "Update Password"}
                  </button>
                </form>
              )}
            </>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4 text-xs text-zinc-600">
            <Link href="/admin/login" className="font-medium hover:text-[#C8102E]">
              ← Owner Sign In
            </Link>
            <Link href="/reporter/login" className="font-medium hover:text-[#C8102E]">
              Reporter Sign In →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
