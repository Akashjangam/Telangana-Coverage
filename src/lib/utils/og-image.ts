import { isFallbackLogoUrl, isVideoMediaUrl } from "@/lib/utils/media";

const DEFAULT_PRODUCTION_SITE_URL = "https://telanganacoverage.in";
const OG_TRANSFORM = "c_fill,g_auto,w_1200,h_630,f_jpg,q_80";
const RASTER_EXT_RE = /\.(webp|avif|png|jpeg|jpg|heic|bmp|tiff)(\?.*)?$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;

/**
 * Resolve the canonical public base URL, guaranteeing a valid URL without trailing slash
 * and never leaking localhost when running in a deployed Vercel/production environment.
 */
export function resolvePublicSiteUrl(): string {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ?.trim()
    .replace(/\/$/, "");
  const vercelPreviewUrl = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
  const isVercel = process.env.VERCEL === "1" || Boolean(vercelProdUrl || vercelPreviewUrl);

  const isLocalEnv =
    Boolean(envSiteUrl) &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(envSiteUrl ?? "");

  if (envSiteUrl && !(isVercel && isLocalEnv)) {
    return enforceHttpsForRemote(envSiteUrl);
  }
  if (vercelProdUrl) {
    return `https://${vercelProdUrl.replace(/^https?:\/\//i, "")}`;
  }
  if (vercelPreviewUrl) {
    return `https://${vercelPreviewUrl.replace(/^https?:\/\//i, "")}`;
  }
  if (envSiteUrl) {
    return envSiteUrl;
  }

  return DEFAULT_PRODUCTION_SITE_URL;
}

function enforceHttpsForRemote(url: string): string {
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)) {
    return url;
  }
  if (url.startsWith("http://")) {
    return `https://${url.slice("http://".length)}`;
  }
  return url;
}

function normalizeBaseUrlForOg(siteUrl?: string): string {
  const candidate = (siteUrl ?? resolvePublicSiteUrl()).trim().replace(/\/$/, "");
  if (!candidate) return DEFAULT_PRODUCTION_SITE_URL;
  return enforceHttpsForRemote(candidate);
}

function isCloudinaryTransformSegment(segment: string): boolean {
  if (!segment || /^v\d+$/i.test(segment)) return false;
  if (segment.includes(",")) return true;
  return /^(?:c|g|w|h|f|q|dpr|ar|e|l|r|b|bo|co|fl|o|t)_/i.test(segment);
}

function buildTransformedCloudinaryOgUrl(
  rawUrl: string,
  resourceMarker: "/image/upload/" | "/video/upload/"
): string | null {
  const httpsUrl = enforceHttpsForRemote(rawUrl.trim());
  const markerIdx = httpsUrl.indexOf(resourceMarker);
  if (markerIdx === -1) return null;

  const prefix = httpsUrl.slice(0, markerIdx + resourceMarker.length);
  const afterUpload = httpsUrl.slice(markerIdx + resourceMarker.length);
  if (!afterUpload) return null;

  const [pathPart, queryPart] = afterUpload.split("?");
  const rawSegments = pathPart.split("/").filter(Boolean);
  if (rawSegments.length === 0) return null;

  let startIdx = 0;
  while (
    startIdx < rawSegments.length - 1 &&
    isCloudinaryTransformSegment(rawSegments[startIdx])
  ) {
    startIdx += 1;
  }

  const assetSegments = rawSegments.slice(startIdx);
  if (assetSegments.length === 0) return null;

  const lastIdx = assetSegments.length - 1;
  const lastFile = assetSegments[lastIdx];
  if (resourceMarker === "/video/upload/") {
    assetSegments[lastIdx] = VIDEO_EXT_RE.test(lastFile)
      ? lastFile.replace(VIDEO_EXT_RE, ".jpg")
      : `${lastFile}.jpg`;
  } else if (RASTER_EXT_RE.test(lastFile)) {
    assetSegments[lastIdx] = lastFile.replace(RASTER_EXT_RE, ".jpg");
  } else if (!lastFile.includes(".")) {
    assetSegments[lastIdx] = `${lastFile}.jpg`;
  }

  const suffix = queryPart ? `?${queryPart}` : "";
  return `${prefix}${OG_TRANSFORM}/${assetSegments.join("/")}${suffix}`;
}

/**
 * Convert a featured image URL (or fallback) into a WhatsApp/Facebook/X-safe
 * absolute `https://` JPEG social share thumbnail (`1200x630`).
 */
export function toSocialShareImageUrl(
  rawUrl: string | null | undefined,
  siteUrl?: string
): string {
  const baseUrl = normalizeBaseUrlForOg(siteUrl);
  const fallbackUrl = `${baseUrl}/images/telangana-coverage-logo.png`;
  const trimmed = rawUrl?.trim();

  if (!trimmed || isFallbackLogoUrl(trimmed)) {
    return fallbackUrl;
  }

  if (trimmed.includes("res.cloudinary.com/")) {
    if (trimmed.includes("/image/upload/")) {
      return (
        buildTransformedCloudinaryOgUrl(trimmed, "/image/upload/") ??
        fallbackUrl
      );
    }
    if (trimmed.includes("/video/upload/")) {
      return (
        buildTransformedCloudinaryOgUrl(trimmed, "/video/upload/") ??
        fallbackUrl
      );
    }
  }

  if (isVideoMediaUrl(trimmed)) {
    return fallbackUrl;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${baseUrl}${trimmed}`;
  }

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    try {
      const normalized = enforceHttpsForRemote(trimmed);
      const parsed = new URL(normalized);
      return parsed.toString();
    } catch {
      return fallbackUrl;
    }
  }

  return fallbackUrl;
}

export function buildSocialOpenGraphImage(
  rawUrl: string | null | undefined,
  alt: string,
  siteUrl?: string
): {
  url: string;
  secureUrl: string;
  width: number;
  height: number;
  type: string;
  alt: string;
} {
  const url = toSocialShareImageUrl(rawUrl, siteUrl);
  const cleanUrl = url.split("?")[0]?.toLowerCase() ?? "";
  const isPng = cleanUrl.endsWith(".png");

  return {
    url,
    secureUrl: url,
    width: 1200,
    height: 630,
    type: isPng ? "image/png" : "image/jpeg",
    alt,
  };
}
