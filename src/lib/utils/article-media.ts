import { isVideoMediaUrl } from "@/lib/utils/media";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export type InlineMediaBlock =
  | {
      type: "image";
      url: string;
      caption: string;
    }
  | {
      type: "video";
      url: string;
      caption: string;
      youtubeEmbedUrl: string | null;
    };

const MARKDOWN_MEDIA_LINE_RE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const SHORTCODE_MEDIA_LINE_RE =
  /^\{\{media:(image|video)\|([^|}\s]+)(?:\|([^}]*))?\}\}$/i;

export function isSafeInlineMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

/**
 * Parse a standalone line representing an inline image, video, or YouTube embed.
 * Supported formats:
 * - `![Optional Caption](https://...)`
 * - `![video:Optional Caption](https://...)`
 * - `{{media:video|https://...|Optional Caption}}` / `{{media:image|https://...|Optional Caption}}`
 */
export function parseInlineMediaLine(
  trimmedLine: string
): InlineMediaBlock | null {
  if (!trimmedLine) return null;

  const mdMatch = MARKDOWN_MEDIA_LINE_RE.exec(trimmedLine);
  if (mdMatch) {
    const rawAlt = mdMatch[1].trim();
    const url = mdMatch[2].trim();
    if (!isSafeInlineMediaUrl(url)) {
      return null;
    }

    const explicitVideo = rawAlt.toLowerCase().startsWith("video:");
    const caption = explicitVideo ? rawAlt.slice(6).trim() : rawAlt;
    const youtubeEmbedUrl = getYouTubeEmbedUrl(url);
    const isVideo =
      explicitVideo || Boolean(youtubeEmbedUrl) || isVideoMediaUrl(url);

    if (isVideo) {
      return {
        type: "video",
        url,
        caption,
        youtubeEmbedUrl,
      };
    }

    return {
      type: "image",
      url,
      caption,
    };
  }

  const scMatch = SHORTCODE_MEDIA_LINE_RE.exec(trimmedLine);
  if (scMatch) {
    const explicitType = scMatch[1].toLowerCase();
    const url = scMatch[2].trim();
    const caption = (scMatch[3] ?? "").trim();
    if (!isSafeInlineMediaUrl(url)) {
      return null;
    }

    const youtubeEmbedUrl = getYouTubeEmbedUrl(url);
    if (explicitType === "video" || youtubeEmbedUrl || isVideoMediaUrl(url)) {
      return {
        type: "video",
        url,
        caption,
        youtubeEmbedUrl,
      };
    }

    return {
      type: "image",
      url,
      caption,
    };
  }

  return null;
}

/**
 * Extract normalized URLs of all standalone inline media blocks in article body content.
 * Used to avoid duplicating already-embedded media in the bottom gallery grid.
 */
export function extractEmbeddedMediaUrls(content: string): Set<string> {
  const urls = new Set<string>();
  if (!content) return urls;

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  for (const line of lines) {
    const parsed = parseInlineMediaLine(line.trim());
    if (parsed) {
      urls.add(parsed.url.trim());
    }
  }
  return urls;
}

/**
 * Format a clean standalone inline media token for insertion into the article editor.
 */
export function formatInlineMediaToken(options: {
  url: string;
  kind: "image" | "video";
  caption?: string;
}): string {
  const cleanUrl = options.url.trim().replace(/\s+/g, "");
  const cleanCaption = (options.caption ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .trim();

  if (options.kind === "video") {
    return `![video:${cleanCaption}](${cleanUrl})`;
  }
  return `![${cleanCaption}](${cleanUrl})`;
}
