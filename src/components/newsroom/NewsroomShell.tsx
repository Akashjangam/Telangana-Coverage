"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Profile } from "@/types/database";

export interface NewsroomNavItem {
  label: string;
  href: string;
}

interface NewsroomShellProps {
  portalTitle: string;
  profile: Profile;
  navItems: NewsroomNavItem[];
  signOutAction: () => Promise<void>;
  children: ReactNode;
}

export function NewsroomShell({
  portalTitle,
  profile,
  navItems,
  signOutAction,
  children,
}: NewsroomShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-tc-surface text-tc-black">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-tc-black text-tc-white transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div>
            <Link href="/te" className="block text-base font-extrabold tracking-tight">
              <span className="text-tc-red">TELANGANA</span> COVERAGE
            </Link>
            <p className="mt-0.5 text-xs font-medium text-zinc-400">
              {portalTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                item.href !== "/reporter/dashboard" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-tc-red text-tc-white"
                    : "text-zinc-300 hover:bg-zinc-800 hover:text-tc-white"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-semibold text-white">
              {profile.full_name}
            </p>
            <p className="truncate text-xs text-zinc-400">{profile.email}</p>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-tc-red hover:bg-tc-red hover:text-white"
            >
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-tc-border bg-tc-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex min-h-[40px] shrink-0 items-center rounded border border-tc-border px-3 py-1.5 text-sm font-semibold text-tc-black hover:border-tc-red lg:hidden"
            >
              ☰ Menu
            </button>
            <span className="truncate text-sm font-semibold text-tc-ink-muted">
              {portalTitle}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/te"
              className="text-xs font-semibold text-tc-red hover:underline"
            >
              View Public Site →
            </Link>
            <form action={signOutAction} className="hidden sm:block">
              <button
                type="submit"
                className="rounded border border-tc-border px-3 py-1.5 text-xs font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
              >
                Sign Out
              </button>
            </form>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
