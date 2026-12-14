"use client";

import {
  Bold,
  ChevronDown,
  Code2,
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
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type Ref,
} from "react";
import { ArticleBodyRenderer } from "@/components/news/ArticleBodyRenderer";
import {
  formatInlineMediaToken,
  isSafeInlineMediaUrl,
  validateSafeHexColor,
} from "@/lib/utils/article-media";
import {
  buildEditorFragmentFromMarkdown,
  createMediaCardElement,
  normalizeCssColorToHex,
  sanitizePastedHtmlToFragment,
  sanitizePlainTextPasteToFragment,
  serializeEditorDomToMarkdown,
} from "@/lib/utils/article-wysiwyg";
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
type BlockType = "p" | "h2" | "h3" | "ul" | "ol" | "quote";
type ViewMode = "write" | "preview" | "source";
type MediaTab = "upload" | "url" | "gallery";
type UrlMediaKind = "auto" | "image" | "video";

interface ActiveFormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  textColor: string | null;
  highlight: string | null;
  block: BlockType;
}

const DEFAULT_ACTIVE_FORMATS: ActiveFormatState = {
  bold: false,
  italic: false,
  underline: false,
  textColor: null,
  highlight: null,
  block: "p",
};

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

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(
      /(^|[\s\-/(\["'“‘])([a-z])/g,
      (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`
    );
}

function getElementFromNode(node: Node | null): HTMLElement | null {
  if (!node) return null;
  return node.nodeType === Node.ELEMENT_NODE
    ? (node as HTMLElement)
    : node.parentElement;
}

function isHighlightElement(el: HTMLElement): boolean {
  const tag = el.tagName.toUpperCase();
  if (tag === "MARK") return true;
  if (tag === "SPAN" && el.style?.backgroundColor) {
    return (
      normalizeCssColorToHex(el.style.backgroundColor, {
        ignoreDefaultBg: true,
      }) !== null
    );
  }
  return false;
}

function isColoredElement(el: HTMLElement): boolean {
  const tag = el.tagName.toUpperCase();
  if (el.hasAttribute("data-tc-color")) return true;
  if (tag === "FONT" && el.hasAttribute("color")) return true;
  if (el.style?.color) {
    return (
      normalizeCssColorToHex(el.style.color, { ignoreDefaultInk: true }) !==
      null
    );
  }
  return false;
}

function findAncestorInEditor(
  startNode: Node | null,
  editorEl: HTMLElement,
  predicate: (el: HTMLElement) => boolean
): HTMLElement | null {
  let curr = getElementFromNode(startNode);
  while (curr && curr !== editorEl) {
    if (predicate(curr)) return curr;
    curr = curr.parentElement;
  }
  return null;
}

function getTopLevelChildInEditor(
  node: Node | null,
  editorEl: HTMLElement
): ChildNode | null {
  let curr: Node | null = node;
  while (curr && curr.parentNode && curr.parentNode !== editorEl) {
    curr = curr.parentNode;
  }
  if (curr && curr.parentNode === editorEl) {
    return curr as ChildNode;
  }
  return null;
}

function placeCaretAtEndOfNode(node: Node) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  if (node.nodeType === Node.TEXT_NODE) {
    const len = node.nodeValue?.length ?? 0;
    range.setStart(node, len);
    range.collapse(true);
  } else {
    range.selectNodeContents(node);
    range.collapse(false);
  }
  sel.removeAllRanges();
  sel.addRange(range);
}

function placeCaretAtStartOfNode(node: Node) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

function unwrapElementPreservingChildren(el: HTMLElement) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

function createEmptyParagraph(): HTMLParagraphElement {
  const p = document.createElement("p");
  p.appendChild(document.createElement("br"));
  return p;
}

/**
 * Live WYSIWYG Editorial Rich-Text Editor (`contentEditable` visual surface).
 * Renders Bold, Italic, Underline, Colors, Highlights, Headings, Lists, Quotes,
 * Dividers, and Inline Image/Video cards visually while serializing to clean
 * Markdown + safe inline tags compatible with ArticleBodyRenderer.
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
  const editorRef = useRef<HTMLDivElement | null>(null);
  const toolbarPopoverRef = useRef<HTMLDivElement | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastEmittedValueRef = useRef<string | null>(null);
  const isComposingRef = useRef(false);

  const [viewMode, setViewMode] = useState<ViewMode>("write");
  const [statusHint, setStatusHint] = useState<string | null>(null);
  const [activeFormats, setActiveFormats] = useState<ActiveFormatState>(
    DEFAULT_ACTIVE_FORMATS
  );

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

  const inWriteMode = viewMode === "write";
  const inPreviewMode = viewMode === "preview";
  const inSourceMode = viewMode === "source";

  const showHint = useCallback((message: string) => {
    setStatusHint(message);
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = setTimeout(() => {
      setStatusHint(null);
    }, 2400);
  }, []);

  const refreshActiveFormats = useCallback(() => {
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!editorEl.contains(range.startContainer)) return;

    savedRangeRef.current = range.cloneRange();

    let bold = false;
    let italic = false;
    let underline = false;
    try {
      bold = document.queryCommandState("bold");
      italic = document.queryCommandState("italic");
      underline = document.queryCommandState("underline");
    } catch {
      // Ignore queryCommandState errors in edge states
    }

    let textColor: string | null = null;
    let highlight: string | null = null;
    let block: BlockType = "p";

    let curr = getElementFromNode(range.startContainer);
    while (curr && curr !== editorEl) {
      const tag = curr.tagName.toUpperCase();

      if (tag === "STRONG" || tag === "B") {
        const w = curr.style?.fontWeight?.toLowerCase();
        if (w !== "normal" && w !== "400") bold = true;
      }
      if (tag === "EM" || tag === "I") {
        if (curr.style?.fontStyle?.toLowerCase() !== "normal") italic = true;
      }
      if (tag === "U") {
        underline = true;
      }

      if (textColor === null) {
        const explicit = curr.getAttribute("data-tc-color");
        if (explicit) {
          textColor = validateSafeHexColor(explicit);
        } else if (tag === "FONT" && curr.hasAttribute("color")) {
          textColor = normalizeCssColorToHex(curr.getAttribute("color"), {
            ignoreDefaultInk: true,
          });
        } else if (curr.style?.color) {
          textColor = normalizeCssColorToHex(curr.style.color, {
            ignoreDefaultInk: true,
          });
        }
      }

      if (highlight === null) {
        if (tag === "MARK") {
          const markAttr =
            curr.getAttribute("data-tc-highlight") || curr.getAttribute("color");
          if (markAttr === "default") {
            highlight = "#fde68a";
          } else {
            highlight =
              validateSafeHexColor(markAttr) ||
              normalizeCssColorToHex(curr.style?.backgroundColor, {
                ignoreDefaultBg: true,
              }) ||
              "#fde68a";
          }
        } else if (curr.style?.backgroundColor) {
          highlight = normalizeCssColorToHex(curr.style.backgroundColor, {
            ignoreDefaultBg: true,
          });
        }
      }

      if (block === "p") {
        if (tag === "H2" || tag === "H1") block = "h2";
        else if (tag === "H3") block = "h3";
        else if (tag === "UL") block = "ul";
        else if (tag === "OL") block = "ol";
        else if (tag === "BLOCKQUOTE") block = "quote";
      }

      curr = curr.parentElement;
    }

    if (textColor === null) {
      try {
        const cmdColor = document.queryCommandValue("foreColor");
        textColor = normalizeCssColorToHex(cmdColor, {
          ignoreDefaultInk: true,
        });
      } catch {
        // Ignore
      }
    }

    if (highlight === null) {
      try {
        const cmdBg = document.queryCommandValue("hiliteColor");
        highlight = normalizeCssColorToHex(cmdBg, { ignoreDefaultBg: true });
      } catch {
        // Ignore
      }
    }

    if (textColor) {
      setActiveTextColor(textColor);
    }

    setActiveFormats((prev) => {
      if (
        prev.bold === bold &&
        prev.italic === italic &&
        prev.underline === underline &&
        prev.textColor === textColor &&
        prev.highlight === highlight &&
        prev.block === block
      ) {
        return prev;
      }
      return { bold, italic, underline, textColor, highlight, block };
    });
  }, []);

  const syncDomToValue = useCallback(() => {
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const nextSerialized = serializeEditorDomToMarkdown(editorEl);
    lastEmittedValueRef.current = nextSerialized;
    if (nextSerialized !== value) {
      onChange(nextSerialized);
    }
  }, [onChange, value]);

  // Populate or refresh the contentEditable DOM only when external `value`, `disabled`, `isTelugu`, or `inWriteMode` changes
  useEffect(() => {
    if (!inWriteMode) {
      lastEmittedValueRef.current = null;
      return;
    }

    const editorEl = editorRef.current;
    if (!editorEl) return;

    if (lastEmittedValueRef.current === value && editorEl.childNodes.length > 0) {
      return;
    }

    const fragment = buildEditorFragmentFromMarkdown(value, {
      isTelugu,
      disabled,
    });
    editorEl.replaceChildren(fragment);
    lastEmittedValueRef.current = value;

    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      // Ignore in unsupported environments
    }
  }, [value, isTelugu, disabled, inWriteMode]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) {
        clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!inWriteMode) return;

    function handleSelectionChange() {
      refreshActiveFormats();
    }

    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [inWriteMode, refreshActiveFormats]);

  useEffect(() => {
    if (!textColorOpen && !highlightMenuOpen) return;

    function handleOutsideClick(event: globalThis.MouseEvent) {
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

  function ensureNonEmptyEditorStructure(editorEl: HTMLElement) {
    if (editorEl.childNodes.length === 0) {
      const p = createEmptyParagraph();
      editorEl.appendChild(p);
      placeCaretAtStartOfNode(p);
      return;
    }

    // Wrap bare root text/BR nodes in a <p>
    const onlyBare = Array.from(editorEl.childNodes).every(
      (n) =>
        n.nodeType === Node.TEXT_NODE ||
        (n.nodeType === Node.ELEMENT_NODE &&
          (n as HTMLElement).tagName.toUpperCase() === "BR")
    );
    if (onlyBare) {
      const p = document.createElement("p");
      while (editorEl.firstChild) {
        p.appendChild(editorEl.firstChild);
      }
      if (!p.textContent && !p.querySelector("br")) {
        p.appendChild(document.createElement("br"));
      }
      editorEl.appendChild(p);
      placeCaretAtEndOfNode(p);
    }
  }

  function restoreOrFocusEditor(): Range | null {
    const editorEl = editorRef.current;
    if (!editorEl) return null;

    editorEl.focus({ preventScroll: true });
    ensureNonEmptyEditorStructure(editorEl);

    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      // Ignore
    }

    const sel = window.getSelection();
    if (!sel) return null;

    if (sel.rangeCount > 0 && editorEl.contains(sel.getRangeAt(0).startContainer)) {
      const current = sel.getRangeAt(0);
      savedRangeRef.current = current.cloneRange();
      return current;
    }

    if (
      savedRangeRef.current &&
      savedRangeRef.current.startContainer.isConnected &&
      editorEl.contains(savedRangeRef.current.startContainer)
    ) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      return savedRangeRef.current;
    }

    // Fallback: place caret at end of last editable block
    const lastChild = editorEl.lastElementChild;
    if (lastChild && lastChild.getAttribute("data-tc-media") !== "true") {
      placeCaretAtEndOfNode(lastChild);
    } else {
      const p = createEmptyParagraph();
      editorEl.appendChild(p);
      placeCaretAtStartOfNode(p);
    }

    if (sel.rangeCount > 0) {
      const r = sel.getRangeAt(0);
      savedRangeRef.current = r.cloneRange();
      return r;
    }
    return null;
  }

  function splitOutOfInlineAncestor(
    ancestor: HTMLElement,
    range: Range
  ): Text {
    const afterRange = document.createRange();
    afterRange.setStart(range.startContainer, range.startOffset);
    afterRange.setEnd(ancestor, ancestor.childNodes.length);
    const afterFragment = afterRange.extractContents();

    const parent = ancestor.parentNode;
    const spacer = document.createTextNode("");

    if (parent) {
      const afterHasContent =
        (afterFragment.textContent?.length ?? 0) > 0 ||
        afterFragment.querySelector("*") !== null;

      if (afterHasContent) {
        const cloneAfter = ancestor.cloneNode(false) as HTMLElement;
        cloneAfter.appendChild(afterFragment);
        parent.insertBefore(cloneAfter, ancestor.nextSibling);
        parent.insertBefore(spacer, cloneAfter);
      } else {
        parent.insertBefore(spacer, ancestor.nextSibling);
      }

      if (
        (ancestor.textContent?.length ?? 0) === 0 &&
        ancestor.querySelector("*") === null
      ) {
        parent.removeChild(ancestor);
      }
    }

    const sel = window.getSelection();
    if (sel) {
      const nextRange = document.createRange();
      nextRange.setStart(spacer, 0);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }

    return spacer;
  }

  function applySimpleCommand(command: "bold" | "italic" | "underline") {
    if (disabled || !inWriteMode) return;
    restoreOrFocusEditor();
    try {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(command, false);
    } catch {
      // Ignore
    }
    refreshActiveFormats();
    syncDomToValue();
  }

  function applyTextColor(hex: string | null) {
    if (disabled || !inWriteMode) return;
    setTextColorOpen(false);
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const range = restoreOrFocusEditor();
    if (!range) return;

    if (hex === null) {
      if (range.collapsed) {
        const coloredAncestor = findAncestorInEditor(
          range.startContainer,
          editorEl,
          isColoredElement
        );
        if (coloredAncestor) {
          splitOutOfInlineAncestor(coloredAncestor, range);
          try {
            document.execCommand("styleWithCSS", false, "false");
            document.execCommand("foreColor", false, "#121212");
          } catch {
            // Ignore
          }
          refreshActiveFormats();
          syncDomToValue();
        } else if (activeFormats.textColor) {
          try {
            document.execCommand("styleWithCSS", false, "false");
            document.execCommand("foreColor", false, "#121212");
          } catch {
            // Ignore
          }
          refreshActiveFormats();
        } else {
          showHint(
            isTelugu
              ? "రంగు తొలగించడానికి టెక్స్ట్‌ను ఎంచుకోండి"
              : "Select colored text to remove color"
          );
        }
        return;
      }

      try {
        document.execCommand("styleWithCSS", false, "false");
        document.execCommand("foreColor", false, "#121212");
      } catch {
        // Ignore
      }
      refreshActiveFormats();
      syncDomToValue();
      return;
    }

    setActiveTextColor(hex);
    try {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand("foreColor", false, hex);
    } catch {
      // Ignore
    }
    refreshActiveFormats();
    syncDomToValue();
  }

  function removeHighlightAtSelection() {
    const editorEl = editorRef.current;
    if (!editorEl) return;
    const range = restoreOrFocusEditor();
    if (!range) return;

    if (range.collapsed) {
      const markAncestor = findAncestorInEditor(
        range.startContainer,
        editorEl,
        isHighlightElement
      );
      if (markAncestor) {
        splitOutOfInlineAncestor(markAncestor, range);
      }
      try {
        document.execCommand("styleWithCSS", false, "true");
        document.execCommand("hiliteColor", false, "transparent");
        document.execCommand("styleWithCSS", false, "false");
      } catch {
        // Ignore
      }
      refreshActiveFormats();
      syncDomToValue();
      return;
    }

    const outerHighlight = findAncestorInEditor(
      range.commonAncestorContainer,
      editorEl,
      isHighlightElement
    );

    if (outerHighlight) {
      const beforeRange = document.createRange();
      beforeRange.setStart(outerHighlight, 0);
      beforeRange.setEnd(range.startContainer, range.startOffset);
      const beforeFrag = beforeRange.cloneContents();

      const afterRange = document.createRange();
      afterRange.setStart(range.endContainer, range.endOffset);
      afterRange.setEnd(outerHighlight, outerHighlight.childNodes.length);
      const afterFrag = afterRange.cloneContents();

      const midFrag = range.extractContents();
      const tempWrap = document.createElement("div");
      tempWrap.appendChild(midFrag);
      tempWrap.querySelectorAll("mark, span").forEach((node) => {
        const el = node as HTMLElement;
        if (el.tagName.toUpperCase() === "MARK") {
          unwrapElementPreservingChildren(el);
        } else if (el.style?.backgroundColor) {
          el.style.backgroundColor = "";
          if (!el.getAttribute("style")?.trim()) {
            el.removeAttribute("style");
          }
          if (el.attributes.length === 0) {
            unwrapElementPreservingChildren(el);
          }
        }
      });

      const parent = outerHighlight.parentNode;
      if (parent) {
        const insertPoint = outerHighlight.nextSibling;
        if ((beforeFrag.textContent?.length ?? 0) > 0) {
          const leftEl = outerHighlight.cloneNode(false) as HTMLElement;
          leftEl.appendChild(beforeFrag);
          parent.insertBefore(leftEl, insertPoint);
        }

        const firstMid = tempWrap.firstChild;
        const lastMid = tempWrap.lastChild;
        while (tempWrap.firstChild) {
          parent.insertBefore(tempWrap.firstChild, insertPoint);
        }

        if ((afterFrag.textContent?.length ?? 0) > 0) {
          const rightEl = outerHighlight.cloneNode(false) as HTMLElement;
          rightEl.appendChild(afterFrag);
          parent.insertBefore(rightEl, insertPoint);
        }

        parent.removeChild(outerHighlight);

        if (firstMid && lastMid) {
          const sel = window.getSelection();
          if (sel) {
            const nextRange = document.createRange();
            nextRange.setStartBefore(firstMid);
            nextRange.setEndAfter(lastMid);
            sel.removeAllRanges();
            sel.addRange(nextRange);
          }
        }
      }
    } else {
      const marks = Array.from(editorEl.querySelectorAll("mark, span"));
      for (const node of marks) {
        const el = node as HTMLElement;
        if (!isHighlightElement(el)) continue;
        if (!range.intersectsNode(el)) continue;

        if (
          range.comparePoint(el, 0) >= 0 &&
          range.comparePoint(el, el.childNodes.length) <= 0
        ) {
          if (el.tagName.toUpperCase() === "MARK") {
            unwrapElementPreservingChildren(el);
          } else {
            el.style.backgroundColor = "";
            if (!el.getAttribute("style")?.trim()) {
              el.removeAttribute("style");
            }
          }
        }
      }
      try {
        document.execCommand("styleWithCSS", false, "true");
        document.execCommand("hiliteColor", false, "transparent");
        document.execCommand("styleWithCSS", false, "false");
      } catch {
        // Ignore
      }
    }

    refreshActiveFormats();
    syncDomToValue();
  }

  function applyHighlightColor(hex: string | null | "remove") {
    if (disabled || !inWriteMode) return;
    setHighlightMenuOpen(false);

    if (hex === "remove") {
      const editorEl = editorRef.current;
      const range = restoreOrFocusEditor();
      if (!editorEl || !range) return;

      if (range.collapsed && !activeFormats.highlight) {
        showHint(
          isTelugu
            ? "హైలైట్ తొలగించడానికి టెక్స్ట్‌ను ఎంచుకోండి"
            : "Select highlighted text to remove highlight"
        );
        return;
      }
      removeHighlightAtSelection();
      return;
    }

    const editorEl = editorRef.current;
    if (!editorEl) return;
    const range = restoreOrFocusEditor();
    if (!range) return;

    const targetBg = hex ?? "#fde68a";

    if (range.collapsed) {
      const existingMark = findAncestorInEditor(
        range.startContainer,
        editorEl,
        isHighlightElement
      );
      if (existingMark) {
        splitOutOfInlineAncestor(existingMark, range);
      }
    }

    try {
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand("hiliteColor", false, targetBg);
      document.execCommand("styleWithCSS", false, "false");
    } catch {
      // Ignore
    }

    refreshActiveFormats();
    syncDomToValue();
  }

  function handleToolbarHighlightToggle() {
    if (disabled || !inWriteMode) return;
    setHighlightMenuOpen(false);
    restoreOrFocusEditor();
    if (activeFormats.highlight !== null) {
      removeHighlightAtSelection();
    } else {
      applyHighlightColor(null);
    }
  }

  function applyCaseTransform(mode: CaseMode) {
    if (disabled || !inWriteMode) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const range = restoreOrFocusEditor();
    if (!range || range.collapsed) {
      showHint(
        isTelugu
          ? "కేస్ మార్చడానికి ముందు టెక్స్ట్‌ను ఎంచుకోండి"
          : "Select text first to change case"
      );
      return;
    }

    const walker = document.createTreeWalker(
      editorEl,
      NodeFilter.SHOW_TEXT,
      null
    );
    const affected: Array<{ node: Text; start: number; end: number }> = [];

    let current = walker.nextNode();
    while (current) {
      const textNode = current as Text;
      if (range.intersectsNode(textNode) && (textNode.nodeValue?.length ?? 0) > 0) {
        const start =
          textNode === range.startContainer ? range.startOffset : 0;
        const end =
          textNode === range.endContainer
            ? range.endOffset
            : textNode.nodeValue?.length ?? 0;
        if (end > start) {
          affected.push({ node: textNode, start, end });
        }
      }
      current = walker.nextNode();
    }

    if (affected.length === 0) {
      showHint(
        isTelugu
          ? "కేస్ మార్చడానికి ముందు టెక్స్ట్‌ను ఎంచుకోండి"
          : "Select text first to change case"
      );
      return;
    }

    for (const item of affected) {
      const raw = item.node.nodeValue ?? "";
      const slice = raw.slice(item.start, item.end);
      const transformed =
        mode === "upper"
          ? slice.toUpperCase()
          : mode === "lower"
            ? slice.toLowerCase()
            : toTitleCase(slice);
      item.node.nodeValue =
        raw.slice(0, item.start) + transformed + raw.slice(item.end);
      item.end = item.start + transformed.length;
    }

    const first = affected[0];
    const last = affected[affected.length - 1];
    const sel = window.getSelection();
    if (sel) {
      const nextRange = document.createRange();
      nextRange.setStart(first.node, first.start);
      nextRange.setEnd(last.node, last.end);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }

    syncDomToValue();
  }

  function getSelectedBlocksInEditor(
    editorEl: HTMLElement,
    range: Range
  ): HTMLElement[] {
    ensureNonEmptyEditorStructure(editorEl);
    const blocks: HTMLElement[] = [];

    for (const child of Array.from(editorEl.childNodes)) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      const tag = el.tagName.toUpperCase();
      if (el.getAttribute("data-tc-media") === "true" || tag === "HR") {
        continue;
      }
      if (range.intersectsNode(el)) {
        blocks.push(el);
      }
    }

    if (blocks.length === 0) {
      const top = getTopLevelChildInEditor(range.startContainer, editorEl);
      if (top && top.nodeType === Node.ELEMENT_NODE) {
        const el = top as HTMLElement;
        if (
          el.getAttribute("data-tc-media") !== "true" &&
          el.tagName.toUpperCase() !== "HR"
        ) {
          blocks.push(el);
        }
      }
    }

    return blocks;
  }

  function applyHeadingFormat(level: 2 | 3) {
    if (disabled || !inWriteMode) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    let range = restoreOrFocusEditor();
    if (!range) return;

    const listAncestor = findAncestorInEditor(
      range.startContainer,
      editorEl,
      (el) => el.tagName.toUpperCase() === "UL" || el.tagName.toUpperCase() === "OL"
    );
    if (listAncestor) {
      const cmd =
        listAncestor.tagName.toUpperCase() === "OL"
          ? "insertOrderedList"
          : "insertUnorderedList";
      try {
        document.execCommand(cmd, false);
      } catch {
        // Ignore
      }
      range = restoreOrFocusEditor() ?? range;
    }

    const blocks = getSelectedBlocksInEditor(editorEl, range);
    if (blocks.length === 0) return;

    const targetTag = level === 2 ? "H2" : "H3";
    const allAlreadyTarget = blocks.every(
      (b) => b.tagName.toUpperCase() === targetTag
    );
    const nextTagName = allAlreadyTarget ? "p" : targetTag.toLowerCase();

    const replaced: HTMLElement[] = [];
    for (const block of blocks) {
      const tag = block.tagName.toUpperCase();
      if (tag === "BLOCKQUOTE") {
        const children = Array.from(block.children);
        if (children.length > 0) {
          for (const child of children) {
            const nextEl = document.createElement(nextTagName);
            while (child.firstChild) {
              nextEl.appendChild(child.firstChild);
            }
            if (!nextEl.textContent && !nextEl.querySelector("br")) {
              nextEl.appendChild(document.createElement("br"));
            }
            editorEl.insertBefore(nextEl, block);
            replaced.push(nextEl);
          }
          editorEl.removeChild(block);
          continue;
        }
      }

      const nextEl = document.createElement(nextTagName);
      while (block.firstChild) {
        nextEl.appendChild(block.firstChild);
      }
      if (!nextEl.textContent && !nextEl.querySelector("br")) {
        nextEl.appendChild(document.createElement("br"));
      }
      editorEl.replaceChild(nextEl, block);
      replaced.push(nextEl);
    }

    if (replaced.length > 0) {
      placeCaretAtEndOfNode(replaced[replaced.length - 1]);
    }

    refreshActiveFormats();
    syncDomToValue();
  }

  function applyListFormat(kind: "ul" | "ol") {
    if (disabled || !inWriteMode) return;
    restoreOrFocusEditor();
    try {
      document.execCommand(
        kind === "ul" ? "insertUnorderedList" : "insertOrderedList",
        false
      );
    } catch {
      // Ignore
    }
    refreshActiveFormats();
    syncDomToValue();
  }

  function applyQuoteFormat() {
    if (disabled || !inWriteMode) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    let range = restoreOrFocusEditor();
    if (!range) return;

    const listAncestor = findAncestorInEditor(
      range.startContainer,
      editorEl,
      (el) => el.tagName.toUpperCase() === "UL" || el.tagName.toUpperCase() === "OL"
    );
    if (listAncestor) {
      const cmd =
        listAncestor.tagName.toUpperCase() === "OL"
          ? "insertOrderedList"
          : "insertUnorderedList";
      try {
        document.execCommand(cmd, false);
      } catch {
        // Ignore
      }
      range = restoreOrFocusEditor() ?? range;
    }

    const blocks = getSelectedBlocksInEditor(editorEl, range);
    if (blocks.length === 0) return;

    const allQuotes = blocks.every(
      (b) => b.tagName.toUpperCase() === "BLOCKQUOTE"
    );

    if (allQuotes) {
      let lastInserted: HTMLElement | null = null;
      for (const bq of blocks) {
        const innerBlocks = Array.from(bq.children);
        if (innerBlocks.length > 0) {
          for (const inner of innerBlocks) {
            const p = document.createElement("p");
            while (inner.firstChild) {
              p.appendChild(inner.firstChild);
            }
            if (!p.textContent && !p.querySelector("br")) {
              p.appendChild(document.createElement("br"));
            }
            editorEl.insertBefore(p, bq);
            lastInserted = p;
          }
        } else {
          const p = document.createElement("p");
          while (bq.firstChild) {
            p.appendChild(bq.firstChild);
          }
          if (!p.textContent && !p.querySelector("br")) {
            p.appendChild(document.createElement("br"));
          }
          editorEl.insertBefore(p, bq);
          lastInserted = p;
        }
        editorEl.removeChild(bq);
      }
      if (lastInserted) {
        placeCaretAtEndOfNode(lastInserted);
      }
    } else {
      const bq = document.createElement("blockquote");
      const firstBlock = blocks[0];
      editorEl.insertBefore(bq, firstBlock);

      for (const block of blocks) {
        if (block.tagName.toUpperCase() === "BLOCKQUOTE") {
          while (block.firstChild) {
            bq.appendChild(block.firstChild);
          }
          editorEl.removeChild(block);
        } else {
          const p = document.createElement("p");
          while (block.firstChild) {
            p.appendChild(block.firstChild);
          }
          if (!p.textContent && !p.querySelector("br")) {
            p.appendChild(document.createElement("br"));
          }
          bq.appendChild(p);
          editorEl.removeChild(block);
        }
      }

      if (bq.lastElementChild) {
        placeCaretAtEndOfNode(bq.lastElementChild);
      }
    }

    refreshActiveFormats();
    syncDomToValue();
  }

  function insertDivider() {
    if (disabled || !inWriteMode) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const range = restoreOrFocusEditor();
    const topChild = range
      ? getTopLevelChildInEditor(range.startContainer, editorEl)
      : editorEl.lastChild;

    const hr = document.createElement("hr");
    if (
      topChild &&
      topChild.nodeType === Node.ELEMENT_NODE &&
      (topChild as HTMLElement).tagName.toUpperCase() === "P" &&
      !(topChild as HTMLElement).textContent?.trim()
    ) {
      editorEl.insertBefore(hr, topChild);
      placeCaretAtStartOfNode(topChild);
    } else {
      const afterNode = topChild ? topChild.nextSibling : null;
      editorEl.insertBefore(hr, afterNode);
      const nextP = createEmptyParagraph();
      editorEl.insertBefore(nextP, hr.nextSibling);
      placeCaretAtStartOfNode(nextP);
    }

    refreshActiveFormats();
    syncDomToValue();
  }

  function insertMediaAtCursor(options: {
    url: string;
    kind: "image" | "video";
    caption?: string;
  }) {
    if (disabled) return;

    setMediaOpen(false);
    setMediaError(null);
    setMediaCaption("");
    setMediaUrlInput("");
    setUrlKind("auto");

    const editorEl = editorRef.current;
    if (!inWriteMode || !editorEl) {
      const token = formatInlineMediaToken(options);
      const base = value.trimEnd();
      const nextValue = base ? `${base}\n\n${token}` : token;
      lastEmittedValueRef.current = null;
      onChange(nextValue);
      setViewMode("write");
      return;
    }

    const range = restoreOrFocusEditor();
    const youtubeEmbedUrl =
      options.kind === "video" ? getYouTubeEmbedUrl(options.url) : null;
    const mediaCard = createMediaCardElement(
      options.kind === "video"
        ? {
            type: "video",
            url: options.url.trim(),
            caption: (options.caption ?? "").trim(),
            youtubeEmbedUrl,
          }
        : {
            type: "image",
            url: options.url.trim(),
            caption: (options.caption ?? "").trim(),
          },
      { isTelugu, disabled }
    );

    const topChild = range
      ? getTopLevelChildInEditor(range.startContainer, editorEl)
      : editorEl.lastChild;

    let nextTypingTarget: HTMLElement;
    if (
      topChild &&
      topChild.nodeType === Node.ELEMENT_NODE &&
      (topChild as HTMLElement).tagName.toUpperCase() === "P" &&
      !(topChild as HTMLElement).textContent?.trim()
    ) {
      editorEl.insertBefore(mediaCard, topChild);
      nextTypingTarget = topChild as HTMLElement;
    } else {
      const insertAfter = topChild ? topChild.nextSibling : null;
      editorEl.insertBefore(mediaCard, insertAfter);
      nextTypingTarget = createEmptyParagraph();
      editorEl.insertBefore(nextTypingTarget, mediaCard.nextSibling);
    }

    placeCaretAtStartOfNode(nextTypingTarget);
    mediaCard.scrollIntoView({ block: "nearest" });
    refreshActiveFormats();
    syncDomToValue();
  }

  useImperativeHandle(ref, () => ({
    insertMedia: insertMediaAtCursor,
  }));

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

  function handleEditorPaste(event: ClipboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const html = event.clipboardData?.getData("text/html") ?? "";
    const plain = event.clipboardData?.getData("text/plain") ?? "";

    if (!html && !plain) return;

    event.preventDefault();

    const fragment = html
      ? sanitizePastedHtmlToFragment(html, { isTelugu, disabled })
      : sanitizePlainTextPasteToFragment(plain, { isTelugu, disabled });

    const range = restoreOrFocusEditor();
    if (!range) return;

    if (!range.collapsed) {
      range.deleteContents();
    }

    const childElements = Array.from(fragment.childNodes);
    if (
      childElements.length === 1 &&
      childElements[0].nodeType === Node.ELEMENT_NODE &&
      (childElements[0] as HTMLElement).tagName.toUpperCase() === "P"
    ) {
      const currentBlock = getTopLevelChildInEditor(
        range.startContainer,
        editorEl
      ) as HTMLElement | null;
      const isCurrentEmptyP =
        currentBlock &&
        currentBlock.tagName?.toUpperCase() === "P" &&
        !currentBlock.textContent?.trim();
      if (!isCurrentEmptyP) {
        const singleP = childElements[0] as HTMLParagraphElement;
        const inlineFrag = document.createDocumentFragment();
        while (singleP.firstChild) {
          inlineFrag.appendChild(singleP.firstChild);
        }
        fragment.replaceChildren(inlineFrag);
      }
    }

    const hasBlockNodes = Array.from(fragment.childNodes).some(
      (n) =>
        n.nodeType === Node.ELEMENT_NODE &&
        /^(P|H2|H3|UL|OL|BLOCKQUOTE|HR|FIGURE)$/.test(
          (n as HTMLElement).tagName.toUpperCase()
        )
    );

    if (!hasBlockNodes) {
      const lastInserted = fragment.lastChild;
      range.insertNode(fragment);
      if (lastInserted) {
        placeCaretAtEndOfNode(lastInserted);
      }
    } else {
      const topChild = getTopLevelChildInEditor(range.startContainer, editorEl);
      let insertBeforeNode: Node | null = null;
      let lastInsertedBlock: Node | null = fragment.lastChild;

      if (
        topChild &&
        topChild.nodeType === Node.ELEMENT_NODE &&
        (topChild as HTMLElement).tagName.toUpperCase() === "P" &&
        !(topChild as HTMLElement).textContent?.trim()
      ) {
        insertBeforeNode = topChild.nextSibling;
        editorEl.removeChild(topChild);
      } else if (topChild) {
        const tailRange = document.createRange();
        tailRange.setStart(range.startContainer, range.startOffset);
        if (topChild.nodeType === Node.ELEMENT_NODE) {
          tailRange.setEnd(topChild, topChild.childNodes.length);
        } else {
          tailRange.setEndAfter(topChild);
        }
        const tailFrag = tailRange.extractContents();
        insertBeforeNode = topChild.nextSibling;
        if ((tailFrag.textContent?.trim().length ?? 0) > 0) {
          const tailP = document.createElement("p");
          tailP.appendChild(tailFrag);
          editorEl.insertBefore(tailP, insertBeforeNode);
          insertBeforeNode = tailP;
        }
      }

      editorEl.insertBefore(fragment, insertBeforeNode);
      if (lastInsertedBlock && lastInsertedBlock.nodeType === Node.ELEMENT_NODE) {
        const tag = (lastInsertedBlock as HTMLElement).tagName.toUpperCase();
        if (
          (lastInsertedBlock as HTMLElement).getAttribute("data-tc-media") ===
            "true" ||
          tag === "HR"
        ) {
          const nextP = createEmptyParagraph();
          editorEl.insertBefore(nextP, lastInsertedBlock.nextSibling);
          lastInsertedBlock = nextP;
        }
        placeCaretAtEndOfNode(lastInsertedBlock);
      }
    }

    ensureNonEmptyEditorStructure(editorEl);
    refreshActiveFormats();
    syncDomToValue();
  }

  function handleEditorClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const removeBtn = target.closest("[data-tc-remove-media='true']");
    if (removeBtn) {
      event.preventDefault();
      event.stopPropagation();
      const mediaCard = removeBtn.closest("[data-tc-media='true']");
      const editorEl = editorRef.current;
      if (mediaCard && editorEl && editorEl.contains(mediaCard)) {
        const nextSibling = mediaCard.nextElementSibling;
        const prevSibling = mediaCard.previousElementSibling;
        editorEl.removeChild(mediaCard);
        ensureNonEmptyEditorStructure(editorEl);
        if (nextSibling && nextSibling.getAttribute("data-tc-media") !== "true") {
          placeCaretAtStartOfNode(nextSibling);
        } else if (
          prevSibling &&
          prevSibling.getAttribute("data-tc-media") !== "true"
        ) {
          placeCaretAtEndOfNode(prevSibling);
        }
        refreshActiveFormats();
        syncDomToValue();
      }
      return;
    }

    refreshActiveFormats();
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const editorEl = editorRef.current;
    if (!editorEl) return;

    const mod = event.ctrlKey || event.metaKey;
    if (mod && !event.altKey) {
      const key = event.key.toLowerCase();
      if (key === "b") {
        event.preventDefault();
        applySimpleCommand("bold");
        return;
      }
      if (key === "i") {
        event.preventDefault();
        applySimpleCommand("italic");
        return;
      }
      if (key === "u") {
        event.preventDefault();
        applySimpleCommand("underline");
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const bq = findAncestorInEditor(
          range.startContainer,
          editorEl,
          (el) => el.tagName.toUpperCase() === "BLOCKQUOTE"
        );
        if (bq) {
          const currP = findAncestorInEditor(
            range.startContainer,
            bq,
            (el) => el.tagName.toUpperCase() === "P"
          );
          if (
            currP &&
            currP === bq.lastElementChild &&
            !currP.textContent?.trim()
          ) {
            event.preventDefault();
            if (bq.children.length <= 1) {
              const newP = createEmptyParagraph();
              editorEl.replaceChild(newP, bq);
              placeCaretAtStartOfNode(newP);
            } else {
              bq.removeChild(currP);
              const newP = createEmptyParagraph();
              editorEl.insertBefore(newP, bq.nextSibling);
              placeCaretAtStartOfNode(newP);
            }
            refreshActiveFormats();
            syncDomToValue();
            return;
          }
        }
      }
    }

    if (event.key === "Backspace") {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (range.collapsed) {
          const topChild = getTopLevelChildInEditor(
            range.startContainer,
            editorEl
          ) as HTMLElement | null;
          if (
            topChild &&
            topChild.tagName?.toUpperCase() === "P" &&
            !topChild.textContent?.trim() &&
            topChild.previousElementSibling
          ) {
            const prev = topChild.previousElementSibling as HTMLElement;
            if (
              prev.tagName.toUpperCase() === "HR" ||
              prev.getAttribute("data-tc-media") === "true"
            ) {
              event.preventDefault();
              editorEl.removeChild(prev);
              refreshActiveFormats();
              syncDomToValue();
            }
          }
        }
      }
    }
  }

  function handleToolbarMouseDown(event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
  }

  const toolbarBtnBase =
    "inline-flex h-7 items-center justify-center gap-1 rounded border px-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45";
  const getToolbarBtnClass = (isActive: boolean) =>
    cn(
      toolbarBtnBase,
      isActive
        ? "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
        : "border-transparent text-[#121212] hover:border-zinc-300 hover:bg-white hover:text-[#C8102E]"
    );
  const caseBtnClass =
    "inline-flex h-7 items-center justify-center rounded border border-zinc-200 bg-white px-2 text-[11px] font-bold tracking-tight text-zinc-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] disabled:cursor-not-allowed disabled:opacity-45";

  const showPlaceholder =
    !value.trim() && activeFormats.block === "p" && inWriteMode;
  const minHeightPx = Math.max(rows, 8) * 24;

  return (
    <div
      className={cn(
        "mt-1.5 rounded border border-zinc-200 bg-white transition-colors focus-within:border-[#C8102E] focus-within:ring-2 focus-within:ring-[#C8102E]/20",
        disabled && "bg-[#F4F4F5]",
        className
      )}
    >
      {/* Hidden form field retains native name + required form semantics */}
      {name && (
        <textarea
          name={name}
          value={value}
          readOnly
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
        />
      )}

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
            aria-pressed={activeFormats.bold}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applySimpleCommand("bold")}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
            className={getToolbarBtnClass(activeFormats.bold)}
          >
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.italic}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applySimpleCommand("italic")}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
            className={getToolbarBtnClass(activeFormats.italic)}
          >
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.underline}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applySimpleCommand("underline")}
            title="Underline (Ctrl+U)"
            aria-label="Underline"
            className={getToolbarBtnClass(activeFormats.underline)}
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
              onMouseDown={handleToolbarMouseDown}
              onClick={() => {
                setHighlightMenuOpen(false);
                setTextColorOpen((prev) => !prev);
              }}
              title="Text Color"
              aria-label="Text Color"
              className={getToolbarBtnClass(
                textColorOpen || activeFormats.textColor !== null
              )}
            >
              <span className="flex flex-col items-center leading-none">
                <span className="text-[12px] font-extrabold">A</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-[2.5px] w-3.5 rounded-full"
                  style={{
                    backgroundColor:
                      activeFormats.textColor ?? activeTextColor,
                  }}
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
                    const currentHex =
                      activeFormats.textColor ?? activeTextColor;
                    const isActive =
                      currentHex.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        role="menuitem"
                        title={`${swatch.label} (${swatch.hex})`}
                        aria-label={swatch.label}
                        onMouseDown={handleToolbarMouseDown}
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
                  onMouseDown={handleToolbarMouseDown}
                  onClick={() => applyTextColor(null)}
                  className="mt-2.5 flex w-full items-center justify-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-[#C8102E] hover:bg-white hover:text-[#C8102E]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Remove Color</span>
                </button>
              </div>
            )}
          </div>

          {/* Single-click Highlight Toggle + Multi-Color Picker */}
          <div className="relative inline-flex items-center">
            <button
              type="button"
              disabled={disabled || !inWriteMode}
              aria-pressed={activeFormats.highlight !== null}
              onMouseDown={handleToolbarMouseDown}
              onClick={handleToolbarHighlightToggle}
              title="Highlight / Marker (Yellow)"
              aria-label="Highlight"
              className={getToolbarBtnClass(activeFormats.highlight !== null)}
            >
              <span className="flex flex-col items-center leading-none">
                <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                {activeFormats.highlight && (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-[2.5px] w-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: activeFormats.highlight }}
                  />
                )}
              </span>
            </button>
            <button
              type="button"
              disabled={disabled || !inWriteMode}
              aria-expanded={highlightMenuOpen}
              aria-haspopup="menu"
              onMouseDown={handleToolbarMouseDown}
              onClick={() => {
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
                      onMouseDown={handleToolbarMouseDown}
                      onClick={() => applyHighlightColor(item.hex)}
                      className={cn(
                        "flex h-7 w-full items-center justify-center rounded border transition-transform hover:scale-105",
                        activeFormats.highlight?.toLowerCase() ===
                          item.swatch.toLowerCase()
                          ? "border-[#121212] ring-2 ring-[#C8102E]/40"
                          : "border-zinc-200"
                      )}
                      style={{ backgroundColor: item.swatch }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={handleToolbarMouseDown}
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
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyCaseTransform("upper")}
            title="Transform selected text to UPPERCASE"
            className={caseBtnClass}
          >
            UPPERCASE
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyCaseTransform("title")}
            title="Transform selected text to Title Case"
            className={caseBtnClass}
          >
            Title Case
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onMouseDown={handleToolbarMouseDown}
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
            aria-pressed={activeFormats.block === "h2"}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyHeadingFormat(2)}
            title="Subheading H2"
            aria-label="Subheading H2"
            className={getToolbarBtnClass(activeFormats.block === "h2")}
          >
            <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.block === "h3"}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyHeadingFormat(3)}
            title="Subheading H3"
            aria-label="Subheading H3"
            className={getToolbarBtnClass(activeFormats.block === "h3")}
          >
            <Heading3 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.block === "ul"}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyListFormat("ul")}
            title="Bullet List"
            aria-label="Bullet List"
            className={getToolbarBtnClass(activeFormats.block === "ul")}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.block === "ol"}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => applyListFormat("ol")}
            title="Numbered List"
            aria-label="Numbered List"
            className={getToolbarBtnClass(activeFormats.block === "ol")}
          >
            <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-pressed={activeFormats.block === "quote"}
            onMouseDown={handleToolbarMouseDown}
            onClick={applyQuoteFormat}
            title="Pull Quote / Blockquote"
            aria-label="Pull Quote"
            className={getToolbarBtnClass(activeFormats.block === "quote")}
          >
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={disabled || !inWriteMode}
            onMouseDown={handleToolbarMouseDown}
            onClick={insertDivider}
            title="Horizontal Divider"
            aria-label="Horizontal Divider"
            className={getToolbarBtnClass(false)}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span className="mx-1 h-4 w-px bg-zinc-300" aria-hidden="true" />

          {/* Insert Image / Video */}
          <button
            type="button"
            disabled={disabled || !inWriteMode}
            aria-expanded={mediaOpen}
            onMouseDown={handleToolbarMouseDown}
            onClick={() => {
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

        {/* Live Write / Preview / Source Toggle */}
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
            aria-selected={inPreviewMode}
            onClick={() => {
              setMediaOpen(false);
              setTextColorOpen(false);
              setHighlightMenuOpen(false);
              setViewMode("preview");
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors",
              inPreviewMode
                ? "bg-[#C8102E] text-white"
                : "text-zinc-600 hover:text-[#121212]"
            )}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inSourceMode}
            onClick={() => {
              setMediaOpen(false);
              setTextColorOpen(false);
              setHighlightMenuOpen(false);
              setViewMode("source");
            }}
            title="Inspect or edit Markdown source"
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors",
              inSourceMode
                ? "bg-zinc-700 text-white"
                : "text-zinc-600 hover:text-[#121212]"
            )}
          >
            <Code2 className="h-3 w-3" aria-hidden="true" />
            <span>Source</span>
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
              editorRef.current?.focus();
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
                editorRef.current?.focus();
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
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-[#C8102E]"
                    aria-hidden="true"
                  />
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

      {/* Editor Body: Live WYSIWYG Write Surface, Clean Newsroom Preview, or Source */}
      {inWriteMode && (
        <div className="relative">
          {showPlaceholder && placeholder && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 select-none px-4 py-3 text-sm text-zinc-400"
            >
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            id={id}
            role="textbox"
            aria-multiline="true"
            aria-required={required || undefined}
            aria-disabled={disabled || undefined}
            aria-label={
              isTelugu
                ? "తెలుగు వార్తా కథనం ఎడిటర్"
                : "Article rich text editor"
            }
            lang={lang}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={() => {
              if (isComposingRef.current) return;
              const editorEl = editorRef.current;
              if (editorEl && editorEl.childNodes.length === 0) {
                ensureNonEmptyEditorStructure(editorEl);
              }
              refreshActiveFormats();
              syncDomToValue();
            }}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              refreshActiveFormats();
              syncDomToValue();
            }}
            onFocus={() => {
              refreshActiveFormats();
              onEditorFocus?.();
            }}
            onBlur={() => {
              refreshActiveFormats();
              syncDomToValue();
            }}
            onKeyUp={refreshActiveFormats}
            onMouseUp={refreshActiveFormats}
            onClick={handleEditorClick}
            onKeyDown={handleEditorKeyDown}
            onPaste={handleEditorPaste}
            style={{ minHeight: `${minHeightPx}px` }}
            className={cn(
              "tc-wysiwyg-editor block w-full resize-y overflow-y-auto px-4 py-3 text-sm leading-relaxed text-[#121212] focus:outline-none sm:text-[15px]",
              isTelugu && "leading-[1.85]",
              disabled && "cursor-not-allowed bg-[#F4F4F5] text-zinc-600",
              textareaClassName
            )}
          />
        </div>
      )}

      {inPreviewMode && (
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
      )}

      {inSourceMode && (
        <textarea
          id={id ? `${id}-source` : undefined}
          lang={lang}
          rows={rows}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "block w-full resize-y border-0 bg-zinc-50/70 px-3.5 py-3 font-mono text-xs leading-relaxed text-[#121212] placeholder:text-zinc-400 focus:outline-none disabled:cursor-not-allowed disabled:text-zinc-600",
            textareaClassName
          )}
        />
      )}

      {/* Compact Formatting Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b border-t border-zinc-200 bg-[#F4F4F5]/60 px-3 py-1.5 text-[11px] text-zinc-500">
        <span>
          {isTelugu
            ? "షార్ట్‌కట్‌లు: Ctrl+B బొద్దు • Ctrl+I ఇటాలిక్ • Ctrl+U అండర్‌లైన్ • విజువల్ ఎడిటర్"
            : "Shortcuts: Ctrl+B Bold • Ctrl+I Italic • Ctrl+U Underline • Live Visual Editor"}
        </span>
        <span className="tabular-nums">{value.trim().length} chars</span>
      </div>
    </div>
  );
}
