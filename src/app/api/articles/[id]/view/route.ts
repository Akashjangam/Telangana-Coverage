import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { recordUniqueArticleView } from "@/data/articles";
import { getIstDateKey } from "@/lib/utils/date";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export const runtime = "nodejs";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|whatsapp|facebookexternalhit|twitterbot|telegrambot|linkedinbot|preview|headless|lighthouse|pingdom|uptime/i;

function isPrefetchRequest(headers: Headers): boolean {
  if (headers.get("next-router-prefetch") === "1") return true;
  const purpose = (
    headers.get("purpose") ||
    headers.get("sec-purpose") ||
    ""
  ).toLowerCase();
  return purpose.includes("prefetch") || purpose.includes("preview");
}

function extractClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFirst = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedFirst) return forwardedFirst;

  return "unknown";
}

function decodeGeoHeader(value: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    return decodeURIComponent(trimmed).trim() || null;
  } catch {
    return trimmed;
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const articleId = id?.trim() ?? "";

  if (!UUID_PATTERN.test(articleId)) {
    return NextResponse.json(
      { counted: false, error: "Invalid article id." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const userAgent = request.headers.get("user-agent")?.trim() ?? "";
  if (
    !userAgent ||
    BOT_USER_AGENT_PATTERN.test(userAgent) ||
    isPrefetchRequest(request.headers)
  ) {
    return NextResponse.json(
      { counted: false, reason: "filtered" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const rate = checkRateLimit({
    key: `article-view:${clientIp}`,
    limit: 60,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { counted: false, reason: "rate_limited" },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  const istDate = getIstDateKey();
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY || "tc-view-salt";
  const viewerIpHash = createHash("sha256")
    .update(`${articleId}:${clientIp}:${istDate}:${salt}`)
    .digest("hex");

  const city = decodeGeoHeader(request.headers.get("x-vercel-ip-city"));
  const region = decodeGeoHeader(
    request.headers.get("x-vercel-ip-country-region")
  );
  const country = decodeGeoHeader(request.headers.get("x-vercel-ip-country"));

  const result = await recordUniqueArticleView({
    articleId,
    viewerIpHash,
    city,
    region,
    country,
  });

  if (!result.ok) {
    return NextResponse.json(
      { counted: false, error: "Unable to record view." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      counted: result.counted,
      ...(result.views !== null ? { views: result.views } : {}),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
