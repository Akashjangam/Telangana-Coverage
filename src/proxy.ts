import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

function copyResponseCookies(source: NextResponse, target: NextResponse): void {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

function redirectWithCookies(
  request: NextRequest,
  destinationPath: string,
  sourceResponse: NextResponse
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = destinationPath;
  const redirectResponse = NextResponse.redirect(url);
  copyResponseCookies(sourceResponse, redirectResponse);
  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const firstPathSegment = request.nextUrl.pathname.split("/")[1] ?? "";
  const resolvedHtmlLang =
    firstPathSegment === "te"
      ? "te"
      : firstPathSegment === "en"
        ? "en"
        : request.nextUrl.pathname === "/"
          ? DEFAULT_LOCALE
          : "en";
  requestHeaders.set("x-tc-locale", resolvedHtmlLang);

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let user: User | null = null;

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            requestHeaders.set("cookie", request.cookies.toString());
            supabaseResponse = NextResponse.next({
              request: { headers: requestHeaders },
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      });

      const { data } = await supabase.auth.getUser();
      user = data.user;
    } catch {
      user = null;
    }
  }

  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!user && pathname !== "/admin/login") {
      return redirectWithCookies(request, "/admin/login", supabaseResponse);
    }
    return supabaseResponse;
  }

  if (pathname === "/reporter" || pathname.startsWith("/reporter/")) {
    if (!user && pathname !== "/reporter/login") {
      return redirectWithCookies(request, "/reporter/login", supabaseResponse);
    }
    return supabaseResponse;
  }

  if (
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/")
  ) {
    return supabaseResponse;
  }

  if (pathname === "/") {
    return redirectWithCookies(request, `/${DEFAULT_LOCALE}`, supabaseResponse);
  }

  const firstSegment = pathname.split("/")[1] ?? "";
  if (!isValidLocale(firstSegment)) {
    const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
    return redirectWithCookies(
      request,
      `/${DEFAULT_LOCALE}${normalizedPath}`,
      supabaseResponse
    );
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
