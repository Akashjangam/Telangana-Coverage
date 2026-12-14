import { NextResponse, type NextRequest } from "next/server";
import { incrementArticleViews } from "@/data/articles";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/utils/rate-limit";

export const runtime = "nodejs";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|whatsapp|facebookexternalhit|twitterbot|telegrambot|linkedinbot|preview|headless|lighthouse/i;

function isPrefetchRequest(headers: Headers): boolean {
  if (headers.get("next-router-prefetch") === "1") return true;
  const purpose = (
    headers.get("purpose") ||
    headers.get("sec-purpose") ||
    ""
  ).toLowerCase();
  return purpose.includes("prefetch") || purpose.includes("preview");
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

  const clientIp = getClientIpFromHeaders(request.headers);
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

  const counted = await incrementArticleViews(articleId);

  return NextResponse.json(
    { counted },
    {
      status: counted ? 200 : 500,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
