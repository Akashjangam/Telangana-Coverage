const VIDEO_EXTENSION_RE = /\.(mp4|webm|mov|m4v)(\?.*|#.*)?$/i;

export const BRAND_FALLBACK_LOGO_SRC = "/images/telangana-coverage-logo.png";

export function isFallbackLogoUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return true;

  let pathname = trimmed.toLowerCase().split(/[?#]/)[0] || "";
  if (pathname.startsWith("http://") || pathname.startsWith("https://")) {
    try {
      pathname = new URL(trimmed).pathname.toLowerCase();
    } catch {
      // Keep stripped lowercase path if URL parsing fails
    }
  }

  const filename = pathname.split("/").pop() || "";

  return (
    pathname === BRAND_FALLBACK_LOGO_SRC ||
    pathname === "/images/telangana%20coverage.png" ||
    pathname === "/images/telangana coverage.png" ||
    pathname.endsWith("/telangana-coverage-logo.png") ||
    filename === "telangana-coverage-logo.png" ||
    filename === "telangana%20coverage.png" ||
    filename === "telangana coverage.png" ||
    filename.startsWith("placeholder") ||
    pathname.includes("/placeholder.")
  );
}

export function isExternalHttpUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return false;
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export function isVideoMediaUrl(
  url: string | null | undefined,
  mimeType?: string | null
): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith("video/")) {
    return true;
  }

  const trimmed = url?.trim();
  if (!trimmed) return false;

  if (trimmed.includes("res.cloudinary.com") && trimmed.includes("/video/upload/")) {
    return true;
  }

  return VIDEO_EXTENSION_RE.test(trimmed);
}

export function getCloudinaryVideoPosterUrl(
  url: string | null | undefined
): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (!trimmed.includes("res.cloudinary.com") || !trimmed.includes("/video/upload/")) {
    return null;
  }
  return trimmed.replace(VIDEO_EXTENSION_RE, ".jpg$2");
}
