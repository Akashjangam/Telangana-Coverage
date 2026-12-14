export interface ClientImageCompressionOptions {
  maxWidth?: number;
  quality?: number;
}

const SKIP_COMPRESS_BYTES = 180 * 1024; // ~180 KB already web-ready when within maxWidth

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

async function decodeImageDimensions(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to decode image."));
    };
    img.src = objectUrl;
  });
}

function replaceFileExtension(fileName: string, nextExt: string): string {
  const stem = fileName.replace(/\.[^/.]+$/, "").trim() || "image";
  return `${stem}.${nextExt}`;
}

/**
 * Compress and resize raster images client-side via HTML5 Canvas (`maxWidth: 1600`,
 * WebP/JPEG quality `0.82`) so large photos shrink dramatically before transfer.
 * Skips videos, animated GIFs, SVGs, and already compact web images.
 */
export async function compressImageFileClient(
  file: File,
  options?: ClientImageCompressionOptions
): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }

  const mime = file.type.toLowerCase();
  if (
    !mime.startsWith("image/") ||
    mime === "image/gif" ||
    mime === "image/svg+xml"
  ) {
    return file;
  }

  const maxWidth = options?.maxWidth ?? 1600;
  const quality = options?.quality ?? 0.82;

  let decoded: Awaited<ReturnType<typeof decodeImageDimensions>> | null = null;
  try {
    decoded = await decodeImageDimensions(file);
    const { width, height } = decoded;

    if (width <= 0 || height <= 0) {
      return file;
    }

    const needsResize = width > maxWidth;
    if (
      !needsResize &&
      file.size <= SKIP_COMPRESS_BYTES &&
      (mime === "image/webp" || mime === "image/jpeg")
    ) {
      return file;
    }

    const targetWidth = needsResize ? maxWidth : width;
    const targetHeight = Math.max(1, Math.round((height * targetWidth) / width));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    decoded.draw(ctx, targetWidth, targetHeight);

    let compressedBlob = await canvasToBlob(canvas, "image/webp", quality);
    let outputMime = "image/webp";
    let outputExt = "webp";

    if (!compressedBlob || compressedBlob.type !== "image/webp") {
      compressedBlob = await canvasToBlob(canvas, "image/jpeg", quality);
      outputMime = "image/jpeg";
      outputExt = "jpg";
    }

    if (!compressedBlob || compressedBlob.size === 0) {
      return file;
    }

    if (!needsResize && compressedBlob.size >= file.size) {
      return file;
    }

    return new File([compressedBlob], replaceFileExtension(file.name, outputExt), {
      type: outputMime,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    decoded?.cleanup();
  }
}
