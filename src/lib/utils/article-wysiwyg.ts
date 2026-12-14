import {
  formatInlineMediaToken,
  isSafeInlineMediaUrl,
  parseInlineMediaLine,
  parseRichArticleBlocks,
  validateSafeHexColor,
  type InlineMediaBlock,
} from "@/lib/utils/article-media";
import { getCloudinaryVideoPosterUrl, isVideoMediaUrl } from "@/lib/utils/media";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@/lib/utils/youtube";

export interface WysiwygEditorContextOptions {
  isTelugu: boolean;
  disabled: boolean;
}

interface InlineRunStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string | null;
  highlight: string | null; // "default" | "#rrggbb" | null
  linkHref: string | null;
}

interface InlineRun {
  text: string;
  style: InlineRunStyle;
}

const EMPTY_STYLE: InlineRunStyle = {
  bold: false,
  italic: false,
  underline: false,
  color: null,
  highlight: null,
  linkHref: null,
};

const DEFAULT_INK_HEXES = new Set([
  "#000000",
  "#111111",
  "#121212",
  "#18181b",
  "#222222",
  "#3f3f46",
]);

const DEFAULT_BG_HEXES = new Set([
  "#ffffff",
  "#fafafa",
  "#f4f4f5",
  "#f8f9fa",
]);

const NAMED_CSS_COLORS: Record<string, string> = {
  red: "#dc2626",
  crimson: "#dc2626",
  maroon: "#881337",
  navy: "#1e3a8a",
  blue: "#2563eb",
  royalblue: "#2563eb",
  green: "#059669",
  emerald: "#059669",
  orange: "#d97706",
  purple: "#7c3aed",
  gray: "#4b5563",
  grey: "#4b5563",
  yellow: "#fde68a",
  black: "#000000",
  white: "#ffffff",
};

const INLINE_TOKEN_RE =
  /(\[[^\]]+\]\([^)]+\)|<span\s+color=["']?#[0-9a-fA-F]{6}["']?\s*>[\s\S]+?<\/span>|<u>[\s\S]+?<\/u>|<mark(?:\s+color=["']?#[0-9a-fA-F]{6}["']?)?\s*>[\s\S]+?<\/mark>|<strong>[\s\S]+?<\/strong>|<em>[\s\S]+?<\/em>|\*\*\*[^\n]+?\*\*\*|\*\*[^\n]+?\*\*|\*[^\s*\n](?:[^*\n]*[^\s*\n])?\*)/gi;

const STRIP_TAGS_FOR_PASTE = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "SVG",
  "META",
  "LINK",
  "TITLE",
  "HEAD",
  "FORM",
  "BUTTON",
  "INPUT",
  "SELECT",
  "TEXTAREA",
  "TEMPLATE",
]);

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "BLOCKQUOTE",
  "UL",
  "OL",
  "LI",
  "HR",
  "FIGURE",
  "PRE",
  "SECTION",
  "ARTICLE",
  "HEADER",
  "FOOTER",
  "MAIN",
  "ASIDE",
  "TABLE",
  "TR",
]);

function toHexByte(num: number): string {
  return Math.max(0, Math.min(255, Math.round(num)))
    .toString(16)
    .padStart(2, "0");
}

/**
 * Normalize CSS color strings (#rgb, #rrggbb, rgb/rgba, or common named colors) into lowercase #rrggbb.
 */
