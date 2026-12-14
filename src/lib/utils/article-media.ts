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

export type RichArticleBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "hr" }
  | { type: "media"; media: InlineMediaBlock }
  | { type: "paragraph"; text: string };

export const HORIZONTAL_RULE_LINE_RE = /^([-*_])\1{2,}$/;
export const SAFE_HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function validateSafeHexColor(
  raw: string | null | undefined
): string | null {
  const candidate = raw?.trim() ?? "";
  return SAFE_HEX_COLOR_RE.test(candidate) ? candidate.toLowerCase() : null;
}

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

/**
 * Parse stored article body content (Markdown + inline media tokens) into structured blocks.
 * Shared between ArticleBodyRenderer and the WYSIWYG editor initializer for 1:1 fidelity.
 */
export function parseRichArticleBlocks(
  rawContent: string
): RichArticleBlock[] {
  const lines = rawContent.replace(/\r\n/g, "\n").split("\n");
  const blocks: RichArticleBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (HORIZONTAL_RULE_LINE_RE.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    const mediaBlock = parseInlineMediaLine(trimmed);
    if (mediaBlock) {
      blocks.push({ type: "media", media: mediaBlock });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push({
        type: "heading",
        level: 3,
        text: trimmed.slice(4).trim(),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      const text = trimmed.startsWith("## ")
        ? trimmed.slice(3).trim()
        : trimmed.slice(2).trim();
      blocks.push({ type: "heading", level: 2, text });
      i += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const lineTrimmed = lines[i].trim();
      if (
        !lineTrimmed ||
        HORIZONTAL_RULE_LINE_RE.test(lineTrimmed) ||
        parseInlineMediaLine(lineTrimmed) !== null ||
        lineTrimmed.startsWith("# ") ||
        lineTrimmed.startsWith("## ") ||
        lineTrimmed.startsWith("### ") ||
        lineTrimmed.startsWith(">") ||
        /^[-*•]\s+/.test(lineTrimmed) ||
        /^\d+\.\s+/.test(lineTrimmed)
      ) {
        break;
      }
      paragraphLines.push(lineTrimmed);
      i += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({
        type: "paragraph",
        text: paragraphLines.join("\n"),
      });
    }
  }

  return blocks;
}
