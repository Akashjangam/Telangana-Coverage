import { Fragment, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

type RichBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "hr" }
  | { type: "paragraph"; text: string };

interface ArticleBodyRendererProps {
  content: string;
  locale: Locale;
  bodyId?: string;
  inArticleAd?: ReactNode;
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

/**
 * Pure React inline tokenizer supporting **bold**, *italic*, ***bold+italic***,
 * <u>underline</u>, <mark>highlight</mark>, <strong>, <em>, and [text](url).
 * Never injects raw HTML strings (XSS-safe by construction).
 */
function renderInlineTokens(
  text: string,
  keyPrefix: string,
  depth = 0
): ReactNode[] {
  if (depth >= 4 || !text) {
    return [text];
  }

  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|<u>[\s\S]+?<\/u>|<mark>[\s\S]+?<\/mark>|<strong>[\s\S]+?<\/strong>|<em>[\s\S]+?<\/em>|\*\*\*[^\n]+?\*\*\*|\*\*[^\n]+?\*\*|\*[^\s*\n](?:[^*\n]*[^\s*\n])?\*)/gi;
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
    } else if (/^<u>[\s\S]+<\/u>$/i.test(token)) {
      const inner = token.slice(3, -4);
      nodes.push(
        <u
          key={tokenKey}
          className="underline decoration-tc-black/70 decoration-[1.5px] underline-offset-2"
        >
          {renderInlineTokens(inner, tokenKey, depth + 1)}
        </u>
      );
    } else if (/^<mark>[\s\S]+<\/mark>$/i.test(token)) {
      const inner = token.slice(6, -7);
      nodes.push(
        <mark
          key={tokenKey}
          className="rounded-sm bg-amber-200/80 px-1 py-0.5 text-tc-black"
        >
          {renderInlineTokens(inner, tokenKey, depth + 1)}
        </mark>
      );
    } else if (/^<strong>[\s\S]+<\/strong>$/i.test(token)) {
      const inner = token.slice(8, -9);
      nodes.push(
        <strong key={tokenKey} className="font-bold text-tc-black">
          {renderInlineTokens(inner, tokenKey, depth + 1)}
        </strong>
      );
    } else if (/^<em>[\s\S]+<\/em>$/i.test(token)) {
      const inner = token.slice(4, -5);
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineTokens(inner, tokenKey, depth + 1)}
        </em>
      );
    } else if (token.startsWith("***") && token.endsWith("***") && token.length > 6) {
      const inner = token.slice(3, -3);
      nodes.push(
        <strong key={tokenKey} className="font-bold text-tc-black">
          <em className="italic">
            {renderInlineTokens(inner, tokenKey, depth + 1)}
          </em>
        </strong>
      );
    } else if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={tokenKey} className="font-bold text-tc-black">
          {renderInlineTokens(inner, tokenKey, depth + 1)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineTokens(inner, tokenKey, depth + 1)}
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

export function ArticleBodyRenderer({
  content,
  locale,
  bodyId = "article-body-content",
  inArticleAd,
  className,
}: ArticleBodyRendererProps) {
  const blocks = parseRichBlocks(content);
  const isTelugu = locale === "te";
  const bodyLineHeight = isTelugu ? "leading-[1.85]" : "leading-[1.75]";
  const adAfterIndex = blocks.length > 1 ? 1 : 0;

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

        return (
          <Fragment key={key}>
            {node}
            {inArticleAd && idx === adAfterIndex && (
              <div className="py-1">{inArticleAd}</div>
            )}
          </Fragment>
        );
      })}

      {blocks.length === 0 && inArticleAd && (
        <div className="py-1">{inArticleAd}</div>
      )}
    </div>
  );
}
