"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, Newspaper, Share2, X } from "lucide-react";
import { formatIstDateTime } from "@/lib/utils/date";
import { isVideoMediaUrl } from "@/lib/utils/media";
import { stripArticleFormatting } from "@/lib/utils/share";

export interface PaperClipArticleData {
  slug: string;
  title: string;
  subheadline?: string | null;
  content: string;
  featuredImageUrl?: string | null;
  isFallbackImage?: boolean;
  categoryName?: string | null;
  districtName?: string | null;
  publishedAt?: string | null;
  authorName?: string | null;
  articleUrl: string;
  logoUrl?: string | null;
}

interface PaperClipGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  article: PaperClipArticleData;
  whatsappShareText: string;
}

const CANVAS_WIDTH = 1080;
const MIN_CANVAS_HEIGHT = 1200;
const MAX_CANVAS_HEIGHT = 1650;
const CARD_PADDING_X = 56;
const CONTENT_WIDTH = CANVAS_WIDTH - CARD_PADDING_X * 2;
const DEFAULT_LOGO_PATH = "/images/telangana-coverage-logo.png";

function resolveSiteHostLabel(articleUrl: string): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || articleUrl.trim();
  try {
    const parsed = new URL(configured);
    return parsed.hostname.replace(/^www\./i, "") || "telanganacoverage.in";
  } catch {
    return "telanganacoverage.in";
  }
}

function toCorsSafeImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  try {
    const baseOrigin =
      typeof window !== "undefined" ? window.location.origin : "https://telanganacoverage.in";
    const resolved = new URL(trimmed, baseOrigin);

    // Append a cache-buster for external hosts so the browser never reuses an earlier
    // non-CORS cached response that would taint the Canvas on toBlob().
    const isSameOrigin =
      typeof window !== "undefined" && resolved.origin === window.location.origin;
    const isSignedUrl =
      resolved.searchParams.has("token") ||
      resolved.searchParams.has("X-Amz-Signature");

    if (!isSameOrigin && !isSignedUrl) {
      resolved.searchParams.set("tc_clip", "1");
    }

    return resolved.toString();
  } catch {
    return trimmed;
  }
}

function loadCorsSafeImage(
  rawUrl: string | null | undefined,
  timeoutMs = 7000
): Promise<HTMLImageElement | null> {
  const cleanUrl = rawUrl?.trim();
  if (!cleanUrl) return Promise.resolve(null);

  const safeSrc = toCorsSafeImageUrl(cleanUrl);
  if (!safeSrc) return Promise.resolve(null);

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";

    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);

    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = safeSrc;
  });
}

