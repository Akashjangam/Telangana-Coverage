"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  resetPasswordFormAction,
  type AuthActionState,
} from "@/lib/auth/actions";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

export default function ResetPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordFormAction,
    INITIAL_STATE
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-tc-surface px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-tc-border bg-tc-white shadow-sm">
        <div className="border-b border-tc-border bg-tc-black px-6 py-5 text-center text-tc-white">
          <span className="text-xl font-extrabold tracking-tight">
            <span className="text-tc-red">TELANGANA</span> COVERAGE
          </span>
          <p className="mt-0.5 text-xs text-zinc-300">Set New Password</p>
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-tc-black">Reset Password</h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Choose a strong password with at least 8 characters, including a
            letter and a number.
          </p>

          {state.status === "error" && state.message && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-tc-red/40 bg-tc-red/10 px-3.5 py-2.5 text-sm font-medium text-tc-red"
            >
              {state.message}
            </div>
          )}

          <form action={formAction} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-semibold text-tc-black"
              >
                New Password
              </label>
              <input
                id="new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-semibold text-tc-black"
              >
                Confirm Password
              </label>
              <input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-md bg-tc-red px-4 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
            >
              {isPending ? "Updating password..." : "Update Password"}
            </button>
          </form>

          <div className="mt-6 border-t border-tc-border pt-4 text-center text-xs text-zinc-500">
            <Link href="/reporter/login" className="hover:text-tc-red">
              ← Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
