"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils/cn";

interface ArticleCopyProtectionProps {
  children: ReactNode;
  className?: string;
}

const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';

let activeProtectionCount = 0;
let attachedKeydownListener: ((event: KeyboardEvent) => void) | null = null;

function isExcludedRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/admin") || pathname.startsWith("/reporter");
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  if (target.closest(EDITABLE_SELECTOR)) {
    return true;
  }
  return target instanceof HTMLElement && target.isContentEditable;
}

/**
 * Client-side wrapper that prevents text selection, drag, context menu,
 * clipboard copy/cut events, and Ctrl/Cmd+C/X shortcuts on public article content,
 * while keeping admin/reporter routes and form inputs (e.g. search) interactive.
 */
export function ArticleCopyProtection({
  children,
  className,
}: ArticleCopyProtectionProps) {
  const pathname = usePathname();
  const excluded = isExcludedRoute(pathname);

  useEffect(() => {
    if (excluded) {
      return;
    }

    activeProtectionCount += 1;
    if (activeProtectionCount === 1 && !attachedKeydownListener) {
      attachedKeydownListener = (event: KeyboardEvent) => {
        if (isExcludedRoute(window.location.pathname)) {
          return;
        }

        const key = event.key.toLowerCase();
        const isCopyOrCutShortcut =
          (event.ctrlKey || event.metaKey) &&
          !event.altKey &&
          !event.shiftKey &&
          (key === "c" || key === "x");

        if (!isCopyOrCutShortcut) {
          return;
        }

        if (
          isEditableTarget(event.target) ||
          isEditableTarget(document.activeElement)
        ) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
      };

      window.addEventListener("keydown", attachedKeydownListener, true);
    }

    return () => {
      activeProtectionCount = Math.max(0, activeProtectionCount - 1);
      if (activeProtectionCount === 0 && attachedKeydownListener) {
        window.removeEventListener("keydown", attachedKeydownListener, true);
        attachedKeydownListener = null;
      }
    };
  }, [excluded]);

  function handleProtectedEvent(event: SyntheticEvent<HTMLDivElement>) {
    if (excluded || isEditableTarget(event.target)) {
      return;
    }
    event.preventDefault();
  }

  if (excluded) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      onCopy={handleProtectedEvent}
      onCut={handleProtectedEvent}
      onDragStart={handleProtectedEvent}
      onContextMenu={handleProtectedEvent}
      className={cn("select-none tc-article-protected", className)}
    >
      {children}
    </div>
  );
}