export function normalizeCssColorToHex(
  raw: string | null | undefined,
  options?: { ignoreDefaultInk?: boolean; ignoreDefaultBg?: boolean }
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (
    !trimmed ||
    trimmed === "transparent" ||
    trimmed === "inherit" ||
    trimmed === "initial" ||
    trimmed === "unset" ||
    trimmed === "currentcolor" ||
    trimmed === "windowtext" ||
    trimmed === "canvastext"
  ) {
    return null;
  }

  let resolved: string | null = null;

  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    resolved = trimmed;
  } else if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    resolved = `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  } else {
    const rgbMatch =
      /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i.exec(
        trimmed
      );
    if (rgbMatch) {
      const alphaRaw = rgbMatch[4];
      if (alphaRaw !== undefined) {
        const alpha = alphaRaw.endsWith("%")
          ? parseFloat(alphaRaw) / 100
          : parseFloat(alphaRaw);
        if (!Number.isFinite(alpha) || alpha <= 0.05) {
          return null;
        }
      }
      const r = Number(rgbMatch[1]);
      const g = Number(rgbMatch[2]);
      const b = Number(rgbMatch[3]);
      resolved = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
    } else if (NAMED_CSS_COLORS[trimmed]) {
      resolved = NAMED_CSS_COLORS[trimmed];
    }
  }

  if (!resolved) return null;
  if (options?.ignoreDefaultInk && DEFAULT_INK_HEXES.has(resolved)) {
    return null;
  }
  if (options?.ignoreDefaultBg && DEFAULT_BG_HEXES.has(resolved)) {
    return null;
  }

  return resolved;
}

function stylesEqual(a: InlineRunStyle, b: InlineRunStyle): boolean {
  return (
    a.bold === b.bold &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.color === b.color &&
    a.highlight === b.highlight &&
    a.linkHref === b.linkHref
  );
}

/**
 * Create a non-editable visual media preview block (image thumbnail, video player, or YouTube card)
 * for direct insertion into the WYSIWYG surface.
 */
export function createMediaCardElement(
  media: InlineMediaBlock,
  options: WysiwygEditorContextOptions
): HTMLElement {
  const figure = document.createElement("figure");
  figure.setAttribute("contenteditable", "false");
  figure.setAttribute("data-tc-media", "true");
  figure.setAttribute("data-kind", media.type);
  figure.setAttribute("data-url", media.url);
  figure.setAttribute("data-caption", media.caption || "");
  figure.className =
    "tc-wysiwyg-media group relative my-3 overflow-hidden rounded-lg border border-zinc-200 bg-[#F8F9FA] select-none";

  if (!options.disabled) {
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.setAttribute("data-tc-remove-media", "true");
    removeBtn.setAttribute(
      "aria-label",
      options.isTelugu ? "మీడియాను తొలగించండి" : "Remove media"
    );
    removeBtn.title = options.isTelugu ? "తొలగించండి" : "Remove media";
    removeBtn.className =
      "absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-black/15 bg-black/75 text-white shadow-sm transition-opacity hover:bg-[#C8102E] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100";

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const l1 = document.createElementNS(svgNS, "path");
    l1.setAttribute("d", "M18 6 6 18");
    const l2 = document.createElementNS(svgNS, "path");
    l2.setAttribute("d", "m6 6 12 12");
    svg.appendChild(l1);
    svg.appendChild(l2);
    removeBtn.appendChild(svg);
    figure.appendChild(removeBtn);
  }

  if (media.type === "video") {
    const youtubeThumb = media.youtubeEmbedUrl
      ? getYouTubeThumbnailUrl(media.url, "hqdefault")
      : null;

    if (media.youtubeEmbedUrl) {
      const card = document.createElement("div");
      card.className = "relative flex aspect-video max-h-[300px] w-full items-center justify-center bg-[#121212] overflow-hidden";

      if (youtubeThumb) {
        const thumbImg = document.createElement("img");
        thumbImg.src = youtubeThumb;
        thumbImg.alt = media.caption || "YouTube video thumbnail";
        thumbImg.draggable = false;
        thumbImg.className = "h-full w-full object-cover opacity-85";
        card.appendChild(thumbImg);
      }

      const overlay = document.createElement("div");
      overlay.className =
        "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/30 px-4 text-center";

      const playBadge = document.createElement("div");
      playBadge.className =
        "flex h-12 w-12 items-center justify-center rounded-full bg-[#C8102E] text-white shadow-md";
      const svgNS = "http://www.w3.org/2000/svg";
      const playSvg = document.createElementNS(svgNS, "svg");
      playSvg.setAttribute("viewBox", "0 0 24 24");
      playSvg.setAttribute("width", "22");
      playSvg.setAttribute("height", "22");
      playSvg.setAttribute("fill", "currentColor");
      playSvg.setAttribute("aria-hidden", "true");
      const poly = document.createElementNS(svgNS, "polygon");
      poly.setAttribute("points", "6 4 20 12 6 20 6 4");
      playSvg.appendChild(poly);
      playBadge.appendChild(playSvg);

      const label = document.createElement("span");
      label.className =
        "rounded bg-black/75 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white";
      label.textContent = "YouTube Video";

      overlay.appendChild(playBadge);
      overlay.appendChild(label);
      card.appendChild(overlay);
      figure.appendChild(card);
    } else {
      const videoWrap = document.createElement("div");
      videoWrap.className = "aspect-video max-h-[300px] w-full bg-black";
      const video = document.createElement("video");
      video.controls = true;
      video.preload = "metadata";
      video.playsInline = true;
      const poster = getCloudinaryVideoPosterUrl(media.url);
      if (poster) {
        video.poster = poster;
      }
      video.src = media.url;
      video.className = "h-full w-full object-contain";
      videoWrap.appendChild(video);
      figure.appendChild(videoWrap);
    }
  } else {
    const img = document.createElement("img");
    img.src = media.url;
    img.alt = media.caption || "Article image";
    img.draggable = false;
    img.className =
      "mx-auto block max-h-[340px] w-full bg-[#F8F9FA] object-contain";
    figure.appendChild(img);
  }

  if (media.caption) {
    const figcaption = document.createElement("figcaption");
    figcaption.className =
      "border-t border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600";
    figcaption.textContent = media.caption;
    figure.appendChild(figcaption);
  }

  return figure;
}

function appendTextWithLineBreaks(parent: HTMLElement, text: string) {
  if (!text.includes("\n")) {
    if (text) {
      parent.appendChild(document.createTextNode(text));
    }
    return;
  }

  const parts = text.split("\n");
  parts.forEach((part, index) => {
    if (part) {
      parent.appendChild(document.createTextNode(part));
    }
    if (index < parts.length - 1) {
      parent.appendChild(document.createElement("br"));
    }
  });
}

function appendInlineTokensToElement(
  parent: HTMLElement,
  text: string,
  depth = 0
) {
  if (!text) return;
  if (depth >= 4) {
    appendTextWithLineBreaks(parent, text);
    return;
  }

  const regex = new RegExp(INLINE_TOKEN_RE.source, "gi");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      appendTextWithLineBreaks(parent, text.slice(lastIndex, match.index));
    }

    const token = match[0];

    if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeInlineMediaUrl(linkMatch[2])) {
        const anchor = document.createElement("a");
        anchor.href = linkMatch[2].trim();
        anchor.textContent = linkMatch[1];
        parent.appendChild(anchor);
      } else {
        appendTextWithLineBreaks(parent, linkMatch ? linkMatch[1] : token);
      }
    } else if (/^<span\s+/i.test(token)) {
      const spanMatch =
        /^<span\s+color=["']?(#[0-9a-fA-F]{6})["']?\s*>([\s\S]+)<\/span>$/i.exec(
          token
        );
      const hex = spanMatch ? validateSafeHexColor(spanMatch[1]) : null;
      if (spanMatch && hex) {
        const span = document.createElement("span");
        span.setAttribute("data-tc-color", hex);
        span.style.color = hex;
        appendInlineTokensToElement(span, spanMatch[2], depth + 1);
        parent.appendChild(span);
      } else {
        appendInlineTokensToElement(
          parent,
          spanMatch ? spanMatch[2] : token,
          depth + 1
        );
      }
    } else if (/^<u>[\s\S]+<\/u>$/i.test(token)) {
      const u = document.createElement("u");
      appendInlineTokensToElement(u, token.slice(3, -4), depth + 1);
      parent.appendChild(u);
    } else if (/^<mark(?:\s|>)/i.test(token)) {
      const markMatch =
        /^<mark(?:\s+color=["']?(#[0-9a-fA-F]{6})["']?)?\s*>([\s\S]+)<\/mark>$/i.exec(
          token
        );
      if (markMatch) {
        const mark = document.createElement("mark");
        const hex = validateSafeHexColor(markMatch[1]);
        if (hex) {
          mark.setAttribute("data-tc-highlight", hex);
          mark.style.backgroundColor = hex;
        } else {
          mark.setAttribute("data-tc-highlight", "default");
        }
        appendInlineTokensToElement(mark, markMatch[2], depth + 1);
        parent.appendChild(mark);
      } else {
        appendTextWithLineBreaks(parent, token);
      }
    } else if (/^<strong>[\s\S]+<\/strong>$/i.test(token)) {
      const strong = document.createElement("strong");
      appendInlineTokensToElement(strong, token.slice(8, -9), depth + 1);
      parent.appendChild(strong);
    } else if (/^<em>[\s\S]+<\/em>$/i.test(token)) {
      const em = document.createElement("em");
      appendInlineTokensToElement(em, token.slice(4, -5), depth + 1);
      parent.appendChild(em);
    } else if (
      token.startsWith("***") &&
      token.endsWith("***") &&
      token.length > 6
    ) {
      const strong = document.createElement("strong");
      const em = document.createElement("em");
      appendInlineTokensToElement(em, token.slice(3, -3), depth + 1);
      strong.appendChild(em);
      parent.appendChild(strong);
    } else if (
      token.startsWith("**") &&
      token.endsWith("**") &&
      token.length > 4
    ) {
      const strong = document.createElement("strong");
      appendInlineTokensToElement(strong, token.slice(2, -2), depth + 1);
      parent.appendChild(strong);
    } else if (
      token.startsWith("*") &&
      token.endsWith("*") &&
      token.length > 2
    ) {
      const em = document.createElement("em");
      appendInlineTokensToElement(em, token.slice(1, -1), depth + 1);
      parent.appendChild(em);
    } else {
      appendTextWithLineBreaks(parent, token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    appendTextWithLineBreaks(parent, text.slice(lastIndex));
  }
}

function ensureEditableBlockContent(el: HTMLElement) {
  const hasVisibleContent =
    (el.textContent?.replace(/\u200B/g, "").length ?? 0) > 0 ||
    el.querySelector("br") !== null;
  if (!hasVisibleContent) {
    el.appendChild(document.createElement("br"));
  }
}

/**
 * Build a sanitized WYSIWYG DOM fragment from stored Markdown + inline safe tags.
 * Never assigns raw innerHTML; builds all nodes programmatically to prevent XSS.
 */
export function buildEditorFragmentFromMarkdown(
  markdown: string,
  options: WysiwygEditorContextOptions
): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const blocks = parseRichArticleBlocks(markdown);

  if (blocks.length === 0) {
    const p = document.createElement("p");
    p.appendChild(document.createElement("br"));
    fragment.appendChild(p);
    return fragment;
  }

  for (const block of blocks) {
    if (block.type === "hr") {
      fragment.appendChild(document.createElement("hr"));
    } else if (block.type === "media") {
      fragment.appendChild(createMediaCardElement(block.media, options));
    } else if (block.type === "heading") {
      const h = document.createElement(block.level === 2 ? "h2" : "h3");
      appendInlineTokensToElement(h, block.text);
      ensureEditableBlockContent(h);
      fragment.appendChild(h);
    } else if (block.type === "blockquote") {
      const bq = document.createElement("blockquote");
      for (const line of block.lines) {
        const p = document.createElement("p");
        appendInlineTokensToElement(p, line);
        ensureEditableBlockContent(p);
        bq.appendChild(p);
      }
      if (bq.childNodes.length === 0) {
        const p = document.createElement("p");
        p.appendChild(document.createElement("br"));
        bq.appendChild(p);
      }
      fragment.appendChild(bq);
    } else if (block.type === "ul" || block.type === "ol") {
      const list = document.createElement(block.type);
      for (const item of block.items) {
        const li = document.createElement("li");
        appendInlineTokensToElement(li, item);
        ensureEditableBlockContent(li);
        list.appendChild(li);
      }
      if (list.childNodes.length > 0) {
        fragment.appendChild(list);
      }
    } else {
      const p = document.createElement("p");
      appendInlineTokensToElement(p, block.text);
      ensureEditableBlockContent(p);
      fragment.appendChild(p);
    }
  }

  return fragment;
}

function deriveElementStyle(
  el: HTMLElement,
  parentStyle: InlineRunStyle
): InlineRunStyle {
  const tag = el.tagName.toUpperCase();
  const next: InlineRunStyle = { ...parentStyle };

  const weight = el.style?.fontWeight?.toLowerCase() ?? "";
  if (tag === "STRONG" || tag === "B") {
    if (weight !== "normal" && weight !== "400" && weight !== "300") {
      next.bold = true;
    }
  } else if (
    weight === "bold" ||
    weight === "bolder" ||
    (/^\d+$/.test(weight) && Number(weight) >= 600)
  ) {
    next.bold = true;
  }

  const fontStyle = el.style?.fontStyle?.toLowerCase() ?? "";
  if (tag === "EM" || tag === "I") {
    if (fontStyle !== "normal") {
      next.italic = true;
    }
  } else if (fontStyle === "italic" || fontStyle === "oblique") {
    next.italic = true;
  }

  const textDec =
    (el.style?.textDecorationLine || el.style?.textDecoration || "").toLowerCase();
  if (tag === "U") {
    if (!textDec.includes("none")) {
      next.underline = true;
    }
  } else if (textDec.includes("underline")) {
    next.underline = true;
  }

  if (tag === "A") {
    const href = el.getAttribute("href");
    if (href && isSafeInlineMediaUrl(href)) {
      next.linkHref = href.trim();
    }
  }

  const explicitColor = el.getAttribute("data-tc-color");
  if (explicitColor) {
    const valid = validateSafeHexColor(explicitColor);
    if (valid) next.color = valid;
  } else {
    const fontColor = tag === "FONT" ? el.getAttribute("color") : null;
    const rawColor = fontColor || el.style?.color;
    if (rawColor) {
      const normalized = normalizeCssColorToHex(rawColor, {
        ignoreDefaultInk: true,
      });
      if (normalized) {
        next.color = normalized;
      } else if (
        rawColor.trim().toLowerCase() === "#121212" ||
        rawColor.trim().toLowerCase() === "rgb(18, 18, 18)" ||
        rawColor.trim().toLowerCase() === "#000000" ||
        rawColor.trim().toLowerCase() === "rgb(0, 0, 0)"
      ) {
        next.color = null;
      }
    }
  }

  if (tag === "MARK") {
    const markAttr =
      el.getAttribute("data-tc-highlight") || el.getAttribute("color");
    if (markAttr === "default") {
      next.highlight = "default";
    } else if (markAttr) {
      const valid = validateSafeHexColor(markAttr);
      next.highlight = valid === "#fde68a" ? "default" : valid ?? "default";
    } else if (el.style?.backgroundColor) {
      const bg = normalizeCssColorToHex(el.style.backgroundColor, {
        ignoreDefaultBg: true,
      });
      next.highlight = !bg || bg === "#fde68a" ? "default" : bg;
    } else {
      next.highlight = "default";
    }
  } else if (el.style?.backgroundColor) {
    const bgRaw = el.style.backgroundColor.trim().toLowerCase();
    if (bgRaw === "transparent" || bgRaw === "rgba(0, 0, 0, 0)") {
      next.highlight = null;
    } else {
      const bgHex = normalizeCssColorToHex(bgRaw, { ignoreDefaultBg: true });
      if (bgHex) {
        next.highlight = bgHex === "#fde68a" ? "default" : bgHex;
      }
    }
  }

  return next;
}

function collectInlineRuns(
  nodes: Node[],
  currentStyle: InlineRunStyle,
  out: InlineRun[]
) {
  for (const node of nodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const raw = (node.nodeValue ?? "").replace(/\u200B/g, "").replace(/\u00A0/g, " ");
      if (raw) {
        out.push({ text: raw, style: currentStyle });
      }
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (
      el.getAttribute("data-tc-remove-media") === "true" ||
      el.getAttribute("data-tc-media") === "true"
    ) {
      continue;
    }

    if (tag === "BR") {
      out.push({ text: "\n", style: currentStyle });
      continue;
    }

    const nextStyle = deriveElementStyle(el, currentStyle);
    collectInlineRuns(Array.from(el.childNodes), nextStyle, out);
  }
}

function coalesceRuns(runs: InlineRun[]): InlineRun[] {
  const merged: InlineRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && stylesEqual(prev.style, run.style)) {
      prev.text += run.text;
    } else {
      merged.push({ text: run.text, style: run.style });
    }
  }
  return merged;
}

function formatRunText(
  run: InlineRun,
  previousEndedWithAsterisk: boolean
): { rendered: string; endedWithAsterisk: boolean } {
  const { style, text } = run;
  const hasFormatting =
    style.bold ||
    style.italic ||
    style.underline ||
    style.color !== null ||
    style.highlight !== null ||
    style.linkHref !== null;

  if (!hasFormatting) {
    return {
      rendered: text,
      endedWithAsterisk: text.endsWith("*"),
    };
  }

  const leadingMatch = /^(\s*)/.exec(text);
  const trailingMatch = /(\s*)$/.exec(text);
  const leadingWs = leadingMatch ? leadingMatch[1] : "";
  const trailingWs = trailingMatch ? trailingMatch[1] : "";
  const coreStart = leadingWs.length;
  const coreEnd = text.length - trailingWs.length;

  if (coreEnd <= coreStart) {
    return { rendered: text, endedWithAsterisk: false };
  }

  let core = text.slice(coreStart, coreEnd);

  if (style.linkHref) {
    const safeLabel = core.replace(/\[/g, "(").replace(/\]/g, ")");
    core = `[${safeLabel}](${style.linkHref})`;
  }

  let usedAsteriskDelimiter = false;
  if (style.bold || style.italic) {
    const safeForMarkdownStars =
      !core.includes("*") &&
      !core.includes("\n") &&
      !previousEndedWithAsterisk;

    if (safeForMarkdownStars) {
      if (style.bold && style.italic) {
        core = `***${core}***`;
      } else if (style.bold) {
        core = `**${core}**`;
      } else {
        core = `*${core}*`;
      }
      usedAsteriskDelimiter = true;
    } else {
      if (style.italic) core = `<em>${core}</em>`;
      if (style.bold) core = `<strong>${core}</strong>`;
    }
  }

  if (style.underline) {
    core = `<u>${core}</u>`;
    usedAsteriskDelimiter = false;
  }

  if (style.color) {
    core = `<span color="${style.color}">${core}</span>`;
    usedAsteriskDelimiter = false;
  }

  if (style.highlight) {
    core =
      style.highlight === "default"
        ? `<mark>${core}</mark>`
        : `<mark color="${style.highlight}">${core}</mark>`;
    usedAsteriskDelimiter = false;
  }

  const rendered = `${leadingWs}${core}${trailingWs}`;
  return {
    rendered,
    endedWithAsterisk:
      trailingWs.length === 0 && (usedAsteriskDelimiter || rendered.endsWith("*")),
  };
}

function serializeInlineChildNodes(
  nodes: Node[],
  options?: { singleLine?: boolean }
): string {
  const rawRuns: InlineRun[] = [];
  collectInlineRuns(nodes, EMPTY_STYLE, rawRuns);
  const runs = coalesceRuns(rawRuns);

  let result = "";
  let prevEndedWithStar = false;
  for (const run of runs) {
    const formatted = formatRunText(run, prevEndedWithStar);
    result += formatted.rendered;
    prevEndedWithStar = formatted.endedWithAsterisk;
  }

  // Strip browser sentinel trailing newlines inside a block
  result = result.replace(/\n+$/, "");

  if (options?.singleLine) {
    result = result.replace(/\n+/g, " ");
  }

  return result;
}

function serializeListElement(listEl: HTMLElement, ordered: boolean): string[] {
  const lines: string[] = [];
  let counter = 1;

  for (const child of Array.from(listEl.children)) {
    const tag = child.tagName.toUpperCase();
    if (tag === "LI") {
      // Collect inline nodes + handle any nested sublists by flattening
      const inlineNodes: Node[] = [];
      const nestedLists: HTMLElement[] = [];
      for (const liChild of Array.from(child.childNodes)) {
        if (
          liChild.nodeType === Node.ELEMENT_NODE &&
          ((liChild as HTMLElement).tagName.toUpperCase() === "UL" ||
            (liChild as HTMLElement).tagName.toUpperCase() === "OL")
        ) {
          nestedLists.push(liChild as HTMLElement);
        } else {
          inlineNodes.push(liChild);
        }
      }

      const itemText = serializeInlineChildNodes(inlineNodes, {
        singleLine: true,
      }).trim();
      if (itemText) {
        lines.push(ordered ? `${counter}. ${itemText}` : `- ${itemText}`);
        counter += 1;
      }

      for (const nested of nestedLists) {
        const nestedLines = serializeListElement(
          nested,
          nested.tagName.toUpperCase() === "OL"
        );
        lines.push(...nestedLines);
      }
    } else if (tag === "UL" || tag === "OL") {
      lines.push(...serializeListElement(child as HTMLElement, tag === "OL"));
    }
  }

  return lines;
}

function serializeBlockquoteElement(bq: HTMLElement): string | null {
  const quoteLines: string[] = [];
  let inlineBuffer: Node[] = [];

  const flushInlineBuffer = () => {
    if (inlineBuffer.length === 0) return;
    const text = serializeInlineChildNodes(inlineBuffer);
    inlineBuffer = [];
    for (const line of text.split("\n")) {
      const clean = line.trim();
      if (clean) quoteLines.push(`> ${clean}`);
    }
  };

  for (const child of Array.from(bq.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement;
      const tag = el.tagName.toUpperCase();
      if (tag === "P" || tag === "DIV" || tag === "H2" || tag === "H3") {
        flushInlineBuffer();
        const text = serializeInlineChildNodes(Array.from(el.childNodes));
        for (const line of text.split("\n")) {
          const clean = line.trim();
          if (clean) quoteLines.push(`> ${clean}`);
        }
        continue;
      }
    }
    inlineBuffer.push(child);
  }
  flushInlineBuffer();

  return quoteLines.length > 0 ? quoteLines.join("\n") : null;
}

/**
 * Serialize the live contentEditable DOM back into clean Markdown + safe inline tags
 * compatible with ArticleBodyRenderer and estimateReadingTimeMinutes.
 */
export function serializeEditorDomToMarkdown(root: HTMLElement): string {
  const blocks: string[] = [];
  let bareInlineBuffer: Node[] = [];

  const flushBareInline = () => {
    if (bareInlineBuffer.length === 0) return;
    const text = serializeInlineChildNodes(bareInlineBuffer).trim();
    bareInlineBuffer = [];
    if (text) {
      blocks.push(text);
    }
  };

  for (const node of Array.from(root.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      bareInlineBuffer.push(node);
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (el.getAttribute("data-tc-media") === "true") {
      flushBareInline();
      const url = el.getAttribute("data-url") ?? "";
      const kind = el.getAttribute("data-kind") === "video" ? "video" : "image";
      const caption = el.getAttribute("data-caption") ?? "";
      if (isSafeInlineMediaUrl(url)) {
        blocks.push(formatInlineMediaToken({ url, kind, caption }));
      }
      continue;
    }

    if (tag === "HR") {
      flushBareInline();
      blocks.push("---");
      continue;
    }

    if (tag === "H1" || tag === "H2") {
      flushBareInline();
      const text = serializeInlineChildNodes(Array.from(el.childNodes), {
        singleLine: true,
      }).trim();
      if (text) blocks.push(`## ${text}`);
      continue;
    }

    if (tag === "H3" || tag === "H4" || tag === "H5" || tag === "H6") {
      flushBareInline();
      const text = serializeInlineChildNodes(Array.from(el.childNodes), {
        singleLine: true,
      }).trim();
      if (text) blocks.push(`### ${text}`);
      continue;
    }

    if (tag === "BLOCKQUOTE") {
      flushBareInline();
      const quote = serializeBlockquoteElement(el);
      if (quote) blocks.push(quote);
      continue;
    }

    if (tag === "UL" || tag === "OL") {
      flushBareInline();
      const lines = serializeListElement(el, tag === "OL");
      if (lines.length > 0) blocks.push(lines.join("\n"));
      continue;
    }

    if (tag === "P" || tag === "DIV" || tag === "PRE" || tag === "SECTION" || tag === "ARTICLE") {
      flushBareInline();
      // If a wrapper div contains block children (e.g. from pasting), recurse
      const hasNestedBlock = Array.from(el.children).some((child) =>
        BLOCK_TAGS.has(child.tagName.toUpperCase())
      );
      if (hasNestedBlock && tag === "DIV") {
        const innerSerialized = serializeEditorDomToMarkdown(el);
        if (innerSerialized) blocks.push(innerSerialized);
      } else {
        const text = serializeInlineChildNodes(Array.from(el.childNodes))
          .split("\n")
          .map((line) => line.replace(/[ \t]+$/g, ""))
          .join("\n")
          .trim();
        if (text) blocks.push(text);
      }
      continue;
    }

    bareInlineBuffer.push(node);
  }

  flushBareInline();
  return blocks.join("\n\n");
}

