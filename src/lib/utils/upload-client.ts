import { compressImageFileClient } from "@/lib/cloudinary/client-compress";

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const IMAGES_ONLY_CLIENT_ERROR =
  "Only JPG, PNG, WebP, and GIF images are supported for upload. Videos must be added via YouTube URL.";

export type UploadClientResult =
  | {
      ok: true;
      url: string;
      mediaId: string | null;
      publicId: string;
      resourceType: "image";
      mimeType: string;
    }
  | {
      ok: false;
      error: string;
    };

function resolveClientMimeType(file: File): string {
  const raw = file.type.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (ALLOWED_IMAGE_MIMES.has(raw)) {
    return raw;
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_TO_MIME[extension] ?? "image/jpeg";
}

export function validateClientMediaFile(
  file: File,
  _options?: { allowVideo?: boolean }
): string | null {
  void _options;

  if (file.size <= 0) {
    return "Selected image file is empty.";
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (file.type.toLowerCase().startsWith("video/") || !ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
    return IMAGES_ONLY_CLIENT_ERROR;
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${sizeMb} MB). Maximum allowed size is 10 MB.`;
  }

  if (file.type && !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase())) {
    return IMAGES_ONLY_CLIENT_ERROR;
  }

  return null;
}

export function validateClientImageFile(file: File): string | null {
  return validateClientMediaFile(file);
}

async function readParsedResponse(response: Response): Promise<{
  json: Record<string, unknown> | null;
  rawText: string;
}> {
  try {
    const rawText = await response.text();
    if (!rawText) return { json: null, rawText: "" };
    try {
      return {
        json: JSON.parse(rawText) as Record<string, unknown>,
        rawText,
      };
    } catch {
      return { json: null, rawText };
    }
  } catch {
    return { json: null, rawText: "" };
  }
}

type DirectUploadOutcome =
  | { kind: "result"; result: UploadClientResult }
  | { kind: "fallback" };

interface XhrUploadResult {
  status: number;
  responseText: string;
}

function postFormDataWithProgress(
  url: string,
  formData: FormData,
  onUploadProgress?: (fraction: number) => void
): Promise<XhrUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    if (xhr.upload && onUploadProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onUploadProgress(Math.min(1, Math.max(0, event.loaded / event.total)));
        }
      };
    }

    xhr.onload = () => {
      resolve({
        status: xhr.status,
        responseText: xhr.responseText ?? "",
      });
    };

    xhr.onerror = () => {
      reject(new Error("Network error during direct Cloudinary upload."));
    };

    xhr.onabort = () => {
      reject(new Error("Upload was aborted."));
    };

    xhr.send(formData);
  });
}

function safeParseJsonText(rawText: string): Record<string, unknown> | null {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function tryDirectCloudinaryUpload(
  file: File,
  folder?: "news-media" | "ad-banners" | "avatars",
  onProgress?: (percent: number) => void
): Promise<DirectUploadOutcome> {
  const resourceType = "image" as const;
  const resolvedMime = resolveClientMimeType(file);

  onProgress?.(10);

  let sigRes: Response;
  try {
    sigRes = await fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder: folder ?? "news-media",
        resourceType: "image",
      }),
    });
  } catch {
    return { kind: "fallback" };
  }

  onProgress?.(18);

  const { json: sigJson, rawText: sigRaw } = await readParsedResponse(sigRes);
  if (
    !sigRes.ok ||
    !sigJson ||
    typeof sigJson.cloudName !== "string" ||
    typeof sigJson.folder !== "string"
  ) {
    const msg =
      (typeof sigJson?.error === "string" && sigJson.error.trim()) ||
      (sigRaw.trim() ? sigRaw.trim().slice(0, 300) : "") ||
      `Unable to prepare Cloudinary upload signature (HTTP ${sigRes.status}).`;
    return { kind: "result", result: { ok: false, error: msg } };
  }

  const cloudForm = new FormData();
  cloudForm.append("file", file);
  cloudForm.append("folder", sigJson.folder);
  if (
    typeof sigJson.allowedFormats === "string" &&
    sigJson.allowedFormats.trim()
  ) {
    cloudForm.append("allowed_formats", sigJson.allowedFormats.trim());
  }

  if (
    typeof sigJson.apiKey === "string" &&
    typeof sigJson.signature === "string" &&
    (typeof sigJson.timestamp === "number" ||
      typeof sigJson.timestamp === "string")
  ) {
    cloudForm.append("api_key", sigJson.apiKey);
    cloudForm.append("timestamp", String(sigJson.timestamp));
    cloudForm.append("signature", sigJson.signature);
  } else {
    return {
      kind: "result",
      result: {
        ok: false,
        error: "Cloudinary upload configuration is incomplete.",
      },
    };
  }

  let xhrRes: XhrUploadResult;
  try {
    xhrRes = await postFormDataWithProgress(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(sigJson.cloudName)}/image/upload`,
      cloudForm,
      (fraction) => {
        const pct = Math.min(95, Math.round(18 + fraction * 77));
        onProgress?.(pct);
      }
    );
  } catch {
    // If browser firewall/adblocker blocks api.cloudinary.com, fall back to server upload
    return { kind: "fallback" };
  }

  const cloudRaw = xhrRes.responseText;
  const cloudJson = safeParseJsonText(cloudRaw);
  const cloudErrorObj =
    cloudJson && typeof cloudJson.error === "object" && cloudJson.error !== null
      ? (cloudJson.error as Record<string, unknown>)
      : null;

  if (
    xhrRes.status < 200 ||
    xhrRes.status >= 300 ||
    !cloudJson ||
    typeof cloudJson.secure_url !== "string" ||
    typeof cloudJson.public_id !== "string"
  ) {
    const exactCloudError =
      (typeof cloudErrorObj?.message === "string" &&
        cloudErrorObj.message.trim()) ||
      (typeof cloudJson?.error === "string" && cloudJson.error.trim()) ||
      (typeof cloudJson?.message === "string" && cloudJson.message.trim()) ||
      (cloudRaw.trim() ? cloudRaw.trim().slice(0, 300) : "") ||
      `Direct Cloudinary upload failed (HTTP ${xhrRes.status}).`;
    return {
      kind: "result",
      result: {
        ok: false,
        error: exactCloudError,
      },
    };
  }

  onProgress?.(97);

  const registerRes = await fetch("/api/reporter/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: cloudJson.secure_url,
      publicId: cloudJson.public_id,
      fileName: file.name,
      mimeType: resolvedMime,
      sizeBytes: file.size,
      width: typeof cloudJson.width === "number" ? cloudJson.width : undefined,
      height: typeof cloudJson.height === "number" ? cloudJson.height : undefined,
    }),
  });
  const { json: registerJson, rawText: registerRaw } =
    await readParsedResponse(registerRes);

  if (!registerRes.ok) {
    const registerError =
      (typeof registerJson?.error === "string" && registerJson.error.trim()) ||
      (registerRaw.trim() ? registerRaw.trim().slice(0, 300) : "") ||
      `Failed to register uploaded media (HTTP ${registerRes.status}).`;
    return {
      kind: "result",
      result: {
        ok: false,
        error: registerError,
      },
    };
  }

  onProgress?.(100);

  return {
    kind: "result",
    result: {
      ok: true,
      url: cloudJson.secure_url,
      publicId: cloudJson.public_id,
      mediaId:
        typeof registerJson?.mediaId === "string" ? registerJson.mediaId : null,
      resourceType,
      mimeType: resolvedMime,
    },
  };
}

