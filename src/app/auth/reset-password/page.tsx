"use client";

import type { EmailOtpType } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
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

        // Allow any hash/cookie session to hydrate before checking getUser()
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-tc-surface px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-tc-border bg-tc-white shadow-sm">
        <div className="border-b border-tc-border bg-tc-black px-6 py-5 text-center text-tc-white">
          <Link href="/te" className="inline-block">
            <span className="text-xl font-extrabold tracking-tight">
              <span className="text-tc-red">TELANGANA</span> COVERAGE
            </span>
          </Link>
          <p className="mt-0.5 text-xs text-zinc-300">Set New Password</p>
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-tc-black">Reset Password</h1>

          {sessionState === "loading" && (
            <div className="mt-6 rounded-md border border-tc-border bg-tc-surface px-4 py-6 text-center text-sm text-tc-ink-muted">
              Verifying your password reset session...
            </div>
          )}

          {sessionState === "invalid" && (
            <div className="mt-4 space-y-5">
              <div
                role="alert"
                className="rounded-md border border-tc-red/40 bg-tc-red/10 px-4 py-3 text-sm font-medium text-tc-red"
              >
                This password reset link is invalid or has expired. Please
                request a new reset link from your sign-in portal.
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href="/admin/login"
                  className="rounded-md border border-tc-border bg-tc-white px-4 py-2.5 text-center text-sm font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                >
                  Owner Sign In
                </Link>
                <Link
                  href="/reporter/login"
                  className="rounded-md bg-tc-red px-4 py-2.5 text-center text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
                >
                  Reporter Sign In
                </Link>
              </div>
            </div>
          )}

          {sessionState === "valid" && (
            <>
              <p className="mt-1 text-sm text-tc-ink-muted">
                {PASSWORD_RULE_HINT}
              </p>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 rounded-md border border-tc-red/40 bg-tc-red/10 px-3.5 py-2.5 text-sm font-medium text-tc-red"
                >
                  {errorMessage}
                </div>
              )}

              {successInfo ? (
                <div className="mt-4 space-y-4">
                  <div
                    role="status"
                    className="rounded-md border border-tc-success/40 bg-tc-success/10 px-3.5 py-3 text-sm font-medium text-tc-success"
                  >
                    {successInfo.message}
                  </div>
                  <Link
                    href={successInfo.destination}
                    className="block w-full rounded-md bg-tc-red px-4 py-2.5 text-center text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark"
                  >
                    Continue to Dashboard
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-sm font-semibold text-tc-black"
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
                      className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-sm font-semibold text-tc-black"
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
                      className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-md bg-tc-red px-4 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
                  >
                    {isSubmitting ? "Updating password..." : "Update Password"}
                  </button>
                </form>
              )}
            </>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-tc-border pt-4 text-xs text-zinc-500">
            <Link href="/admin/login" className="hover:text-tc-red">
              ← Owner Sign In
            </Link>
            <Link href="/reporter/login" className="hover:text-tc-red">
              Reporter Sign In →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