function appendSanitizedInlineRuns(
  parent: HTMLElement,
  nodes: Node[],
  currentStyle: InlineRunStyle
) {
  const runs: InlineRun[] = [];
  collectInlineRuns(nodes, currentStyle, runs);
  const merged = coalesceRuns(runs);

  for (const run of merged) {
    let target: Node = document.createTextNode(run.text);

    // Build clean minimal DOM wrappers around text with line breaks
    if (run.text.includes("\n") || run.style.linkHref || run.style.bold || run.style.italic || run.style.underline || run.style.color || run.style.highlight) {
      const container = document.createDocumentFragment();
      const parts = run.text.split("\n");
      parts.forEach((part, idx) => {
        if (part) container.appendChild(document.createTextNode(part));
        if (idx < parts.length - 1) {
          container.appendChild(document.createElement("br"));
        }
      });

      let wrapped: Node = container;
      const wrapIn = (tagName: string, setup?: (el: HTMLElement) => void) => {
        const el = document.createElement(tagName);
        if (setup) setup(el);
        el.appendChild(wrapped);
        wrapped = el;
      };

      if (run.style.linkHref) {
        wrapIn("a", (a) => a.setAttribute("href", run.style.linkHref!));
      }
      if (run.style.italic) {
        wrapIn("em");
      }
      if (run.style.bold) {
        wrapIn("strong");
      }
      if (run.style.underline) {
        wrapIn("u");
      }
      if (run.style.color) {
        wrapIn("span", (span) => {
          span.setAttribute("data-tc-color", run.style.color!);
          span.style.color = run.style.color!;
        });
      }
      if (run.style.highlight) {
        wrapIn("mark", (mark) => {
          mark.setAttribute("data-tc-highlight", run.style.highlight!);
          if (run.style.highlight !== "default") {
            mark.style.backgroundColor = run.style.highlight!;
          }
        });
      }

      target = wrapped;
    }

    parent.appendChild(target);
  }
}

