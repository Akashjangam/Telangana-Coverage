"use client";

import { useEffect } from "react";

interface ArticleViewTrackerProps {
  articleId: string;
}

const SESSION_STORAGE_KEY = "tc_viewed_articles";
const COOKIE_NAME = "viewed_articles";
const ACTIVE_READ_DELAY_MS = 1500;
const MAX_STORED_IDS = 100;

function readViewedIds(): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((item): item is string => typeof item === "string"));
      }
    }
  } catch {
    // Fallback to session cookie when sessionStorage is unavailable
  }

  try {
    const prefix = `${COOKIE_NAME}=`;
    const match = document.cookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(prefix));
    if (match) {
      const decoded = decodeURIComponent(match.slice(prefix.length));
      return new Set(decoded.split(",").filter(Boolean));
    }
  } catch {
    // Ignore cookie read errors
  }

  return new Set();
}

function markArticleViewed(articleId: string): void {
  const ids = readViewedIds();
  ids.add(articleId);
  const trimmed = Array.from(ids).slice(-MAX_STORED_IDS);

  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore sessionStorage write errors
  }

  try {
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(trimmed.join(","))}; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie write errors
  }
}

export function ArticleViewTracker({ articleId }: ArticleViewTrackerProps) {
  useEffect(() => {
    if (!articleId) return;
    if (readViewedIds().has(articleId)) return;

    let timerId: number | null = null;
    let cancelled = false;

    const clearPendingTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const recordView = () => {
      if (cancelled || readViewedIds().has(articleId)) return;
      markArticleViewed(articleId);

      void fetch(`/api/articles/${encodeURIComponent(articleId)}/view`, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
        },
      }).catch(() => {
        // Non-blocking view tracking
      });
    };

    const scheduleIfVisible = () => {
      if (cancelled || readViewedIds().has(articleId)) return;
      if (document.visibilityState === "visible") {
        if (timerId === null) {
          timerId = window.setTimeout(() => {
            timerId = null;
            if (document.visibilityState === "visible") {
              recordView();
            }
          }, ACTIVE_READ_DELAY_MS);
        }
      } else {
        clearPendingTimer();
      }
    };

    scheduleIfVisible();
    document.addEventListener("visibilitychange", scheduleIfVisible);

    return () => {
      cancelled = true;
      clearPendingTimer();
      document.removeEventListener("visibilitychange", scheduleIfVisible);
    };
  }, [articleId]);

  return null;
}
