"use client";

import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Minus,
  Pencil,
  Quote,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import { cn } from "@/lib/utils/cn";

export interface RichArticleEditorProps {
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
}

type CaseMode = "upper" | "title" | "lower";
type LineFormatKind = "h2" | "h3" | "ul" | "ol" | "quote";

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
 * Editorial rich-text toolbar + markdown/inline-HTML textarea editor with live newsroom preview.
 * Stores clean Markdown + safe inline tags (<u>, <mark>) compatible with ArticleBodyRenderer.
 */
export function RichArticleEditor({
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
}: RichArticleEditorProps) {
  const isTelugu = lang === "te";
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [viewMode, setViewMode] = useState<"write" | "preview">("write");
  const [statusHint, setStatusHint] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) {
        clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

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
    onChange(nextValue);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
      el.scrollTop = prevScrollTop;
    });
  }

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
      const nextValue =
        value.slice(0, start) + inserted + value.slice(end);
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
      const nextValue =
        value.slice(0, start) + inserted + value.slice(end);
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

    const nextValue =
      value.slice(0, start) + transformed + value.slice(end);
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
        "mt-1.5 overflow-hidden rounded border border-zinc-200 bg-white transition-colors focus-within:border-[#C8102E] focus-within:ring-2 focus-within:ring-[#C8102E]/20",
        disabled && "bg-[#F4F4F5]",
        className
      )}
    >
      {/* Editorial Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-[#F4F4F5] px-2.5 py-2">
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

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onClick={() =>
              applyInlineFormat(
                "<mark>",
                "</mark>",
                isTelugu ? "హైలైట్" : "highlighted text"
              )
            }
            title="Highlight / Marker"
            aria-label="Highlight"
            className={toolbarBtnClass}
          >
            <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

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
            onClick={() => setViewMode("preview")}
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

      {/* Transient hint or subtle keyboard shortcut bar */}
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
          onChange={(e) => onChange(e.target.value)}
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
            {value.trim() ? (
              <ArticleBodyRenderer
                content={value}
                locale={lang}
                bodyId={id ? `${id}-preview` : undefined}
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-[#F4F4F5]/60 px-3 py-1.5 text-[11px] text-zinc-500">
        <span>
          {isTelugu
            ? "షార్ట్‌కట్‌లు: Ctrl+B బొద్దు • Ctrl+I ఇటాలిక్ • ## ఉప శీర్షిక • > కోట్ • --- విభజన"
            : "Shortcuts: Ctrl+B Bold • Ctrl+I Italic • ## Subheading • > Quote • --- Divider"}
        </span>
        <span className="tabular-nums">{value.trim().length} chars</span>
      </div>
    </div>
  );
}
