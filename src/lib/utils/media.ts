const VIDEO_EXTENSION_RE = /\.(mp4|webm|mov|m4v)(\?.*|#.*)?$/i;

export const BRAND_FALLBACK_LOGO_SRC = "/images/telangana-coverage-logo.png";

export function isFallbackLogoUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return true;

  let target = trimmed.toLowerCase();
  if (target.startsWith("http://") || target.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      target = `${parsed.pathname}${parsed.search}`.toLowerCase();
    } catch {
      // Keep full lowercase string if URL parsing fails
    }
  }

  return (
    target === BRAND_FALLBACK_LOGO_SRC ||
    target.includes("telangana-coverage") ||
    target.includes("telangana%20coverage") ||
    target.includes("telangana coverage") ||
    target.includes("telangana_coverage") ||
    target.includes("logo") ||
    target.includes("placeholder")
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
