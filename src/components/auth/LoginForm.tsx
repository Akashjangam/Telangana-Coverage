"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  ownerLoginFormAction,
  reporterLoginFormAction,
  type AuthActionState,
} from "@/lib/auth/actions";

interface LoginFormProps {
  portalRole: "owner" | "reporter";
  title: string;
  subtitle: string;
  notice?: string;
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
}: LoginFormProps) {
  const action =
    portalRole === "owner" ? ownerLoginFormAction : reporterLoginFormAction;
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-tc-surface px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-tc-border bg-tc-white shadow-sm">
        <div className="border-b border-tc-border bg-tc-black px-6 py-5 text-center text-tc-white">
          <Link href="/te" className="inline-block">
            <span className="text-xl font-extrabold tracking-tight">
              <span className="text-tc-red">TELANGANA</span> COVERAGE
            </span>
          </Link>
          <p className="mt-0.5 text-xs text-zinc-300">తెలంగాణ కవరేజ్</p>
        </div>

        <div className="p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-xl font-bold text-tc-black">{title}</h1>
            <p className="mt-1 text-sm text-tc-ink-muted">{subtitle}</p>
          </div>

          {notice && (
            <div className="mt-4 rounded-md border border-tc-border bg-tc-surface px-3.5 py-2.5 text-xs text-tc-ink-muted">
              {notice}
            </div>
          )}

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
                htmlFor="login-email"
                className="block text-sm font-semibold text-tc-black"
              >
                Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@telanganacoverage.in"
                className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-tc-black"
                >
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-semibold text-tc-red hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-1 w-full rounded-md border border-tc-border bg-tc-white px-3.5 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-md bg-tc-red px-4 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
            >
              {isPending ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 border-t border-tc-border pt-4 text-center text-xs text-zinc-500">
            <Link href="/te" className="hover:text-tc-red hover:underline">
              ← Back to Telangana Coverage News Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