function sanitizeNodeListToFragment(
  nodes: Node[],
  options: WysiwygEditorContextOptions
): DocumentFragment {
  const frag = document.createDocumentFragment();
  let inlineBuffer: Node[] = [];

  const flushInline = () => {
    if (inlineBuffer.length === 0) return;
    const p = document.createElement("p");
    appendSanitizedInlineRuns(p, inlineBuffer, EMPTY_STYLE);
    inlineBuffer = [];
    if (p.textContent?.trim() || p.querySelector("br")) {
      frag.appendChild(p);
    }
  };

  for (const node of nodes) {
    if (node.nodeType === Node.COMMENT_NODE) {
      continue;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      inlineBuffer.push(node);
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (STRIP_TAGS_FOR_PASTE.has(tag)) {
      continue;
    }

    if (tag === "IMG") {
      const src = el.getAttribute("src")?.trim() ?? "";
      const width = Number(el.getAttribute("width") ?? "0");
      const height = Number(el.getAttribute("height") ?? "0");
      const isTinyPixel =
        (width > 0 && width <= 3) || (height > 0 && height <= 3);
      if (isSafeInlineMediaUrl(src) && !isTinyPixel) {
        flushInline();
        const alt = (el.getAttribute("alt") ?? "").trim();
        const youtubeEmbedUrl = getYouTubeEmbedUrl(src);
        const isVid = Boolean(youtubeEmbedUrl) || isVideoMediaUrl(src);
        frag.appendChild(
          createMediaCardElement(
            isVid
              ? { type: "video", url: src, caption: alt, youtubeEmbedUrl }
              : { type: "image", url: src, caption: alt },
            options
          )
        );
      }
      continue;
    }

    if (tag === "HR") {
      flushInline();
      frag.appendChild(document.createElement("hr"));
      continue;
    }

    if (tag === "H1" || tag === "H2") {
      flushInline();
      const h2 = document.createElement("h2");
      appendSanitizedInlineRuns(h2, Array.from(el.childNodes), EMPTY_STYLE);
      if (h2.textContent?.trim()) frag.appendChild(h2);
      continue;
    }

    if (tag === "H3" || tag === "H4" || tag === "H5" || tag === "H6") {
      flushInline();
      const h3 = document.createElement("h3");
      appendSanitizedInlineRuns(h3, Array.from(el.childNodes), EMPTY_STYLE);
      if (h3.textContent?.trim()) frag.appendChild(h3);
      continue;
    }

    if (tag === "BLOCKQUOTE") {
      flushInline();
      const bq = document.createElement("blockquote");
      const inner = sanitizeNodeListToFragment(
        Array.from(el.childNodes),
        options
      );
      bq.appendChild(inner);
      if (bq.textContent?.trim()) frag.appendChild(bq);
      continue;
    }

    if (tag === "UL" || tag === "OL") {
      flushInline();
      const list = document.createElement(tag.toLowerCase());
      for (const child of Array.from(el.children)) {
        const childTag = child.tagName.toUpperCase();
        if (childTag === "LI") {
          const li = document.createElement("li");
          // Unwrap <p>/<div> inside <li> (common in Google Docs / Word pastes)
          appendSanitizedInlineRuns(li, Array.from(child.childNodes), EMPTY_STYLE);
          if (li.textContent?.trim()) list.appendChild(li);
        } else if (childTag === "UL" || childTag === "OL") {
          const nested = sanitizeNodeListToFragment([child], options);
          list.appendChild(nested);
        }
      }
      if (list.childNodes.length > 0) frag.appendChild(list);
      continue;
    }

    if (BLOCK_TAGS.has(tag)) {
      flushInline();
      const hasBlockChildren = Array.from(el.children).some((child) =>
        BLOCK_TAGS.has(child.tagName.toUpperCase())
      );
      if (hasBlockChildren) {
        frag.appendChild(
          sanitizeNodeListToFragment(Array.from(el.childNodes), options)
        );
      } else {
        const p = document.createElement("p");
        appendSanitizedInlineRuns(p, Array.from(el.childNodes), EMPTY_STYLE);
        if (p.textContent?.trim()) frag.appendChild(p);
      }
      continue;
    }

    // Inline element (may wrap an <img> or block in rare pasted HTML)
    const containsBlockOrImg = el.querySelector(
      "p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,hr,img"
    );
    if (containsBlockOrImg) {
      flushInline();
      frag.appendChild(
        sanitizeNodeListToFragment(Array.from(el.childNodes), options)
      );
    } else {
      inlineBuffer.push(el);
    }
  }

  flushInline();
  return frag;
}

/**
 * Sanitize pasted HTML from Microsoft Word, Google Docs, WhatsApp, or browsers.
 * Strips unsafe tags, scripts, classes, and external CSS while preserving editorial formatting.
 */
export function sanitizePastedHtmlToFragment(
  html: string,
  options: WysiwygEditorContextOptions
): DocumentFragment {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return sanitizeNodeListToFragment(Array.from(doc.body.childNodes), options);
}

/**
 * Convert pasted plain text into sanitized WYSIWYG DOM nodes.
 * Recognizes Markdown blocks/formatting if present; otherwise preserves paragraphs cleanly.
 */
export function sanitizePlainTextPasteToFragment(
  plain: string,
  options: WysiwygEditorContextOptions
): DocumentFragment {
  const normalized = plain.replace(/\r\n/g, "\n");
  const trimmed = normalized.trim();
  const frag = document.createDocumentFragment();

  if (!trimmed) {
    return frag;
  }

  const lines = normalized.split("\n");
  const hasBlockMarkdown = lines.some((line) => {
    const t = line.trim();
    return (
      t.startsWith("## ") ||
      t.startsWith("### ") ||
      t.startsWith("# ") ||
      t.startsWith(">") ||
      /^[-*•]\s+/.test(t) ||
      /^\d+\.\s+/.test(t) ||
      /^([-*_])\1{2,}$/.test(t) ||
      parseInlineMediaLine(t) !== null
    );
  });

  const hasInlineMarkdownOrTags =
    /\*\*[^\n]+\*\*|<span\s+color=|<mark(?:\s|>)|<u>[\s\S]+<\/u>|\[[^\]]+\]\([^)]+\)/i.test(
      normalized
    );

  if (hasBlockMarkdown) {
    return buildEditorFragmentFromMarkdown(normalized, options);
  }

  if (!normalized.includes("\n")) {
    const holder = document.createElement("span");
    if (hasInlineMarkdownOrTags) {
      appendInlineTokensToElement(holder, normalized);
    } else {
      holder.appendChild(document.createTextNode(normalized));
    }
    while (holder.firstChild) {
      frag.appendChild(holder.firstChild);
    }
    return frag;
  }

  const paragraphs = normalized.split(/\n{2,}/);
  for (const para of paragraphs) {
    const cleanPara = para.replace(/^\n+|\n+$/g, "");
    if (!cleanPara.trim()) continue;
    const p = document.createElement("p");
    if (hasInlineMarkdownOrTags) {
      appendInlineTokensToElement(p, cleanPara);
    } else {
      appendTextWithLineBreaks(p, cleanPara);
    }
    frag.appendChild(p);
  }

  return frag;
}
