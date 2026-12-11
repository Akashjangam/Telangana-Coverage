interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const slidingWindowStore = new Map<string, number[]>();
const MAX_TRACKED_KEYS = 5000;

/**
 * In-memory sliding-window rate limiter keyed by IP / user / route.
 */
export function checkRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  if (slidingWindowStore.size > MAX_TRACKED_KEYS) {
    for (const [storedKey, timestamps] of slidingWindowStore.entries()) {
      const active = timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        slidingWindowStore.delete(storedKey);
      } else {
        slidingWindowStore.set(storedKey, active);
      }
    }
  }

  const existing = slidingWindowStore.get(key) ?? [];
  const activeTimestamps = existing.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= limit) {
    const oldest = activeTimestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    slidingWindowStore.set(key, activeTimestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  activeTimestamps.push(now);
  slidingWindowStore.set(key, activeTimestamps);

  return {
    allowed: true,
    remaining: Math.max(0, limit - activeTimestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Extract best-effort client IP from standard proxy headers.
 */
export function getClientIpFromHeaders(headersList: Headers): string {
  const forwardedFor = headersList.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headersList.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}
