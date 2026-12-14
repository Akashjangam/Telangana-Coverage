"use client";

import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import {
  ownerLoginFormAction,
  reporterLoginFormAction,
  type AuthActionState,
} from "@/lib/auth/actions";
import { NEUTRAL_RESET_CONFIRMATION } from "@/lib/auth/password-validation";
import { createClient } from "@/lib/supabase/client";

interface LoginFormProps {
  portalRole: "owner" | "reporter";
  title: string;
  subtitle: string;
  notice?: string;
  logoUrl?: string | null;
  brandNameEn?: string;
  brandNameTe?: string;
}

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

export function LoginForm({
  portalRole,
  title,
  subtitle,
  notice,
  brandNameTe = "తెలంగాణ కవరేజ్",
}: LoginFormProps) {
  const action =
    portalRole === "owner" ? ownerLoginFormAction : reporterLoginFormAction;
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState("");
  const [resetPending, setResetPending] = useState(false);
  const [resetStatus, setResetStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function openForgotMode() {
    setResetEmail(loginEmail.trim());
    setResetStatus(null);
    setClientError(null);
    setShowPassword(false);
    setMode("forgot");
  }

  function returnToLoginMode() {
    setResetStatus(null);
    setClientError(null);
    setMode("login");
  }

  function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      event.preventDefault();
      setClientError("Please enter a valid email address.");
      return;
    }
    if (!loginPassword) {
      event.preventDefault();
      setClientError("Password is required.");
      return;
    }
    setClientError(null);
  }

  const activeLoginError =
    clientError || (state.status === "error" && state.message ? state.message : null);

  async function handleForgotSubmit(event: FormEvent) {
    event.preventDefault();
    const normalizedEmail = resetEmail.trim().toLowerCase();

    if (
      !normalizedEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setResetStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setResetPending(true);
    setResetStatus(null);

    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
    } catch {
      // Intentionally ignore provider/lookup errors to prevent email enumeration.
    } finally {
      setResetPending(false);
      setResetStatus({
        type: "success",
        text: NEUTRAL_RESET_CONFIRMATION,
      });
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F4F5] px-4 py-10 sm:px-6">
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {/* Top Broadcast Crimson Accent Bar */}
        <div className="h-1.5 w-full bg-[#C8102E]" />

        {/* Editorial Masthead Header */}
        <div className="border-b border-zinc-200 bg-white px-6 py-5 text-center">
          <Link href="/te" className="inline-flex justify-center">
            <Image
              src="/images/telangana-coverage-logo.png"
              alt="Telangana Coverage - తెలంగాణ కవరేజ్"
              width={260}
              height={74}
              priority
              className="mx-auto h-14 w-auto object-contain"
            />
          </Link>
          <p className="mt-1.5 text-[11px] font-semibold text-zinc-600">
            {brandNameTe} • Independent Digital News
          </p>
          <div className="mt-3">
            <span className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#121212]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
              {portalRole === "owner"
                ? "OWNER / EDITOR-IN-CHIEF"
                : "REPORTER DESK"}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {mode === "login" ? (
            <>
              <div className="border-l-4 border-[#C8102E] pl-3">
                <h1 className="text-lg font-extrabold uppercase tracking-wide text-[#121212]">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>
              </div>

              {notice && (
                <div className="mt-4 rounded border border-zinc-200 bg-[#F4F4F5] px-3.5 py-2.5 text-xs text-zinc-600">
                  {notice}
                </div>
              )}

              {activeLoginError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-semibold text-[#C8102E]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{activeLoginError}</span>
                </div>
              )}

              <form
                noValidate
                action={formAction}
                onSubmit={handleLoginSubmit}
                className="mt-6 space-y-5"
              >
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (clientError) setClientError(null);
                    }}
                    placeholder="name@telanganacoverage.in"
                    className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={openForgotMode}
                      className="text-xs font-semibold text-[#C8102E] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5 flex items-center">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (clientError) setClientError(null);
                      }}
                      className="w-full rounded border border-zinc-200 bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      title={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-[#F4F4F5] hover:text-[#121212]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  aria-busy={isPending || undefined}
                  className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#C8102E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{isPending ? "Signing in..." : "Sign In"}</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="border-l-4 border-[#C8102E] pl-3">
                <h1 className="text-lg font-extrabold uppercase tracking-wide text-[#121212]">
                  Forgot Password
                </h1>
                <p className="mt-1 text-sm text-zinc-600">
                  Enter your registered{" "}
                  {portalRole === "owner" ? "owner" : "reporter"} email address
                  to receive a password reset link.
                </p>
              </div>

              {resetStatus && (
                <div
                  role={resetStatus.type === "error" ? "alert" : "status"}
                  className={
                    resetStatus.type === "success"
                      ? "mt-4 rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
                      : "mt-4 rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-medium text-[#C8102E]"
                  }
                >
                  {resetStatus.text}
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="forgot-reset-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                  >
                    Registered Email Address
                  </label>
                  <input
                    id="forgot-reset-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@telanganacoverage.in"
                    className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={resetPending}
                  aria-busy={resetPending || undefined}
                  className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#C8102E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resetPending && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {resetPending ? "Sending Reset Link..." : "Send Reset Link"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={returnToLoginMode}
                  className="w-full rounded border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#121212] transition-colors hover:bg-[#F4F4F5]"
                >
                  ← Back to Sign In
                </button>
              </form>
            </>
          )}

          <div className="mt-6 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-600">
            <Link href="/te" className="font-medium hover:text-[#C8102E] hover:underline">
              ← Back to Telangana Coverage News Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
