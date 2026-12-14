"use client";

import {
  Bold,
  ChevronDown,
  Eye,
  Film,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Images,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Pencil,
  Quote,
  Underline,
  Upload,
  X,
} from "lucide-react";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type Ref,
} from "react";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import {
  formatInlineMediaToken,
  isSafeInlineMediaUrl,
} from "@/lib/utils/article-media";
import { cn } from "@/lib/utils/cn";
import { isVideoMediaUrl } from "@/lib/utils/media";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export interface RichEditorGalleryItem {
  id: string;
  url: string;
  fileName: string;
}

export interface RichArticleEditorHandle {
  insertMedia: (options: {
    url: string;
    kind: "image" | "video";
    caption?: string;
  }) => void;
}

export interface RichArticleEditorProps {
  ref?: Ref<RichArticleEditorHandle>;
  id?: string;
  name?: string;
  lang: "te" | "en";
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
  textareaClassName?: string;
  previewTitle?: string;
  previewSummary?: string;
  galleryItems?: RichEditorGalleryItem[];
  onMediaUploaded?: (item: RichEditorGalleryItem) => void;
  onEditorFocus?: () => void;
}

type CaseMode = "upper" | "title" | "lower";
type LineFormatKind = "h2" | "h3" | "ul" | "ol" | "quote";
type MediaTab = "upload" | "url" | "gallery";
type UrlMediaKind = "auto" | "image" | "video";

const NEWSROOM_TEXT_COLORS: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Crimson Red", hex: "#dc2626" },
  { label: "Deep Maroon", hex: "#881337" },
  { label: "Navy Blue", hex: "#1e3a8a" },
  { label: "Royal Blue", hex: "#2563eb" },
  { label: "Emerald Green", hex: "#059669" },
  { label: "Saffron / Orange", hex: "#d97706" },
  { label: "Purple", hex: "#7c3aed" },
  { label: "Slate Gray", hex: "#4b5563" },
];

const NEWSROOM_HIGHLIGHT_COLORS: ReadonlyArray<{
  label: string;
  hex: string | null;
  swatch: string;
}> = [
  { label: "Classic Yellow", hex: null, swatch: "#fde68a" },
  { label: "Soft Crimson", hex: "#fee2e2", swatch: "#fee2e2" },
  { label: "Mint Green", hex: "#d1fae5", swatch: "#d1fae5" },
  { label: "Sky Blue", hex: "#dbeafe", swatch: "#dbeafe" },
  { label: "Soft Lavender", hex: "#ede9fe", swatch: "#ede9fe" },
];