/**
 * Shared client upload helper for Admin and Reporter portals.
 * Compresses large images client-side (maxWidth: 1600px, WebP/JPEG 0.82),
 * obtains a short-lived signature from `/api/cloudinary/sign`, uploads directly
 * from the browser to Cloudinary with real-time XHR progress (`onProgress`), and
 * falls back to `/api/reporter/upload` only when direct browser access fails.
 */
export async function uploadMediaViaApi(
  file: File,
  options?: {
    folder?: "news-media" | "ad-banners" | "avatars";
    allowVideo?: boolean;
    onProgress?: (percent: number) => void;
  }
): Promise<UploadClientResult> {
  const validationError = validateClientMediaFile(file);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  options?.onProgress?.(2);

  const uploadFile = await compressImageFileClient(file, {
    maxWidth: 1600,
    quality: 0.82,
  });
  const resolvedMime = resolveClientMimeType(uploadFile);

  options?.onProgress?.(8);

  try {
    const directAttempt = await tryDirectCloudinaryUpload(
      uploadFile,
      options?.folder,
      options?.onProgress
    );
    if (directAttempt.kind === "result") {
      return directAttempt.result;
    }

    const body = new FormData();
    body.append("file", uploadFile);
    if (options?.folder) {
      body.append("folder", options.folder);
    }

    const response = await fetch("/api/reporter/upload", {
      method: "POST",
      body,
    });

    const { json, rawText } = await readParsedResponse(response);

    if (!response.ok || !json || typeof json.url !== "string") {
      const errorMsg =
        (typeof json?.error === "string" && json.error.trim()) ||
        (typeof json?.message === "string" && json.message.trim()) ||
        (rawText.trim() ? rawText.trim().slice(0, 300) : "") ||
        `Upload failed (HTTP ${response.status}).`;
      return { ok: false, error: errorMsg };
    }

    options?.onProgress?.(100);

    return {
      ok: true,
      url: json.url,
      publicId: typeof json.publicId === "string" ? json.publicId : "",
      mediaId: typeof json.mediaId === "string" ? json.mediaId : null,
      resourceType: "image",
      mimeType: resolvedMime,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error while uploading media: ${err.message}`
          : "Network error while uploading media.",
    };
  }
}

export const uploadImageViaApi = uploadMediaViaApi;
