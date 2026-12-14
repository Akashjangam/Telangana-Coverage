import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import {
  extractEmbeddedMediaUrls,
  parseInlineMediaLine,
  type InlineMediaBlock,
} from "@/lib/utils/article-media";
import { cn } from "@/lib/utils/cn";
import {
  BRAND_FALLBACK_LOGO_SRC,
  getCloudinaryVideoPosterUrl,
  isExternalHttpUrl,
  isFallbackLogoUrl,
  isVideoMediaUrl,
  optimizeCloudinaryImageUrl,
} from "@/lib/utils/media";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export interface InArticleMediaItem {
  id: string;
  publicUrl: string;
  alt?: string | null;
  caption?: string | null;
}

type RichBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "hr" }
  | { type: "media"; media: InlineMediaBlock }
  | { type: "paragraph"; text: string };

interface ArticleBodyRendererProps {
  content: string;
  locale: Locale;
  bodyId?: string;
  inArticleAd?: ReactNode;
  autoEmbedMedia?: InArticleMediaItem[];
  additionalMedia?: InArticleMediaItem[];
  className?: string;
}

const HORIZONTAL_RULE_REGEX = /^([-*_])\1{2,}$/;

function isSafeLinkHref(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

const SAFE_HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function validateSafeHexColor(raw: string | undefined): string | null {
  const candidate = raw?.trim() ?? "";
  return SAFE_HEX_COLOR_RE.test(candidate) ? candidate : null;
}

/**
 * Pure React inline tokenizer supporting **bold**, *italic*, ***bold+italic***,
 * <u>underline</u>, <mark>highlight</mark>, <mark color="#hex">...</mark>,
 * <span color="#hex">...</span>, <strong>, <em>, and [text](url).
 * Never injects raw HTML strings (XSS-safe by construction).
 */
function renderInlineTokens(
  text: string,
  keyPrefix: string,
  depth = 0,
  inColorContext = false
): ReactNode[] {
  if (depth >= 4 || !text) {
    return [text];
  }

  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|<span\s+color=["']?#[0-9a-fA-F]{6}["']?\s*>[\s\S]+?<\/span>|<u>[\s\S]+?<\/u>|<mark(?:\s+color=["']?#[0-9a-fA-F]{6}["']?)?\s*>[\s\S]+?<\/mark>|<strong>[\s\S]+?<\/strong>|<em>[\s\S]+?<\/em>|\*\*\*[^\n]+?\*\*\*|\*\*[^\n]+?\*\*|\*[^\s*\n](?:[^*\n]*[^\s*\n])?\*)/gi;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-t-${partIdx}`;
    partIdx += 1;

    if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (isSafeLinkHref(href)) {
          const isExternal =
            href.trim().startsWith("http://") ||
            href.trim().startsWith("https://");
          nodes.push(
            <a
              key={tokenKey}
              href={href.trim()}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="font-semibold text-tc-red underline decoration-tc-red/40 underline-offset-2 hover:text-tc-red-dark"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    } else if (/^<span\s+/i.test(token)) {
      const spanMatch =
        /^<span\s+color=["']?(#[0-9a-fA-F]{6})["']?\s*>([\s\S]+)<\/span>$/i.exec(
          token
        );
      if (spanMatch) {
        const validatedHex = validateSafeHexColor(spanMatch[1]);
        const inner = spanMatch[2];
        nodes.push(
          validatedHex ? (
            <span key={tokenKey} style={{ color: validatedHex }}>
              {renderInlineTokens(inner, tokenKey, depth + 1, true)}
            </span>
          ) : (
            <Fragment key={tokenKey}>
              {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
            </Fragment>
          )
        );
      } else {
        nodes.push(token);
      }
    } else if (/^<u>[\s\S]+<\/u>$/i.test(token)) {
      const inner = token.slice(3, -4);
      nodes.push(
        <u
          key={tokenKey}
          className={
            inColorContext
              ? "underline decoration-current decoration-[1.5px] underline-offset-2"
              : "underline decoration-tc-black/70 decoration-[1.5px] underline-offset-2"
          }
        >
          {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
        </u>
      );
    } else if (/^<mark(?:\s|>)/i.test(token)) {
      const markMatch =
        /^<mark(?:\s+color=["']?(#[0-9a-fA-F]{6})["']?)?\s*>([\s\S]+)<\/mark>$/i.exec(
          token
        );
      if (markMatch) {
        const validatedBg = validateSafeHexColor(markMatch[1]);
        const inner = markMatch[2];
        nodes.push(
          <mark
            key={tokenKey}
            style={validatedBg ? { backgroundColor: validatedBg } : undefined}
            className={
              validatedBg
                ? "rounded-sm px-1 py-0.5 text-tc-black"
                : "rounded-sm bg-amber-200/80 px-1 py-0.5 text-tc-black"
            }
          >
            {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
          </mark>
        );
      } else {
        nodes.push(token);
      }
    } else if (/^<strong>[\s\S]+<\/strong>$/i.test(token)) {
      const inner = token.slice(8, -9);
      nodes.push(
        <strong
          key={tokenKey}
          className={inColorContext ? "font-bold text-inherit" : "font-bold text-tc-black"}
        >
          {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
        </strong>
      );
    } else if (/^<em>[\s\S]+<\/em>$/i.test(token)) {
      const inner = token.slice(4, -5);
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
        </em>
      );
    } else if (token.startsWith("***") && token.endsWith("***") && token.length > 6) {
      const inner = token.slice(3, -3);
      nodes.push(
        <strong
          key={tokenKey}
          className={inColorContext ? "font-bold text-inherit" : "font-bold text-tc-black"}
        >
          <em className="italic">
            {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
          </em>
        </strong>
      );
    } else if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong
          key={tokenKey}
          className={inColorContext ? "font-bold text-inherit" : "font-bold text-tc-black"}
        >
          {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineTokens(inner, tokenKey, depth + 1, inColorContext)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseRichBlocks(rawContent: string): RichBlock[] {
  const lines = rawContent.replace(/\r\n/g, "\n").split("\n");
  const blocks: RichBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (HORIZONTAL_RULE_REGEX.test(trimmed)) {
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
      blocks.push({ type: "heading", level: 3, text: trimmed.slice(4).trim() });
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
        HORIZONTAL_RULE_REGEX.test(lineTrimmed) ||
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

function toInlineMediaBlock(item: InArticleMediaItem): InlineMediaBlock {
  const url = item.publicUrl.trim();
  const youtubeEmbedUrl = getYouTubeEmbedUrl(url);
  const isVideo = Boolean(youtubeEmbedUrl) || isVideoMediaUrl(url);
  const caption = item.caption?.trim() || "";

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

function renderMediaFigure(
  media: InlineMediaBlock,
  altOverride?: string | null
): ReactNode {
  if (media.type === "video") {
    return (
      <figure className="my-5 overflow-hidden rounded-lg border border-tc-border bg-tc-surface">
        {media.youtubeEmbedUrl ? (
          <div className="aspect-video w-full bg-tc-black">
            <iframe
              src={media.youtubeEmbedUrl}
              title={
                media.caption || altOverride?.trim() || "Embedded video"
              }
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="aspect-video w-full bg-black">
            <video
              controls
              playsInline
              preload="metadata"
              poster={getCloudinaryVideoPosterUrl(media.url) ?? undefined}
              src={media.url}
              className="h-full w-full object-contain"
            />
          </div>
        )}
        {media.caption && (
          <figcaption className="border-t border-tc-border bg-tc-surface px-3.5 py-2 text-xs font-medium text-tc-ink-muted">
            {media.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  const resolvedAlt =
    media.caption || altOverride?.trim() || "Article image";
  const isFallback = isFallbackLogoUrl(media.url);

  return (
    <figure className="my-5 overflow-hidden rounded-lg border border-tc-border bg-[#F8F9FA]">
      {isFallback ? (
        <div className="flex items-center justify-center bg-white p-6">
          <Image
            src={BRAND_FALLBACK_LOGO_SRC}
            alt={resolvedAlt}
            width={480}
            height={160}
            unoptimized
            className="mx-auto h-auto max-h-[180px] w-auto max-w-full object-contain"
          />
        </div>
      ) : (
        <Image
          src={optimizeCloudinaryImageUrl(media.url, { width: 1400 })}
          alt={resolvedAlt}
          width={1200}
          height={800}
          unoptimized={isExternalHttpUrl(media.url)}
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="mx-auto h-auto max-h-[540px] w-full bg-[#F8F9FA] object-contain"
        />
      )}
      {media.caption && (
        <figcaption className="border-t border-tc-border bg-tc-surface px-3.5 py-2 text-xs font-medium text-tc-ink-muted">
          {media.caption}
        </figcaption>
      )}
    </figure>
  );
}

function hasBalancedInlineMarkers(chunk: string): boolean {
  const boldMatches = chunk.match(/\*\*/g)?.length ?? 0;
  if (boldMatches % 2 !== 0) return false;
  const uOpen = chunk.match(/<u>/gi)?.length ?? 0;
  const uClose = chunk.match(/<\/u>/gi)?.length ?? 0;
  if (uOpen !== uClose) return false;
  const markOpen = chunk.match(/<mark>/gi)?.length ?? 0;
  const markClose = chunk.match(/<\/mark>/gi)?.length ?? 0;
  return markOpen === markClose;
}

/**
 * When an article has only a single long paragraph and auto-embedded media is present,
 * split cleanly at newline or natural sentence boundaries (।, ., ?, !) into balanced chunks
 * so images/videos can be interleaved in the middle of the story.
 */
function expandSingleLongParagraphForMedia(
  blocks: RichBlock[],
  mediaCount: number
): RichBlock[] {
  if (mediaCount <= 0 || blocks.length !== 1 || blocks[0].type !== "paragraph") {
    return blocks;
  }

  const rawText = blocks[0].text.trim();
  if (!rawText) {
    return blocks;
  }

  // First try splitting on single line breaks if the writer used \n instead of \n\n
  if (rawText.includes("\n")) {
    const lineParagraphs = rawText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lineParagraphs.length > 1) {
      return lineParagraphs.map((text) => ({ type: "paragraph", text }));
    }
  }

  if (rawText.length <= 250) {
    return blocks;
  }

  const sentences = rawText
    .split(/(?<=[।\u0965.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length < 2) {
    return blocks;
  }

  const targetChunks = Math.min(mediaCount + 1, sentences.length);
  const totalLength = sentences.reduce((sum, s) => sum + s.length, 0);

  if (targetChunks === 2) {
    const targetSplit = totalLength * 0.4;
    let bestIdx = -1;
    let bestDiff = Number.POSITIVE_INFINITY;
    let running = 0;

    for (let i = 0; i < sentences.length - 1; i++) {
      running += sentences[i].length + 1;
      const candidateLeft = sentences.slice(0, i + 1).join(" ");
      if (!hasBalancedInlineMarkers(candidateLeft)) {
        continue;
      }
      const diff = Math.abs(running - targetSplit);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) {
      return [
        { type: "paragraph", text: sentences.slice(0, bestIdx + 1).join(" ") },
        { type: "paragraph", text: sentences.slice(bestIdx + 1).join(" ") },
      ];
    }
    return blocks;
  }

  const chunks: string[] = [];
  let currentSentences: string[] = [];
  let runningTotal = 0;

  for (let i = 0; i < sentences.length; i++) {
    currentSentences.push(sentences[i]);
    runningTotal += sentences[i].length + 1;

    const chunksLeftToCreate = targetChunks - chunks.length;
    const sentencesRemaining = sentences.length - 1 - i;

    if (chunksLeftToCreate > 1 && sentencesRemaining >= chunksLeftToCreate - 1) {
      const threshold = (totalLength * (chunks.length + 1)) / targetChunks;
      const candidateText = currentSentences.join(" ");
      if (
        (runningTotal >= threshold || sentencesRemaining === chunksLeftToCreate - 1) &&
        hasBalancedInlineMarkers(candidateText)
      ) {
        chunks.push(candidateText);
        currentSentences = [];
      }
    }
  }

  if (currentSentences.length > 0) {
    chunks.push(currentSentences.join(" "));
  }

  if (chunks.length < 2) {
    return blocks;
  }

  return chunks.map((text) => ({ type: "paragraph", text }));
}

function getBlockCharLength(block: RichBlock): number {
  if (block.type === "paragraph" || block.type === "heading") {
    return block.text.length;
  }
  if (block.type === "blockquote") {
    return block.lines.join(" ").length;
  }
  if (block.type === "ul" || block.type === "ol") {
    return block.items.join(" ").length;
  }
  return 0;
}

/**
 * Compute where to interleave remaining non-embedded additional media items
 * cleanly between paragraphs/content blocks (weighted by story length so media lands
 * around ~35-45% for a single item and evenly across the article for multiple items).
 */
function distributeAdditionalMedia(
  blocks: RichBlock[],
  mediaItems: InArticleMediaItem[]
): {
  afterBlockMap: Map<number, InArticleMediaItem[]>;
  trailingItems: InArticleMediaItem[];
} {
  const afterBlockMap = new Map<number, InArticleMediaItem[]>();
  if (mediaItems.length === 0) {
    return { afterBlockMap, trailingItems: [] };
  }

  if (blocks.length === 0) {
    return { afterBlockMap, trailingItems: mediaItems };
  }

  if (blocks.length === 1) {
    afterBlockMap.set(0, mediaItems);
    return { afterBlockMap, trailingItems: [] };
  }

  const eligibleMidSlots = blocks
    .map((b, idx) => ({ b, idx }))
    .filter(
      ({ b, idx }) =>
        idx < blocks.length - 1 &&
        b.type !== "heading" &&
        b.type !== "media"
    )
    .map(({ idx }) => idx);

  if (eligibleMidSlots.length === 0) {
    afterBlockMap.set(blocks.length - 1, mediaItems);
    return { afterBlockMap, trailingItems: [] };
  }

  // Compute cumulative character length at each block index
  const cumulativeLengths: number[] = [];
  let totalChars = 0;
  for (let i = 0; i < blocks.length; i++) {
    totalChars += getBlockCharLength(blocks[i]);
    cumulativeLengths.push(totalChars);
  }

  const L = eligibleMidSlots.length;
  const k = Math.min(mediaItems.length, L);
  const chosenSlots: number[] = [];
  let minSlotCursor = 0;

  for (let j = 0; j < k; j++) {
    const ratio = k === 1 ? 0.4 : (j + 1) / (k + 1);
    const targetChars = totalChars * ratio;
    const maxSlotCursor = L - (k - j);

    let bestPos = minSlotCursor;
    if (totalChars > 0) {
      let bestDiff = Number.POSITIVE_INFINITY;
      for (let pos = minSlotCursor; pos <= maxSlotCursor; pos++) {
        const blockIdx = eligibleMidSlots[pos];
        const diff = Math.abs(cumulativeLengths[blockIdx] - targetChars);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestPos = pos;
        }
      }
    } else {
      bestPos = Math.min(
        maxSlotCursor,
        Math.max(minSlotCursor, Math.floor(((j + 0.5) * L) / k))
      );
    }

    chosenSlots.push(eligibleMidSlots[bestPos]);
    minSlotCursor = bestPos + 1;
  }

  for (let j = 0; j < k; j++) {
    const slotIdx = chosenSlots[j];
    const existing = afterBlockMap.get(slotIdx) ?? [];
    existing.push(mediaItems[j]);
    afterBlockMap.set(slotIdx, existing);
  }

  const overflow = mediaItems.slice(k);
  if (overflow.length > 0) {
    const lastSlot = eligibleMidSlots[L - 1];
    const existing = afterBlockMap.get(lastSlot) ?? [];
    existing.push(...overflow);
    afterBlockMap.set(lastSlot, existing);
  }

  return { afterBlockMap, trailingItems: [] };
}

export function ArticleBodyRenderer({
  content,
  locale,
  bodyId = "article-body-content",
  inArticleAd,
  autoEmbedMedia = [],
  additionalMedia = [],
  className,
}: ArticleBodyRendererProps) {
  const rawBlocks = parseRichBlocks(content);
  const isTelugu = locale === "te";
  const bodyLineHeight = isTelugu ? "leading-[1.85]" : "leading-[1.75]";

  const embeddedUrls = extractEmbeddedMediaUrls(content);
  const seenAdditional = new Set<string>();
  const combinedMedia = [...autoEmbedMedia, ...additionalMedia];
  const filteredAdditionalMedia = combinedMedia.filter((item) => {
    const cleanUrl = item.publicUrl?.trim();
    if (!cleanUrl || embeddedUrls.has(cleanUrl) || seenAdditional.has(cleanUrl)) {
      return false;
    }
    seenAdditional.add(cleanUrl);
    return true;
  });

  const blocks = expandSingleLongParagraphForMedia(
    rawBlocks,
    filteredAdditionalMedia.length
  );
  const adAfterIndex = blocks.length > 1 ? 1 : 0;

  const { afterBlockMap, trailingItems } = distributeAdditionalMedia(
    blocks,
    filteredAdditionalMedia
  );

  return (
    <div
      id={bodyId}
      data-font-scale="md"
      className={cn(
        "tc-article-prose mt-5 space-y-4 break-words text-tc-ink-muted",
        bodyLineHeight,
        className
      )}
    >
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;
        let node: ReactNode = null;

        if (block.type === "hr") {
          node = <hr className="my-5 border-t-2 border-tc-border" />;
        } else if (block.type === "media") {
          node = renderMediaFigure(block.media);
        } else if (block.type === "heading") {
          node =
            block.level === 2 ? (
              <h2 className="pt-2 text-xl font-extrabold leading-snug text-tc-black sm:text-2xl">
                {renderInlineTokens(block.text, key)}
              </h2>
            ) : (
              <h3 className="pt-1 text-lg font-bold leading-snug text-tc-black sm:text-xl">
                {renderInlineTokens(block.text, key)}
              </h3>
            );
        } else if (block.type === "blockquote") {
          node = (
            <blockquote className="rounded-r-md border-l-4 border-tc-red bg-tc-surface px-4 py-3 text-tc-black italic">
              {block.lines.map((line, lineIdx) => (
                <p key={`${key}-q-${lineIdx}`}>
                  {renderInlineTokens(line, `${key}-q-${lineIdx}`)}
                </p>
              ))}
            </blockquote>
          );
        } else if (block.type === "ul") {
          node = (
            <ul className="list-disc space-y-1.5 pl-6 marker:text-tc-red">
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-ul-${itemIdx}`}>
                  {renderInlineTokens(item, `${key}-ul-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        } else if (block.type === "ol") {
          node = (
            <ol className="list-decimal space-y-1.5 pl-6 marker:font-bold marker:text-tc-red">
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-ol-${itemIdx}`}>
                  {renderInlineTokens(item, `${key}-ol-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        } else {
          node = (
            <p className="whitespace-pre-line">
              {renderInlineTokens(block.text, key)}
            </p>
          );
        }

        const interleavedMedia = afterBlockMap.get(idx) ?? [];

        return (
          <Fragment key={key}>
            {node}
            {interleavedMedia.map((item) => (
              <Fragment key={`${key}-extra-${item.id}`}>
                {renderMediaFigure(toInlineMediaBlock(item), item.alt)}
              </Fragment>
            ))}
            {inArticleAd && idx === adAfterIndex && (
              <div className="py-1">{inArticleAd}</div>
            )}
          </Fragment>
        );
      })}

      {trailingItems.map((item) => (
        <Fragment key={`trailing-extra-${item.id}`}>
          {renderMediaFigure(toInlineMediaBlock(item), item.alt)}
        </Fragment>
      ))}

      {blocks.length === 0 && inArticleAd && (
        <div className="py-1">{inArticleAd}</div>
      )}
    </div>
  );
}