const SPAN_COLOR_OPEN_RE = /^<span\s+color=["']?#[0-9a-fA-F]{6}["']?\s*>$/i;
const SPAN_COLOR_WRAPPER_GLOBAL_RE =
  /<span\s+color=["']?#[0-9a-fA-F]{6}["']?\s*>|<\/span>/gi;
const MARK_COLOR_WRAPPER_GLOBAL_RE =
  /<mark(?:\s+color=["']?#[0-9a-fA-F]{6}["']?)?\s*>|<\/mark>/gi;

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(
      /(^|[\s\-/(\["'“‘])([a-z])/g,
      (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`
    );
}

function hasSurroundingWrapper(
  value: string,
  start: number,
  end: number,
  prefix: string,
  suffix: string
): boolean {
  if (start < prefix.length || end + suffix.length > value.length) {
    return false;
  }
  const before = value.slice(start - prefix.length, start);
  const after = value.slice(end, end + suffix.length);
  if (before !== prefix || after !== suffix) {
    return false;
  }

  // Guard against mistaking **bold** markers for *italic*
  if (prefix === "*" && suffix === "*") {
    const beforeTwo = value.slice(Math.max(0, start - 2), start);
    const afterTwo = value.slice(end, end + 2);
    const beforeThree = value.slice(Math.max(0, start - 3), start);
    const afterThree = value.slice(end, end + 3);
    const isBoldOnly =
      (beforeTwo === "**" && beforeThree !== "***") ||
      (afterTwo === "**" && afterThree !== "***");
    if (isBoldOnly) {
      return false;
    }
  }

  return true;
}

function isInnerWrapped(
  core: string,
  prefix: string,
  suffix: string
): boolean {
  if (core.length <= prefix.length + suffix.length) {
    return false;
  }
  if (!core.startsWith(prefix) || !core.endsWith(suffix)) {
    return false;
  }
  if (prefix === "*" && suffix === "*") {
    return !core.startsWith("**") || core.startsWith("***");
  }
  return true;
}

/**
 * Editorial rich-text toolbar + markdown/inline-HTML textarea editor with inline media insertion and live newsroom preview.
 * Stores clean Markdown + safe inline tags (<u>, <mark>) compatible with ArticleBodyRenderer.
 */
export function RichArticleEditor({
  ref,
  id,
  name,
  lang,
  value,
  onChange,
  disabled = false,
  required = false,
  rows = 12,
  placeholder,
  className,
  textareaClassName,
  previewTitle,
  previewSummary,
  galleryItems = [],
  onMediaUploaded,
  onEditorFocus,
}: RichArticleEditorProps) {
  const isTelugu = lang === "te";
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const toolbarPopoverRef = useRef<HTMLDivElement | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSelectionRef = useRef<{ start: number; end: number } | null>(null);

  const [viewMode, setViewMode] = useState<"write" | "preview">("write");
  const [statusHint, setStatusHint] = useState<string | null>(null);

  const [textColorOpen, setTextColorOpen] = useState(false);
  const [activeTextColor, setActiveTextColor] = useState<string>("#dc2626");
  const [highlightMenuOpen, setHighlightMenuOpen] = useState(false);

  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaTab, setMediaTab] = useState<MediaTab>("upload");
  const [mediaCaption, setMediaCaption] = useState("");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [urlKind, setUrlKind] = useState<UrlMediaKind>("auto");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) {
        clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!textColorOpen && !highlightMenuOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        toolbarPopoverRef.current &&
        !toolbarPopoverRef.current.contains(event.target as Node)
      ) {
        setTextColorOpen(false);
        setHighlightMenuOpen(false);
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setTextColorOpen(false);
        setHighlightMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [textColorOpen, highlightMenuOpen]);

  function syncSelectionFromDom() {
    const el = textareaRef.current;
    if (!el) return;
    lastSelectionRef.current = {
      start: el.selectionStart ?? value.length,
      end: el.selectionEnd ?? value.length,
    };
  }

  function showHint(message: string) {
    setStatusHint(message);
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = setTimeout(() => {
      setStatusHint(null);
    }, 2400);
  }

  function commitValueAndSelection(
    nextValue: string,
    nextStart: number,
    nextEnd: number,
    prevScrollTop: number
  ) {
    lastSelectionRef.current = { start: nextStart, end: nextEnd };
    onChange(nextValue);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
      el.scrollTop = prevScrollTop;
    });
  }

  function insertMediaAtCursor(options: {
    url: string;
    kind: "image" | "video";
    caption?: string;
  }) {
    if (disabled) return;
    const token = formatInlineMediaToken(options);
    const el = textareaRef.current;
    const pos = lastSelectionRef.current ?? {
      start: el?.selectionStart ?? value.length,
      end: el?.selectionEnd ?? value.length,
    };
    const start = Math.min(pos.start, value.length);
    const end = Math.min(pos.end, value.length);
    const scrollTop = el?.scrollTop ?? 0;

    const before = value.slice(0, start);
    const after = value.slice(end);

    const prefixPad =
      before.length === 0
        ? ""
        : before.endsWith("\n\n")
          ? ""
          : before.endsWith("\n")
            ? "\n"
            : "\n\n";
    const suffixPad = after.startsWith("\n\n")
      ? ""
      : after.startsWith("\n")
        ? "\n"
        : "\n\n";

    const inserted = `${prefixPad}${token}${suffixPad}`;
    const nextValue = before + inserted + after;
    const nextCursor = before.length + inserted.length;

    setViewMode("write");
    setMediaOpen(false);
    setMediaError(null);
    setMediaCaption("");
    setMediaUrlInput("");
    setUrlKind("auto");
    commitValueAndSelection(nextValue, nextCursor, nextCursor, scrollTop);
  }

  useImperativeHandle(ref, () => ({
    insertMedia: insertMediaAtCursor,
  }));

  function applyInlineFormat(
    prefix: string,
    suffix: string,
    defaultSample: string
  ) {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const scrollTop = el.scrollTop;

    if (start === end) {
      const inserted = `${prefix}${defaultSample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + defaultSample.length,
        scrollTop
      );
      return;
    }

    const selected = value.slice(start, end);
    const leadingMatch = /^\s*/.exec(selected);
    const trailingMatch = /\s*$/.exec(selected);
    const leadingWs = leadingMatch ? leadingMatch[0] : "";
    const trailingWs = trailingMatch ? trailingMatch[0] : "";
    const coreStart = start + leadingWs.length;
    const coreEnd = end - trailingWs.length;
    const core = value.slice(coreStart, coreEnd);

    if (!core) {
      const inserted = `${prefix}${defaultSample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + defaultSample.length,
        scrollTop
      );
      return;
    }

    if (hasSurroundingWrapper(value, coreStart, coreEnd, prefix, suffix)) {
      const nextValue =
        value.slice(0, coreStart - prefix.length) +
        core +
        value.slice(coreEnd + suffix.length);
      commitValueAndSelection(
        nextValue,
        coreStart - prefix.length,
        coreEnd - prefix.length,
        scrollTop
      );
      return;
    }

    if (isInnerWrapped(core, prefix, suffix)) {
      const unwrapped = core.slice(prefix.length, core.length - suffix.length);
      const nextValue =
        value.slice(0, coreStart) + unwrapped + value.slice(coreEnd);
      commitValueAndSelection(
        nextValue,
        coreStart,
        coreStart + unwrapped.length,
        scrollTop
      );
      return;
    }

    const wrapped = `${prefix}${core}${suffix}`;
    const nextValue =
      value.slice(0, coreStart) + wrapped + value.slice(coreEnd);
    commitValueAndSelection(
      nextValue,
      coreStart + prefix.length,
      coreStart + prefix.length + core.length,
      scrollTop
    );
  }

  function applyTextColor(hex: string | null) {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const pos = lastSelectionRef.current ?? {
      start: el.selectionStart ?? value.length,
      end: el.selectionEnd ?? value.length,
    };
    const start = Math.min(pos.start, value.length);
    const end = Math.min(pos.end, value.length);
    const scrollTop = el.scrollTop;

    setTextColorOpen(false);

    if (hex === null) {
      if (start === end) {
        showHint(
          isTelugu
            ? "రంగు తొలగించడానికి టెక్స్ట్‌ను ఎంచుకోండి"
            : "Select colored text to remove color"
        );
        return;
      }

      const selected = value.slice(start, end);
      const before = value.slice(0, start);
      const after = value.slice(end);
      const openBeforeMatch = /<span\s+color=["']?#[0-9a-fA-F]{6}["']?\s*>$/i.exec(
        before
      );
      if (openBeforeMatch && after.toLowerCase().startsWith("</span>")) {
        const cleanedCore = selected.replace(SPAN_COLOR_WRAPPER_GLOBAL_RE, "");
        const openLen = openBeforeMatch[0].length;
        const nextValue =
          before.slice(0, before.length - openLen) +
          cleanedCore +
          after.slice(7);
        commitValueAndSelection(
          nextValue,
          start - openLen,
          start - openLen + cleanedCore.length,
          scrollTop
        );
        return;
      }

      const stripped = selected.replace(SPAN_COLOR_WRAPPER_GLOBAL_RE, "");
      if (stripped !== selected) {
        const nextValue = before + stripped + after;
        commitValueAndSelection(
          nextValue,
          start,
          start + stripped.length,
          scrollTop
        );
      } else {
        showHint(
          isTelugu
            ? "ఎంచుకున్న భాగంలో రంగు ట్యాగ్ లేదు"
            : "No color tag found in selection"
        );
      }
      return;
    }

    setActiveTextColor(hex);
    const prefix = `<span color="${hex}">`;
    const suffix = "</span>";
    const defaultSample = isTelugu ? "రంగు పదం" : "colored text";

    if (start === end) {
      const inserted = `${prefix}${defaultSample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + defaultSample.length,
        scrollTop
      );
      return;
    }

    const selected = value.slice(start, end);
    const leadingMatch = /^\s*/.exec(selected);
    const trailingMatch = /\s*$/.exec(selected);
    const leadingWs = leadingMatch ? leadingMatch[0] : "";
    const trailingWs = trailingMatch ? trailingMatch[0] : "";
    const coreStart = start + leadingWs.length;
    const coreEnd = end - trailingWs.length;
    const core = value.slice(coreStart, coreEnd);

    if (!core) {
      const inserted = `${prefix}${defaultSample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + defaultSample.length,
        scrollTop
      );
      return;
    }

    // If selection is already wrapped immediately by <span color="...">...</span>, replace/toggle it
    const beforeCore = value.slice(0, coreStart);
    const afterCore = value.slice(coreEnd);
    const openBeforeMatch = /<span\s+color=["']?(#[0-9a-fA-F]{6})["']?\s*>$/i.exec(
      beforeCore
    );
    if (openBeforeMatch && afterCore.toLowerCase().startsWith("</span>")) {
      const existingHex = openBeforeMatch[1].toLowerCase();
      const openLen = openBeforeMatch[0].length;
      if (existingHex === hex.toLowerCase()) {
        const nextValue =
          beforeCore.slice(0, beforeCore.length - openLen) +
          core +
          afterCore.slice(7);
        commitValueAndSelection(
          nextValue,
          coreStart - openLen,
          coreEnd - openLen,
          scrollTop
        );
      } else {
        const nextValue =
          beforeCore.slice(0, beforeCore.length - openLen) +
          prefix +
          core +
          afterCore;
        const delta = prefix.length - openLen;
        commitValueAndSelection(
          nextValue,
          coreStart + delta,
          coreEnd + delta,
          scrollTop
        );
      }
      return;
    }

    // Strip any partial inner <span color="..."> tags before wrapping cleanly
    const cleanedCore = core.replace(SPAN_COLOR_WRAPPER_GLOBAL_RE, "");
    const firstTagMatch = SPAN_COLOR_OPEN_RE.exec(core);
    void firstTagMatch;
    const wrapped = `${prefix}${cleanedCore}${suffix}`;
    const nextValue = beforeCore + wrapped + afterCore;
    commitValueAndSelection(
      nextValue,
      coreStart + prefix.length,
      coreStart + prefix.length + cleanedCore.length,
      scrollTop
    );
  }

  function applyHighlightColor(hex: string | null | "remove") {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const pos = lastSelectionRef.current ?? {
      start: el.selectionStart ?? value.length,
      end: el.selectionEnd ?? value.length,
    };
    const start = Math.min(pos.start, value.length);
    const end = Math.min(pos.end, value.length);
    const scrollTop = el.scrollTop;

    setHighlightMenuOpen(false);

    if (hex === "remove") {
      if (start === end) {
        showHint(
          isTelugu
            ? "హైలైట్ తొలగించడానికి టెక్స్ట్‌ను ఎంచుకోండి"
            : "Select highlighted text to remove highlight"
        );
        return;
      }

      const selected = value.slice(start, end);
      const before = value.slice(0, start);
      const after = value.slice(end);
      const openBeforeMatch = /<mark(?:\s+color=["']?#[0-9a-fA-F]{6}["']?)?\s*>$/i.exec(
        before
      );
      if (openBeforeMatch && after.toLowerCase().startsWith("</mark>")) {
        const cleanedCore = selected.replace(MARK_COLOR_WRAPPER_GLOBAL_RE, "");
        const openLen = openBeforeMatch[0].length;
        const nextValue =
          before.slice(0, before.length - openLen) +
          cleanedCore +
          after.slice(7);
        commitValueAndSelection(
          nextValue,
          start - openLen,
          start - openLen + cleanedCore.length,
          scrollTop
        );
        return;
      }

      const stripped = selected.replace(MARK_COLOR_WRAPPER_GLOBAL_RE, "");
      if (stripped !== selected) {
        commitValueAndSelection(
          before + stripped + after,
          start,
          start + stripped.length,
          scrollTop
        );
      }
      return;
    }

    const prefix = hex ? `<mark color="${hex}">` : "<mark>";
    const suffix = "</mark>";
    const sample = isTelugu ? "హైలైట్" : "highlighted text";

    if (start === end) {
      const inserted = `${prefix}${sample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + sample.length,
        scrollTop
      );
      return;
    }

    const selected = value.slice(start, end);
    const leadingMatch = /^\s*/.exec(selected);
    const trailingMatch = /\s*$/.exec(selected);
    const leadingWs = leadingMatch ? leadingMatch[0] : "";
    const trailingWs = trailingMatch ? trailingMatch[0] : "";
    const coreStart = start + leadingWs.length;
    const coreEnd = end - trailingWs.length;
    const core = value.slice(coreStart, coreEnd);

    if (!core) {
      const inserted = `${prefix}${sample}${suffix}`;
      const nextValue = value.slice(0, start) + inserted + value.slice(end);
      commitValueAndSelection(
        nextValue,
        start + prefix.length,
        start + prefix.length + sample.length,
        scrollTop
      );
      return;
    }

    const cleanedCore = core.replace(MARK_COLOR_WRAPPER_GLOBAL_RE, "");
    const wrapped = `${prefix}${cleanedCore}${suffix}`;
    const nextValue = value.slice(0, coreStart) + wrapped + value.slice(coreEnd);
    commitValueAndSelection(
      nextValue,
      coreStart + prefix.length,
      coreStart + prefix.length + cleanedCore.length,
      scrollTop
    );
  }

  function applyCaseTransform(mode: CaseMode) {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const scrollTop = el.scrollTop;

    if (start === end) {
      showHint(
        isTelugu
          ? "కేస్ మార్చడానికి ముందు టెక్స్ట్‌ను ఎంచుకోండి"
          : "Select text first to change case"
      );
      el.focus();
      return;
    }

    const selected = value.slice(start, end);
    const transformed =
      mode === "upper"
        ? selected.toUpperCase()
        : mode === "lower"
          ? selected.toLowerCase()
          : toTitleCase(selected);

    const nextValue = value.slice(0, start) + transformed + value.slice(end);
    commitValueAndSelection(
      nextValue,
      start,
      start + transformed.length,
      scrollTop
    );
  }

  function applyLineFormat(kind: LineFormatKind) {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const scrollTop = el.scrollTop;

    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const rawLineEnd = value.indexOf("\n", end);
    const lineEnd = rawLineEnd === -1 ? value.length : rawLineEnd;

    const blockText = value.slice(lineStart, lineEnd);
    const lines = blockText.split("\n");
    const nonEmptyLines = lines.filter((l) => l.trim().length > 0);

    let nextLines: string[];

    if (kind === "h2" || kind === "h3") {
      const prefix = kind === "h2" ? "## " : "### ";
      if (nonEmptyLines.length === 0) {
        const sample = isTelugu ? "ఉప శీర్షిక" : "Subheading";
        const inserted = `${prefix}${sample}`;
        const nextValue =
          value.slice(0, lineStart) + inserted + value.slice(lineEnd);
        commitValueAndSelection(
          nextValue,
          lineStart + prefix.length,
          lineStart + inserted.length,
          scrollTop
        );
        return;
      }

      const allHavePrefix = nonEmptyLines.every((l) => l.startsWith(prefix));
      nextLines = lines.map((line) => {
        if (!line.trim()) return line;
        const stripped = line.replace(/^#{1,3}\s+/, "");
        return allHavePrefix ? stripped : `${prefix}${stripped}`;
      });
    } else if (kind === "ul") {
      if (nonEmptyLines.length === 0) {
        const nextValue =
          value.slice(0, lineStart) + "- " + value.slice(lineEnd);
        commitValueAndSelection(
          nextValue,
          lineStart + 2,
          lineStart + 2,
          scrollTop
        );
        return;
      }

      const allBullets = nonEmptyLines.every((l) => /^[-*•]\s+/.test(l));
      nextLines = lines.map((line) => {
        if (!line.trim()) return line;
        const stripped = line.replace(/^(?:[-*•]\s+|\d+\.\s+)/, "");
        return allBullets ? stripped : `- ${stripped}`;
      });
    } else if (kind === "ol") {
      if (nonEmptyLines.length === 0) {
        const nextValue =
          value.slice(0, lineStart) + "1. " + value.slice(lineEnd);
        commitValueAndSelection(
          nextValue,
          lineStart + 3,
          lineStart + 3,
          scrollTop
        );
        return;
      }

      const allNumbered = nonEmptyLines.every((l) => /^\d+\.\s+/.test(l));
      let counter = 1;
      nextLines = lines.map((line) => {
        if (!line.trim()) return line;
        const stripped = line.replace(/^(?:[-*•]\s+|\d+\.\s+)/, "");
        if (allNumbered) {
          return stripped;
        }
        const numbered = `${counter}. ${stripped}`;
        counter += 1;
        return numbered;
      });
    } else {
      if (nonEmptyLines.length === 0) {
        const sample = isTelugu ? "ముఖ్య వ్యాఖ్య" : "Pull quote";
        const inserted = `> ${sample}`;
        const nextValue =
          value.slice(0, lineStart) + inserted + value.slice(lineEnd);
        commitValueAndSelection(
          nextValue,
          lineStart + 2,
          lineStart + inserted.length,
          scrollTop
        );
        return;
      }

      const allQuoted = nonEmptyLines.every((l) => /^>\s?/.test(l));
      nextLines = lines.map((line) => {
        if (!line.trim()) return line;
        return allQuoted ? line.replace(/^>\s?/, "") : `> ${line}`;
      });
    }

    const updatedBlock = nextLines.join("\n");
    const nextValue =
      value.slice(0, lineStart) + updatedBlock + value.slice(lineEnd);
    commitValueAndSelection(
      nextValue,
      lineStart,
      lineStart + updatedBlock.length,
      scrollTop
    );
  }

  function insertDivider() {
    if (disabled) return;
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const scrollTop = el.scrollTop;

    const before = value.slice(0, start);
    const after = value.slice(end);

    const prefixPad =
      before.length === 0
        ? ""
        : before.endsWith("\n\n")
          ? ""
          : before.endsWith("\n")
            ? "\n"
            : "\n\n";
    const suffixPad = after.startsWith("\n\n")
      ? ""
      : after.startsWith("\n")
        ? "\n"
        : "\n\n";

    const dividerBlock = `${prefixPad}---${suffixPad}`;
    const nextValue = before + dividerBlock + after;
    const cursorPos = before.length + dividerBlock.length;
    commitValueAndSelection(nextValue, cursorPos, cursorPos, scrollTop);
  }

  async function handleDirectMediaUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || disabled) return;

    setMediaError(null);
    setUploadProgress(0);
    setUploadingMedia(true);
    try {
      const uploaded = await uploadMediaViaApi(file, {
        onProgress: (percent) => setUploadProgress(percent),
      });
      if (!uploaded.ok) {
        setMediaError(uploaded.error);
        return;
      }

      if (uploaded.mediaId && onMediaUploaded) {
        onMediaUploaded({
          id: uploaded.mediaId,
          url: uploaded.url,
          fileName: file.name,
        });
      }

      insertMediaAtCursor({
        url: uploaded.url,
        kind: uploaded.resourceType,
        caption: mediaCaption,
      });
    } catch (err) {
      setMediaError(
        err instanceof Error
          ? err.message
          : "Unable to upload media file right now."
      );
    } finally {
      setUploadingMedia(false);
      setUploadProgress(0);
    }
  }

  function handleInsertUrl() {
    const cleanUrl = mediaUrlInput.trim();
    if (!cleanUrl) {
      setMediaError("Please enter an image, video, or YouTube URL.");
      return;
    }

    const youtubeEmbed = getYouTubeEmbedUrl(cleanUrl);
    if (!isSafeInlineMediaUrl(cleanUrl)) {
      setMediaError(
        "URL must start with https://, http://, or a valid relative path (/)."
      );
      return;
    }

    const resolvedKind: "image" | "video" =
      urlKind === "auto"
        ? youtubeEmbed || isVideoMediaUrl(cleanUrl)
          ? "video"
          : "image"
        : urlKind;

    insertMediaAtCursor({
      url: cleanUrl,
      kind: resolvedKind,
      caption: mediaCaption,
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (disabled) return;
    const mod = event.ctrlKey || event.metaKey;
    if (!mod || event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      applyInlineFormat("**", "**", isTelugu ? "బొద్దు పదం" : "bold text");
    } else if (key === "i") {
      event.preventDefault();
      applyInlineFormat("*", "*", isTelugu ? "ఇటాలిక్ పదం" : "italic text");
    }
  }

  const toolbarBtnClass =
    "inline-flex h-7 items-center justify-center gap-1 rounded border border-transparent px-1.5 text-xs font-semibold text-[#121212] transition-colors hover:border-zinc-300 hover:bg-white hover:text-[#C8102E] disabled:cursor-not-allowed disabled:opacity-45";
  const caseBtnClass =
    "inline-flex h-7 items-center justify-center rounded border border-zinc-200 bg-white px-2 text-[11px] font-bold tracking-tight text-zinc-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] disabled:cursor-not-allowed disabled:opacity-45";
  const inWriteMode = viewMode === "write";

  return (
    <div
      className={cn(
        "mt-1.5 rounded border border-zinc-200 bg-white transition-colors focus-within:border-[#C8102E] focus-within:ring-2 focus-within:ring-[#C8102E]/20",
        disabled && "bg-[#F4F4F5]",
        className
      )}
    >
      {/* Editorial Formatting Toolbar */}
      <div
        ref={toolbarPopoverRef}
        className="relative flex flex-wrap items-center justify-between gap-2 rounded-t border-b border-zinc-200 bg-[#F4F4F5] px-2.5 py-2"
      >
        <div
          role="toolbar"
          aria-label={
            isTelugu
              ? "తెలుగు కథనం ఫార్మాటింగ్ టూల్‌బార్"
              : "Article formatting toolbar"
          }
          className="flex flex-wrap items-center gap-1"
        >
          {/* Text Styles */}
          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() =>
              applyInlineFormat(
                "**",
                "**",
                isTelugu ? "బొద్దు పదం" : "bold text"
              )
            }
            title="Bold (Ctrl+B)"
            aria-label="Bold"
            className={toolbarBtnClass}
          >
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() =>
              applyInlineFormat(
                "*",
                "*",
                isTelugu ? "ఇటాలిక్ పదం" : "italic text"
              )
            }
            title="Italic (Ctrl+I)"
            aria-label="Italic"
            className={toolbarBtnClass}
          >
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() =>
              applyInlineFormat(
                "<u>",
                "</u>",
                isTelugu ? "అండర్‌లైన్" : "underlined text"
              )
            }
            title="Underline"
            aria-label="Underline"
            className={toolbarBtnClass}
          >
            <Underline className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {/* Text Color Dropdown */}
          <div className="relative">
            <button
              type="button"
              disabled={disabled || !inWriteMode}
              aria-expanded={textColorOpen}
              aria-haspopup="menu"
              onClick={() => {
                syncSelectionFromDom();
                setHighlightMenuOpen(false);
                setTextColorOpen((prev) => !prev);
              }}
              title="Text Color"
              aria-label="Text Color"
              className={cn(
                toolbarBtnClass,
                textColorOpen && "border-zinc-300 bg-white text-[#C8102E]"
              )}
            >
              <span className="flex flex-col items-center leading-none">
                <span className="text-[12px] font-extrabold">A</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-[2.5px] w-3.5 rounded-full"
                  style={{ backgroundColor: activeTextColor }}
                />
              </span>
              <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
            </button>

            {textColorOpen && inWriteMode && !disabled && (
              <div
                role="menu"
                aria-label="Select text color"
                className="absolute left-0 top-full z-30 mt-1.5 w-56 rounded-md border border-zinc-200 bg-white p-2.5 shadow-lg"
              >
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Newsroom Text Colors
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {NEWSROOM_TEXT_COLORS.map((swatch) => {
                    const isActive =
                      activeTextColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        role="menuitem"
                        title={`${swatch.label} (${swatch.hex})`}
                        aria-label={swatch.label}
                        onClick={() => applyTextColor(swatch.hex)}
                        className={cn(
                          "flex h-8 w-full items-center justify-center rounded border transition-transform hover:scale-105",
                          isActive
                            ? "border-[#121212] ring-2 ring-[#C8102E]/40"
                            : "border-zinc-200"
                        )}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-black/10"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => applyTextColor(null)}
                  className="mt-2.5 flex w-full items-center justify-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-[#C8102E] hover:bg-white hover:text-[#C8102E]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Remove Color</span>
                </button>
              </div>
            )}
          </div>

          {/* Single-click Highlight + Multi-Color Picker */}
          <div className="relative inline-flex items-center">
            <button
              type="button"
              disabled={disabled || !inWriteMode}
              onClick={() => {
                setHighlightMenuOpen(false);
                applyInlineFormat(
                  "<mark>",
                  "</mark>",
                  isTelugu ? "హైలైట్" : "highlighted text"
                );
              }}
              title="Highlight / Marker (Yellow)"
              aria-label="Highlight"
              className={toolbarBtnClass}
            >
              <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={disabled || !inWriteMode}
              aria-expanded={highlightMenuOpen}
              aria-haspopup="menu"
              onClick={() => {
                syncSelectionFromDom();
                setTextColorOpen(false);
                setHighlightMenuOpen((prev) => !prev);
              }}
              title="Highlight Colors"
              aria-label="Highlight Colors"
              className="inline-flex h-7 items-center justify-center rounded border border-transparent px-0.5 text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-white hover:text-[#C8102E] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>

            {highlightMenuOpen && inWriteMode && !disabled && (
              <div
                role="menu"
                aria-label="Select highlight color"
                className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-md border border-zinc-200 bg-white p-2.5 shadow-lg"
              >
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Highlight Color
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {NEWSROOM_HIGHLIGHT_COLORS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      title={item.label}
                      aria-label={item.label}
                      onClick={() => applyHighlightColor(item.hex)}
                      className="flex h-7 w-full items-center justify-center rounded border border-zinc-200 transition-transform hover:scale-105"
                      style={{ backgroundColor: item.swatch }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => applyHighlightColor("remove")}
                  className="mt-2.5 flex w-full items-center justify-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-[#C8102E] hover:bg-white hover:text-[#C8102E]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Remove Highlight</span>
                </button>
              </div>
            )}
          </div>

          <span className="mx-1 h-4 w-px bg-zinc-300" aria-hidden="true" />

          {/* Case Transforms (English & mixed text) */}
          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyCaseTransform("upper")}
            title="Transform selected text to UPPERCASE"
            className={caseBtnClass}
          >
            UPPERCASE
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyCaseTransform("title")}
            title="Transform selected text to Title Case"
            className={caseBtnClass}
          >
            Title Case
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyCaseTransform("lower")}
            title="Transform selected text to lowercase"
            className={caseBtnClass}
          >
            lowercase
          </button>

          <span className="mx-1 h-4 w-px bg-zinc-300" aria-hidden="true" />

          {/* Structure & Layout */}
          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyLineFormat("h2")}
            title="Subheading H2 (##)"
            aria-label="Subheading H2"
            className={toolbarBtnClass}
          >
            <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyLineFormat("h3")}
            title="Subheading H3 (###)"
            aria-label="Subheading H3"
            className={toolbarBtnClass}
          >
            <Heading3 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyLineFormat("ul")}
            title="Bullet List (- )"
            aria-label="Bullet List"
            className={toolbarBtnClass}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyLineFormat("ol")}
            title="Numbered List (1. )"
            aria-label="Numbered List"
            className={toolbarBtnClass}
          >
            <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() => applyLineFormat("quote")}
            title="Pull Quote / Blockquote (> )"
            aria-label="Pull Quote"
            className={toolbarBtnClass}
          >
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={insertDivider}
            title="Horizontal Divider (---)"
            aria-label="Horizontal Divider"
            className={toolbarBtnClass}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span className="mx-1 h-4 w-px bg-zinc-300" aria-hidden="true" />

          {/* Insert Image / Video */}
          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-expanded={mediaOpen}
            onClick={() => {
              syncSelectionFromDom();
              setMediaError(null);
              setMediaOpen((prev) => !prev);
            }}
            title="Insert Image or Video at cursor"
            className={cn(
              "inline-flex h-7 items-center justify-center gap-1 rounded border px-2 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45",
              mediaOpen
                ? "border-[#C8102E] bg-[#C8102E] text-white"
                : "border-zinc-200 bg-white text-[#121212] hover:border-[#C8102E] hover:text-[#C8102E]"
            )}
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Insert Image / Video</span>
          </button>
        </div>

        {/* Live Write / Preview Toggle */}
        <div
          role="tablist"
          aria-label="Editor view mode"
          className="inline-flex shrink-0 items-center rounded border border-zinc-200 bg-white p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inWriteMode}
            onClick={() => setViewMode("write")}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors",
              inWriteMode
                ? "bg-[#121212] text-white"
                : "text-zinc-600 hover:text-[#121212]"
            )}
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>Write</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!inWriteMode}
            onClick={() => {
              setMediaOpen(false);
              setTextColorOpen(false);
              setHighlightMenuOpen(false);
              setViewMode("preview");
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors",
              !inWriteMode
                ? "bg-[#C8102E] text-white"
                : "text-zinc-600 hover:text-[#121212]"
            )}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Inline Media Insertion Popover */}
      {mediaOpen && inWriteMode && !disabled && (
        <div
          role="region"
          aria-label="Insert image or video into article body"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setMediaOpen(false);
              textareaRef.current?.focus();
            }
          }}
          className="space-y-3 border-b border-zinc-200 bg-zinc-50 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMediaError(null);
                  setMediaTab("upload");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors",
                  mediaTab === "upload"
                    ? "bg-[#121212] text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#121212]"
                )}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload File</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMediaError(null);
                  setMediaTab("url");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors",
                  mediaTab === "url"
                    ? "bg-[#121212] text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#121212]"
                )}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paste URL / YouTube</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMediaError(null);
                  setMediaTab("gallery");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors",
                  mediaTab === "gallery"
                    ? "bg-[#121212] text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#121212]"
                )}
              >
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gallery Media ({galleryItems.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMediaOpen(false);
                textareaRef.current?.focus();
              }}
              aria-label="Close insert media panel"
              className="rounded border border-zinc-200 bg-white p-1 text-zinc-600 hover:border-[#C8102E] hover:text-[#C8102E]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Optional Caption */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600">
              {isTelugu ? "క్యాప్షన్ (ఐచ్ఛికం)" : "Caption (Optional)"}
            </label>
            <input
              type="text"
              lang={lang}
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
              placeholder={
                isTelugu
                  ? "చిత్రం లేదా వీడియో వివరణ..."
                  : "Brief caption shown below the image or video..."
              }
              className="mt-1 w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none"
            />
          </div>

          {mediaError && (
            <p className="rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-2.5 py-1.5 text-xs font-medium text-[#C8102E]">
              {mediaError}
            </p>
          )}

          {mediaTab === "upload" && (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded border border-dashed border-zinc-300 bg-white px-4 py-4 text-center transition-colors hover:border-[#C8102E]">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121212]">
                {uploadingMedia && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C8102E]" aria-hidden="true" />
                )}
                <span>
                  {uploadingMedia
                    ? `Uploading to Cloudinary & inserting... ${uploadProgress}%`
                    : "Click to upload Image (max 10 MB) or Video (max 100 MB)"}
                </span>
              </span>
              {uploadingMedia && (
                <div className="mt-2 h-1.5 w-44 max-w-full overflow-hidden rounded-full bg-zinc-200">
                  <div
                    className="h-full bg-[#C8102E] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
              <span className="mt-0.5 text-[11px] text-zinc-500">
                JPG, PNG, WebP, GIF, AVIF or MP4, WebM, MOV — inserted right at
                your cursor
              </span>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v"
                disabled={uploadingMedia}
                onChange={handleDirectMediaUpload}
                className="hidden"
              />
            </label>
          )}

          {mediaTab === "url" && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="url"
                  value={mediaUrlInput}
                  onChange={(e) => setMediaUrlInput(e.target.value)}
                  placeholder="https://... (Image, MP4/WebM, or YouTube URL)"
                  className="rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none sm:col-span-2"
                />
                <select
                  value={urlKind}
                  onChange={(e) => setUrlKind(e.target.value as UrlMediaKind)}
                  aria-label="Media type"
                  className="rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#121212] focus:border-[#C8102E] focus:outline-none"
                >
                  <option value="auto">Auto-detect type</option>
                  <option value="image">Image</option>
                  <option value="video">Video / YouTube</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleInsertUrl}
                  className="rounded bg-[#C8102E] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#9E0B22]"
                >
                  Insert at Cursor
                </button>
              </div>
            </div>
          )}

          {mediaTab === "gallery" && (
            <div>
              {galleryItems.length === 0 ? (
                <p className="rounded border border-zinc-200 bg-white px-3 py-4 text-center text-xs text-zinc-500">
                  No Gallery Media uploaded yet. Use the{" "}
                  <span className="font-bold text-[#121212]">Upload File</span>{" "}
                  tab or upload in the Gallery Media section above.
                </p>
              ) : (
                <div className="grid max-h-56 grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-3">
                  {galleryItems.map((item) => {
                    const isVideo = isVideoMediaUrl(item.url);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col overflow-hidden rounded border border-zinc-200 bg-white"
                      >
                        <div className="relative flex aspect-video items-center justify-center bg-[#F4F4F5]">
                          {isVideo ? (
                            <div className="flex flex-col items-center gap-1 text-zinc-600">
                              <Film className="h-5 w-5" aria-hidden="true" />
                              <span className="text-[10px] font-bold uppercase">
                                Video
                              </span>
                            </div>
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.url}
                              alt={item.fileName}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1.5 border-t border-zinc-200 px-2 py-1.5">
                          <span className="truncate text-[10px] text-zinc-600">
                            {item.fileName}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              insertMediaAtCursor({
                                url: item.url,
                                kind: isVideo ? "video" : "image",
                                caption: mediaCaption,
                              })
                            }
                            className="shrink-0 rounded bg-[#121212] px-2 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-[#C8102E]"
                          >
                            Insert
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Transient hint bar */}
      {statusHint && (
        <div className="border-b border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-900">
          {statusHint}
        </div>
      )}

      {/* Editor Body or Live Newsroom Preview */}
      {inWriteMode ? (
        <textarea
          ref={textareaRef}
          id={id}
          name={name}
          lang={lang}
          rows={rows}
          disabled={disabled}
          required={required}
          value={value}
          onChange={(e) => {
            lastSelectionRef.current = {
              start: e.target.selectionStart ?? e.target.value.length,
              end: e.target.selectionEnd ?? e.target.value.length,
            };
            onChange(e.target.value);
          }}
          onFocus={() => {
            syncSelectionFromDom();
            onEditorFocus?.();
          }}
          onSelect={syncSelectionFromDom}
          onClick={syncSelectionFromDom}
          onKeyUp={syncSelectionFromDom}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "block w-full resize-y border-0 bg-transparent px-3.5 py-3 text-sm leading-relaxed text-[#121212] placeholder:text-zinc-400 focus:outline-none disabled:cursor-not-allowed disabled:text-zinc-600",
            textareaClassName
          )}
        />
      ) : (
        <>
          {name && <input type="hidden" name={name} value={value} />}
          <div
            lang={lang}
            className="min-h-[260px] bg-white px-4 py-4 sm:px-5"
          >
            {previewTitle?.trim() && (
              <h4 className="mb-2 text-lg font-extrabold leading-snug text-[#121212]">
                {previewTitle}
              </h4>
            )}
            {previewSummary?.trim() && (
              <div className="mb-3 rounded-r border-l-4 border-[#C8102E] bg-[#F4F4F5] p-2.5 text-xs font-semibold text-[#121212] sm:text-sm">
                {previewSummary}
              </div>
            )}
            {value.trim() || galleryItems.length > 0 ? (
              <ArticleBodyRenderer
                content={value}
                locale={lang}
                bodyId={id ? `${id}-preview` : undefined}
                autoEmbedMedia={galleryItems.map((item) => ({
                  id: item.id,
                  publicUrl: item.url,
                  alt: item.fileName,
                  caption: null,
                }))}
                className="mt-0 text-sm sm:text-base"
              />
            ) : (
              <p className="py-10 text-center text-sm text-zinc-400">
                {isTelugu
                  ? "లైవ్ ప్రివ్యూ చూడటానికి కథనాన్ని రాయండి..."
                  : "Write article content to preview newsroom typography..."}
              </p>
            )}
          </div>
        </>
      )}

      {/* Compact Formatting Cheat-Sheet Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b border-t border-zinc-200 bg-[#F4F4F5]/60 px-3 py-1.5 text-[11px] text-zinc-500">
        <span>
          {isTelugu
            ? "షార్ట్‌కట్‌లు: Ctrl+B బొద్దు • Ctrl+I ఇటాలిక్ • ## ఉప శీర్షిక • > కోట్ • ![క్యాప్షన్](URL) మీడియా"
            : "Shortcuts: Ctrl+B Bold • Ctrl+I Italic • ## Subheading • > Quote • ![Caption](URL) Media"}
        </span>
        <span className="tabular-nums">{value.trim().length} chars</span>
      </div>
    </div>
  );
}
