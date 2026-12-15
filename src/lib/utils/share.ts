export interface WhatsAppNewsShareInput {
  title: string;
  subheadline?: string | null;
  summary?: string | null;
  url: string;
  whatsappChannelUrl?: string | null;
}

const WHATSAPP_READ_MORE_PROMPT =
  "పూర్తి సమాచారం కోసం ఈ క్రింది లింక్ ఓపెన్ చేసి చదవగలరు 👇";
const WHATSAPP_CHANNEL_CTA =
  "*తాజా వార్తల కోసం ఇప్పుడే మా తెలంగాణ కవరేజ్ ఛానెల్ ఫాలో అవ్వండి*";

/**
 * Strip editorial Markdown and inline HTML formatting tokens so metadata descriptions
 * and social share messages always render clean plain text.
 */
export function stripArticleFormatting(text: string | null | undefined): string {
  if (!text) return "";

  return text
    .replace(/!\[(?:video:)?([^\]]*)\]\([^)]+\)/gi, " ")
    .replace(/\{\{media:(?:image|video)\|[^|}\s]+(?:\|([^}]*))?\}\}/gi, " ")
    .replace(/<\/?(?:u|mark|strong|em|span|b|i|br)(?:\s+[^>]*)?>/gi, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^\s{0,3}(?:#{1,6}|>|-|\*|\d+\.)\s+/gm, "")
    .replace(/^\s*---+\s*$/gm, " ")
    .replace(/(\*\*|__|~~|\*|`)/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function splitIntoConciseBullets(
  subheadline?: string | null,
  summary?: string | null,
  maxBullets = 4
): string[] {
  const cleanSub = stripArticleFormatting(subheadline);
  const cleanSummary = stripArticleFormatting(summary);

  const combinedParts: string[] = [];
  if (cleanSub) {
    combinedParts.push(cleanSub);
  }
  if (cleanSummary && cleanSummary !== cleanSub) {
    combinedParts.push(cleanSummary);
  }

  if (combinedParts.length === 0) {
    return [];
  }

  const bullets: string[] = [];
  const seen = new Set<string>();

  for (const part of combinedParts) {
    const lines = part
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    for (const line of lines) {
      // Split on Telugu danda, exclamation/question marks, ellipsis, or sentence periods (avoiding decimals like 10.5)
      const sentences = line
        .split(/(?<=[।॥?!…])\s+|(?:\.{2,}|(?<!\d)\.(?!\d))(?:\s+|$)/)
        .map((segment) =>
          segment
            .replace(/^[•\-\*\u2022]+\s*/, "")
            .replace(/[\s.]+$/, (tail) => (tail.includes(".") && !tail.includes("..") ? "" : tail))
            .trim()
        )
        .filter((segment) => segment.length > 1);

      for (const sentence of sentences) {
        const normalized = sentence.toLowerCase();
        if (seen.has(normalized)) continue;
        seen.add(normalized);
        bullets.push(sentence);
        if (bullets.length >= maxBullets) {
          return bullets;
        }
      }
    }
  }

  return bullets;
}

/**
 * Format an article into a structured Telugu newsroom digest for WhatsApp sharing.
 */
export function buildWhatsAppNewsShareText({
  title,
  subheadline,
  summary,
  url,
  whatsappChannelUrl,
}: WhatsAppNewsShareInput): string {
  const cleanTitle = stripArticleFormatting(title);
  const bullets = splitIntoConciseBullets(subheadline, summary, 4);
  const cleanUrl = url.trim();
  const cleanChannelUrl = whatsappChannelUrl?.trim();

  const sections: string[] = [];

  if (cleanTitle) {
    sections.push(`*${cleanTitle}*`);
  }

  if (bullets.length > 0) {
    sections.push(bullets.map((bullet) => `• ${bullet}`).join("\n"));
  }

  if (cleanUrl) {
    sections.push(`${WHATSAPP_READ_MORE_PROMPT}\n${cleanUrl}`);
  }

  if (cleanChannelUrl && cleanChannelUrl !== cleanUrl) {
    sections.push(`${WHATSAPP_CHANNEL_CTA}\n${cleanChannelUrl}`);
  } else {
    sections.push(WHATSAPP_CHANNEL_CTA);
  }

  return sections.join("\n\n");
}

function truncateCleanly(text: string, maxLength: number): string {
  const singleLine = text.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLength) {
    return singleLine;
  }

  const windowText = singleLine.slice(0, maxLength);
  const minBoundary = Math.floor(maxLength * 0.5);

  // Prefer ending at a complete sentence within the latter half of the window.
  let bestSentenceEnd = -1;
  const sentenceRegex = /[.।॥!?](?=\s|$)/g;
  let match: RegExpExecArray | null;
  while ((match = sentenceRegex.exec(windowText)) !== null) {
    if (match.index + 1 >= minBoundary) {
      bestSentenceEnd = match.index + 1;
    }
  }
  if (bestSentenceEnd !== -1) {
    return windowText.slice(0, bestSentenceEnd).trimEnd();
  }

  // Otherwise cut cleanly at a word boundary before appending an ellipsis.
  const sliceForEllipsis = singleLine.slice(0, maxLength - 1);
  const lastSpace = sliceForEllipsis.lastIndexOf(" ");
  if (lastSpace >= Math.floor((maxLength - 1) * 0.5)) {
    return `${sliceForEllipsis.slice(0, lastSpace).trimEnd()}…`;
  }

  return `${sliceForEllipsis.trimEnd()}…`;
}

/**
 * Auto-derive a concise plain-text article summary from body content or subheadline.
 */
export function deriveArticleSummary(
  content?: string | null,
  subtitle?: string | null,
  maxLength = 200
): string {
  const candidate =
    stripArticleFormatting(content) || stripArticleFormatting(subtitle);

  if (!candidate) {
    return "";
  }

  return truncateCleanly(candidate, maxLength);
}

/**
 * Build a plain-text Open Graph description from an article's SEO description, summary, or body.
 */
export function buildSocialShareDescription(
  seoDescription?: string | null,
  summary?: string | null,
  content?: string | null,
  maxLength = 220
): string | undefined {
  const candidate =
    stripArticleFormatting(seoDescription) ||
    stripArticleFormatting(summary) ||
    stripArticleFormatting(content);

  if (!candidate) {
    return undefined;
  }

  return truncateCleanly(candidate, maxLength);
}

/**
 * Copy text to the system clipboard with an off-screen textarea fallback for older browsers.
 */
export async function copyTextWithFallback(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback to textarea copy below
    }
  }

  if (typeof document === "undefined") {
    return false;
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
