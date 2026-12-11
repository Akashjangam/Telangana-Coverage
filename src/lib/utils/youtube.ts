const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

/**
 * Safely extract a validated 11-character YouTube video ID from standard YouTube URLs
 * or raw 11-character IDs. Rejects arbitrary HTML/iframe strings and non-YouTube hosts.
 */
export function extractYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  if (!trimmed || trimmed.includes("<") || trimmed.includes(">")) {
    return null;
  }

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  if (host === "youtu.be" || host === "www.youtu.be") {
    const candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  }

  const vParam = parsed.searchParams.get("v");
  if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
    return vParam;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (
    segments.length >= 2 &&
    (segments[0] === "live" || segments[0] === "embed" || segments[0] === "shorts")
  ) {
    const candidate = segments[1];
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  }

  return null;
}

/**
 * Build a privacy-enhanced youtube-nocookie embed URL, or null if input is invalid.
 */
export function getYouTubeEmbedUrl(input: string | null | undefined): string | null {
  const videoId = extractYouTubeId(input);
  if (!videoId) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

/**
 * Build a safe YouTube thumbnail URL from a URL or video ID.
 */
export function getYouTubeThumbnailUrl(
  input: string | null | undefined,
  quality: "hqdefault" | "mqdefault" | "maxresdefault" = "hqdefault"
): string | null {
  const videoId = extractYouTubeId(input);
  if (!videoId) return null;
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}