function cleanPlainParagraphs(rawContent: string): string[] {
  const stripped = stripArticleFormatting(rawContent)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');

  return stripped
    .split(/\n+/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

interface RenderClipInput {
  article: PaperClipArticleData;
  featuredImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
}

function renderPaperClippingCanvas({
  article,
  featuredImg,
  logoImg,
}: RenderClipInput): HTMLCanvasElement {
  const bodyFontFamily =
    typeof document !== "undefined"
      ? getComputedStyle(document.body).fontFamily ||
        '"Noto Sans Telugu", "Nirmala UI", "Gautami", system-ui, sans-serif'
      : '"Noto Sans Telugu", system-ui, sans-serif';

  const measureCanvas = document.createElement("canvas");
  measureCanvas.width = CANVAS_WIDTH;
  measureCanvas.height = 200;
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) {
    throw new Error("HTML5 Canvas 2D context is unavailable.");
  }

  const mastheadHeight = 132;
  const subBarHeight = 56;
  const topBlockEnd = 24 + mastheadHeight + subBarHeight;
  let cursorY = topBlockEnd + 34;

  // Headline layout
  const cleanTitle = stripArticleFormatting(article.title);
  const headlineFont = `700 44px ${bodyFontFamily}`;
  const headlineLineHeight = 64;
  mCtx.font = headlineFont;
  const headlineLines = wrapTextLines(mCtx, cleanTitle, CONTENT_WIDTH).slice(0, 4);
  cursorY += Math.max(1, headlineLines.length) * headlineLineHeight;

  // Optional Subheadline layout
  const cleanSubtitle = stripArticleFormatting(article.subheadline);
  const subtitleFont = `500 28px ${bodyFontFamily}`;
  const subtitleLineHeight = 42;
  let subtitleLines: string[] = [];
  if (cleanSubtitle && cleanSubtitle !== cleanTitle) {
    mCtx.font = subtitleFont;
    subtitleLines = wrapTextLines(mCtx, cleanSubtitle, CONTENT_WIDTH - 22).slice(
      0,
      3
    );
    if (subtitleLines.length > 0) {
      cursorY += 14 + subtitleLines.length * subtitleLineHeight;
    }
  }

  cursorY += 22;

  // Featured Photo block
  const photoHeight = featuredImg ? 450 : 0;
  if (featuredImg) {
    cursorY += photoHeight + 28;
  } else {
    cursorY += 12;
  }

  // Body paragraphs layout (bounded so total height stays within 1200–1650px)
  const footerHeight = 96;
  const bottomMargin = 28;
  const maxBodyBottomY = MAX_CANVAS_HEIGHT - footerHeight - bottomMargin - 20;

  const bodyFont = `400 26px ${bodyFontFamily}`;
  const bodyLineHeight = 44;
  const paragraphGap = 16;
  mCtx.font = bodyFont;

  const paragraphs = cleanPlainParagraphs(article.content);
  const renderedBodyBlocks: Array<{ lines: string[] }> = [];
  let truncatedBody = false;

  for (const para of paragraphs) {
    if (cursorY + bodyLineHeight > maxBodyBottomY) {
      truncatedBody = true;
      break;
    }

    const wrapped = wrapTextLines(mCtx, para, CONTENT_WIDTH);
    const acceptedLines: string[] = [];

    for (const line of wrapped) {
      if (cursorY + bodyLineHeight > maxBodyBottomY) {
        truncatedBody = true;
        break;
      }
      acceptedLines.push(line);
      cursorY += bodyLineHeight;
    }

    if (acceptedLines.length > 0) {
      renderedBodyBlocks.push({ lines: acceptedLines });
      cursorY += paragraphGap;
    }

    if (truncatedBody) break;
  }

  if (truncatedBody && renderedBodyBlocks.length > 0) {
    const lastBlock = renderedBodyBlocks[renderedBodyBlocks.length - 1];
    const lastLineIdx = lastBlock.lines.length - 1;
    const rawLast = lastBlock.lines[lastLineIdx].replace(/[.,…\s]+$/g, "");
    lastBlock.lines[lastLineIdx] = `${rawLast}…`;
  }

  const canvasHeight = Math.min(
    MAX_CANVAS_HEIGHT,
    Math.max(MIN_CANVAS_HEIGHT, cursorY + footerHeight + bottomMargin + 16)
  );

  // Allocate full-resolution clipping canvas
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = canvasHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize HTML5 Canvas renderer.");
  }

  // Warm newsprint base
  ctx.fillStyle = "#FAF8F3";
  ctx.fillRect(0, 0, CANVAS_WIDTH, canvasHeight);

  // Crisp inner white clipping sheet + classic double newspaper rule border
  const frameInset = 20;
  const frameW = CANVAS_WIDTH - frameInset * 2;
  const frameH = canvasHeight - frameInset * 2;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(frameInset, frameInset, frameW, frameH);

  ctx.strokeStyle = "#121212";
  ctx.lineWidth = 3;
  ctx.strokeRect(frameInset, frameInset, frameW, frameH);

  ctx.strokeStyle = "#C8102E";
  ctx.lineWidth = 1.25;
  ctx.strokeRect(
    frameInset + 7,
    frameInset + 7,
    frameW - 14,
    frameH - 14
  );

  // Top Masthead Banner
  const innerX = frameInset + 8;
  const innerY = frameInset + 8;
  const innerW = frameW - 16;

  ctx.fillStyle = "#121212";
  ctx.fillRect(innerX, innerY, innerW, mastheadHeight);

  // Top crimson ribbon accent
  ctx.fillStyle = "#C8102E";
  ctx.fillRect(innerX, innerY, innerW, 10);

  // Logo badge + masthead title
  const logoBadgeW = 210;
  const logoBadgeH = 74;
  const logoBadgeX = innerX + 28;
  const logoBadgeY = innerY + 34;

  if (logoImg) {
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRectPath(ctx, logoBadgeX, logoBadgeY, logoBadgeW, logoBadgeH, 6);
    ctx.fill();

    const maxLogoW = logoBadgeW - 20;
    const maxLogoH = logoBadgeH - 14;
    const logoRatio = Math.min(
      maxLogoW / logoImg.naturalWidth,
      maxLogoH / logoImg.naturalHeight
    );
    const drawW = logoImg.naturalWidth * logoRatio;
    const drawH = logoImg.naturalHeight * logoRatio;
    ctx.drawImage(
      logoImg,
      logoBadgeX + (logoBadgeW - drawW) / 2,
      logoBadgeY + (logoBadgeH - drawH) / 2,
      drawW,
      drawH
    );
  }

  const mastheadTextX = logoImg ? logoBadgeX + logoBadgeW + 24 : innerX + 28;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 28px ${bodyFontFamily}`;
  ctx.fillText("TELANGANA COVERAGE • తెలంగాణ కవరేజ్", mastheadTextX, innerY + 68);

  ctx.fillStyle = "#E4E4E7";
  ctx.font = `600 17px ${bodyFontFamily}`;
  ctx.fillText(
    "INDEPENDENT TELUGU DIGITAL E-PAPER CLIPPING • 33 DISTRICTS",
    mastheadTextX,
    innerY + 100
  );

  // Sub-bar: Category / District badge + IST Date
  const subBarY = innerY + mastheadHeight;
  ctx.fillStyle = "#F4F4F5";
  ctx.fillRect(innerX, subBarY, innerW, subBarHeight);

  ctx.strokeStyle = "#D4D4D8";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, subBarY + subBarHeight);
  ctx.lineTo(innerX + innerW, subBarY + subBarHeight);
  ctx.stroke();

  let badgeX = CARD_PADDING_X;
  const categoryLabel = article.categoryName?.trim();
  const districtLabel = article.districtName?.trim();

  ctx.font = `700 20px ${bodyFontFamily}`;
  if (categoryLabel) {
    const catWidth = ctx.measureText(categoryLabel).width + 26;
    ctx.fillStyle = "#C8102E";
    drawRoundedRectPath(ctx, badgeX, subBarY + 11, catWidth, 34, 4);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(categoryLabel, badgeX + 13, subBarY + 35);
    badgeX += catWidth + 10;
  }

  if (districtLabel) {
    const distWidth = ctx.measureText(districtLabel).width + 26;
    ctx.fillStyle = "#121212";
    drawRoundedRectPath(ctx, badgeX, subBarY + 11, distWidth, 34, 4);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(districtLabel, badgeX + 13, subBarY + 35);
  }

  const publishedLabel =
    formatIstDateTime(article.publishedAt, "en") ||
    formatIstDateTime(new Date(), "en");
  ctx.font = `600 19px ${bodyFontFamily}`;
  ctx.fillStyle = "#3F3F46";
  const dateWidth = ctx.measureText(publishedLabel).width;
  ctx.fillText(publishedLabel, CANVAS_WIDTH - CARD_PADDING_X - dateWidth, subBarY + 35);

  // Draw Headline Block
  let drawY = subBarY + subBarHeight + 34;

  ctx.font = headlineFont;
  ctx.fillStyle = "#121212";
  for (const line of headlineLines) {
    drawY += headlineLineHeight * 0.72;
    ctx.fillText(line, CARD_PADDING_X, drawY);
    drawY += headlineLineHeight * 0.28;
  }

  // Draw Subheadline
  if (subtitleLines.length > 0) {
    drawY += 14;
    const subStartY = drawY;
    ctx.font = subtitleFont;
    ctx.fillStyle = "#3F3F46";
    for (const line of subtitleLines) {
      drawY += subtitleLineHeight * 0.72;
      ctx.fillText(line, CARD_PADDING_X + 20, drawY);
      drawY += subtitleLineHeight * 0.28;
    }

    // Crimson left accent bar next to subheadline
    ctx.fillStyle = "#C8102E";
    ctx.fillRect(CARD_PADDING_X, subStartY + 6, 5, drawY - subStartY - 12);
  }

  drawY += 22;

  // Draw Featured Image or Hairline Rule
  if (featuredImg) {
    ctx.save();
    drawRoundedRectPath(ctx, CARD_PADDING_X, drawY, CONTENT_WIDTH, photoHeight, 6);
    ctx.clip();
    drawCoverImage(ctx, featuredImg, CARD_PADDING_X, drawY, CONTENT_WIDTH, photoHeight);
    ctx.restore();

    ctx.strokeStyle = "#D4D4D8";
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, CARD_PADDING_X, drawY, CONTENT_WIDTH, photoHeight, 6);
    ctx.stroke();

    drawY += photoHeight + 28;
  } else {
    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(CARD_PADDING_X, drawY);
    ctx.lineTo(CANVAS_WIDTH - CARD_PADDING_X, drawY);
    ctx.stroke();
    drawY += 20;
  }

  // Draw Telugu Story Body
  ctx.font = bodyFont;
  ctx.fillStyle = "#1F2937";
  for (const block of renderedBodyBlocks) {
    for (const line of block.lines) {
      drawY += bodyLineHeight * 0.72;
      ctx.fillText(line, CARD_PADDING_X, drawY);
      drawY += bodyLineHeight * 0.28;
    }
    drawY += paragraphGap;
  }

  // Newspaper Footer Bar (Double Rule at bottom)
  const footerTopY = canvasHeight - frameInset - 8 - footerHeight;
  ctx.fillStyle = "#FAF8F3";
  ctx.fillRect(innerX, footerTopY, innerW, footerHeight);

  // Double horizontal rule
  ctx.strokeStyle = "#121212";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerTopY);
  ctx.lineTo(innerX + innerW, footerTopY);
  ctx.stroke();

  ctx.strokeStyle = "#C8102E";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footerTopY + 5);
  ctx.lineTo(innerX + innerW, footerTopY + 5);
  ctx.stroke();

  const bylineLabel = article.authorName?.trim()
    ? `By ${article.authorName.trim()}`
    : "Telangana Coverage News Desk";
  const siteHost = resolveSiteHostLabel(article.articleUrl);
  const ctaLabel = `Read full story at ${siteHost}`;

  ctx.font = `700 22px ${bodyFontFamily}`;
  ctx.fillStyle = "#121212";
  ctx.fillText(bylineLabel, CARD_PADDING_X, footerTopY + 46);

  ctx.font = `500 18px ${bodyFontFamily}`;
  ctx.fillStyle = "#52525B";
  ctx.fillText("E-PAPER ARCHIVE CLIPPING", CARD_PADDING_X, footerTopY + 74);

  ctx.font = `700 22px ${bodyFontFamily}`;
  ctx.fillStyle = "#C8102E";
  const ctaWidth = ctx.measureText(ctaLabel).width;
  ctx.fillText(ctaLabel, CANVAS_WIDTH - CARD_PADDING_X - ctaWidth, footerTopY + 56);

  return canvas;
}

export function PaperClipGeneratorModal({
  open,
  onClose,
  article,
  whatsappShareText,
}: PaperClipGeneratorModalProps) {
  const [rendering, setRendering] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let activeObjectUrl: string | null = null;

    async function generate() {
      setRendering(true);
      setErrorMessage(null);
      setStatusMessage(null);
      setPngBlob(null);

      try {
        if (typeof document !== "undefined" && document.fonts?.ready) {
          await document.fonts.ready;
        }

        const candidateFeatured =
          article.featuredImageUrl &&
          !article.isFallbackImage &&
          !isVideoMediaUrl(article.featuredImageUrl)
            ? article.featuredImageUrl
            : null;

        const [featuredImg, configuredLogoImg] = await Promise.all([
          loadCorsSafeImage(candidateFeatured),
          loadCorsSafeImage(article.logoUrl || DEFAULT_LOGO_PATH),
        ]);

        const logoImg =
          configuredLogoImg ?? (await loadCorsSafeImage(DEFAULT_LOGO_PATH));

        if (cancelled) return;

        let canvas = renderPaperClippingCanvas({
          article,
          featuredImg,
          logoImg,
        });

        let blob: Blob | null = null;
        try {
          blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((out) => resolve(out), "image/png")
          );
        } catch {
          // If an unexpected tainted-canvas SecurityError occurs, retry safely without external image
          canvas = renderPaperClippingCanvas({
            article,
            featuredImg: null,
            logoImg: await loadCorsSafeImage(DEFAULT_LOGO_PATH),
          });
          blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((out) => resolve(out), "image/png")
          );
        }

        if (!blob) {
          throw new Error("Could not generate PNG paper clipping.");
        }

        if (cancelled) return;

        activeObjectUrl = URL.createObjectURL(blob);
        setPngBlob(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return activeObjectUrl;
        });
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Unable to render paper clipping right now."
          );
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }

    void generate();

    return () => {
      cancelled = true;
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
      }
    };
  }, [open, article]);

  if (!open) {
    return null;
  }

  const safeSlug =
    article.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "") || "telangana-coverage-story";
  const fileName = `${safeSlug}-paper-clip.png`;

  function triggerDownload(blob: Blob) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  function handleDownload() {
    if (!pngBlob) return;
    triggerDownload(pngBlob);
    setStatusMessage(`Downloaded ${fileName}`);
  }

  async function handleShareImage() {
    if (!pngBlob) return;
    setStatusMessage(null);

    const pngFile = new File([pngBlob], fileName, { type: "image/png" });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [pngFile] })
    ) {
      try {
        await navigator.share({
          files: [pngFile],
          title: article.title,
          text: whatsappShareText,
        });
        setStatusMessage("Paper clipping shared.");
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Fallback below if Web Share Level 2 fails
      }
    }

    triggerDownload(pngBlob);
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappShareText)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setStatusMessage(
      "Paper clipping downloaded and WhatsApp opened. Attach the saved PNG image in WhatsApp."
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-clip-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-[#121212] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-[#C8102E]" aria-hidden="true" />
            <h2
              id="paper-clip-modal-title"
              className="text-sm font-extrabold uppercase tracking-wide"
            >
              Instant Paper Clipping (E-Paper Card)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Paper Clipping modal"
            className="rounded p-1 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 overflow-y-auto bg-[#F4F4F5] p-4">
          {rendering && (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 text-sm font-medium text-zinc-600">
              <Loader2 className="h-6 w-6 animate-spin text-[#C8102E]" aria-hidden="true" />
              <span>Rendering Telugu E-Paper clipping...</span>
            </div>
          )}

          {!rendering && errorMessage && (
            <div className="rounded border border-[#C8102E]/40 bg-[#C8102E]/10 p-4 text-sm font-medium text-[#C8102E]">
              {errorMessage}
            </div>
          )}

          {!rendering && !errorMessage && previewUrl && (
            <div className="mx-auto max-w-md overflow-hidden rounded border border-zinc-300 bg-white shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={`E-Paper clipping preview for ${article.title}`}
                className="h-auto w-full object-contain"
              />
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="border-t border-zinc-200 bg-white px-4 py-3">
          {statusMessage && (
            <p className="mb-2.5 rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              {statusMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 transition-colors hover:border-[#121212] hover:text-[#121212]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={rendering || !pngBlob}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded border border-[#121212] bg-[#121212] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Paper Clip (PNG)</span>
            </button>
            <button
              type="button"
              disabled={rendering || !pngBlob}
              onClick={handleShareImage}
              className="inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Image</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
