import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeNextPath(
  nextParam: string | null,
  fallbackPath = "/"
): string {
  if (!nextParam) return fallbackPath;
  // Prevent open redirects via protocol-relative, backslash, or external URLs
  if (
    !nextParam.startsWith("/") ||
    nextParam.startsWith("//") ||
    nextParam.includes("\\")
  ) {
    return fallbackPath;
  }
  return nextParam;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fallbackNext = type === "recovery" ? "/auth/reset-password" : "/";
  const nextPath = sanitizeNextPath(searchParams.get("next"), fallbackNext);

  try {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${nextPath}`);
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        return NextResponse.redirect(`${origin}${nextPath}`);
      }
    }
  } catch {
    // Fall through to error redirect below
  }

  if (type === "recovery" || nextPath.startsWith("/auth/reset-password")) {
    return NextResponse.redirect(
      `${origin}/auth/reset-password?error=invalid_or_expired`
    );
  }

  return NextResponse.redirect(`${origin}/reporter/login`);
}
