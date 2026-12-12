export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export type UploadClientResult =
  | {
      ok: true;
      url: string;
      mediaId: string | null;
      publicId: string;
    }
  | {
      ok: false;
      error: string;
    };

export function validateClientImageFile(file: File): string | null {
  if (file.size <= 0) {
    return "Selected image file is empty.";
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`;
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
    return "Only JPG, PNG, and WebP images are supported.";
  }

  if (file.type && !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase())) {
    return "Unsupported image format. Please choose a JPEG, PNG, or WebP file.";
  }

  return null;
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

async function tryDirectCloudinaryUpload(
  file: File,
  folder?: "news-media" | "ad-banners"
): Promise<DirectUploadOutcome> {
  let sigRes: Response;
  try {
    sigRes = await fetch("/api/cloudinary/signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder: folder ?? "news-media" }),
    });
  } catch {
    return { kind: "fallback" };
  }

  if (sigRes.status === 503) {
    return { kind: "fallback" };
  }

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

  if (sigJson.mode === "unsigned" && typeof sigJson.uploadPreset === "string") {
    cloudForm.append("upload_preset", sigJson.uploadPreset);
  } else if (
    typeof sigJson.apiKey === "string" &&
    typeof sigJson.signature === "string"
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

  let cloudRes: Response;
  try {
    cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(sigJson.cloudName)}/image/upload`,
      { method: "POST", body: cloudForm }
    );
  } catch {
    // If browser firewall/adblocker blocks api.cloudinary.com, fall back to server upload
    return { kind: "fallback" };
  }

  const { json: cloudJson, rawText: cloudRaw } =
    await readParsedResponse(cloudRes);
  const cloudErrorObj =
    cloudJson && typeof cloudJson.error === "object" && cloudJson.error !== null
      ? (cloudJson.error as Record<string, unknown>)
      : null;

  if (
    !cloudRes.ok ||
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
      `Direct Cloudinary upload failed (HTTP ${cloudRes.status}).`;
    return {
      kind: "result",
      result: {
        ok: false,
        error: exactCloudError,
      },
    };
  }

  const normalizedMime =
    file.type === "image/jpg" ? "image/jpeg" : file.type || "image/jpeg";

  const registerRes = await fetch("/api/reporter/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: cloudJson.secure_url,
      publicId: cloudJson.public_id,
      fileName: file.name,
      mimeType: normalizedMime,
      sizeBytes: file.size,
      width: typeof cloudJson.width === "number" ? cloudJson.width : undefined,
      height: typeof cloudJson.height === "number" ? cloudJson.height : undefined,
    }),
  });
  const { json: registerJson } = await readParsedResponse(registerRes);

  return {
    kind: "result",
    result: {
      ok: true,
      url: cloudJson.secure_url,
      publicId: cloudJson.public_id,
      mediaId:
        typeof registerJson?.mediaId === "string" ? registerJson.mediaId : null,
    },
  };
}

/**
 * Shared client upload helper for Admin and Reporter portals.
 * Validates file type/size locally, uploads directly to Cloudinary when configured
 * (bypassing serverless body size limits), and falls back to `/api/reporter/upload`
 * (Supabase Storage) when Cloudinary is not configured.
 */
export async function uploadImageViaApi(
  file: File,
  options?: { folder?: "news-media" | "ad-banners" }
): Promise<UploadClientResult> {
  const validationError = validateClientImageFile(file);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  try {
    const directAttempt = await tryDirectCloudinaryUpload(file, options?.folder);
    if (directAttempt.kind === "result") {
      return directAttempt.result;
    }

    const body = new FormData();
    body.append("file", file);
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

    return {
      ok: true,
      url: json.url,
      publicId: typeof json.publicId === "string" ? json.publicId : "",
      mediaId: typeof json.mediaId === "string" ? json.mediaId : null,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Network error while uploading image: ${err.message}`
          : "Network error while uploading image. Please check your connection.",
    };
  }
}
