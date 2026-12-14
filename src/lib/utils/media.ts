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
  const posterUrl = trimmed.replace(VIDEO_EXTENSION_RE, ".jpg$2");
  return posterUrl.replace("/video/upload/", "/video/upload/f_auto,q_auto/");
}

/**
 * Inject Cloudinary automatic format & quality delivery transforms (`f_auto,q_auto`
 * and optional `w_<width>,c_limit`) onto `res.cloudinary.com` image URLs so
 * public pages serve lightweight WebP/AVIF assets cleanly.
 */
export function optimizeCloudinaryImageUrl(
  url: string | null | undefined,
  options?: { width?: number }
): string {
  const trimmed = url?.trim() ?? "";
  if (!trimmed) return "";

  if (
    !trimmed.includes("res.cloudinary.com/") ||
    !trimmed.includes("/image/upload/")
  ) {
    return trimmed;
  }

  const marker = "/image/upload/";
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return trimmed;

  const prefix = trimmed.slice(0, idx + marker.length);
  const rest = trimmed.slice(idx + marker.length);
  if (!rest) return trimmed;

  // Already carries f_auto / q_auto transforms
  const firstSegment = rest.split("/")[0] ?? "";
  if (firstSegment.includes("f_auto") && firstSegment.includes("q_auto")) {
    return trimmed;
  }

  const transforms = ["f_auto", "q_auto"];
  if (options?.width && options.width > 0) {
    transforms.push(`w_${Math.round(options.width)}`, "c_limit");
  }

  return `${prefix}${transforms.join(",")}/${rest}`;
}
