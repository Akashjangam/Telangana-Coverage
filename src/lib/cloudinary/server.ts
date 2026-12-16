import { createHash } from "node:crypto";

export type CloudinaryResourceType = "image";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  resourceType: "image";
}

export const ALLOWED_CLOUDINARY_IMAGE_FORMATS = "jpg,jpeg,png,webp,gif";

export interface CloudinaryClientUploadConfig {
  mode: "signed";
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
  resourceType: CloudinaryResourceType;
}

export const CLOUDINARY_URL_ERROR =
  "CLOUDINARY_URL is missing or invalid. Expected format: cloudinary://<api_key>:<api_secret>@<cloud_name>";

export interface CloudinaryEnvConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  error: string | null;
}

function readNormalizedCloudinaryUrl(value: string | undefined): string {
  let cleaned = value?.trim() || "";

  if (/^cloudinary_url\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^cloudinary_url\s*=/i, "").trim();
  }

  while (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  if (/^cloudinary_url\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^cloudinary_url\s*=/i, "").trim();
  }

  return cleaned;
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower === "api_key" ||
    lower === "api_secret" ||
    lower === "cloud_name" ||
    lower === "<api_key>" ||
    lower === "<api_secret>" ||
    lower === "<cloud_name>" ||
    lower.startsWith("your-") ||
    lower.includes("placeholder")
  );
}

/**
 * Parse Cloudinary credentials exclusively from `process.env.CLOUDINARY_URL`
 * (`cloudinary://<api_key>:<api_secret>@<cloud_name>`).
 */
export function getCloudinaryEnv(): CloudinaryEnvConfig {
  const rawUrl = readNormalizedCloudinaryUrl(process.env.CLOUDINARY_URL);
  if (!rawUrl || !rawUrl.toLowerCase().startsWith("cloudinary://")) {
    return {
      cloudName: "",
      apiKey: "",
      apiSecret: "",
      error: CLOUDINARY_URL_ERROR,
    };
  }

  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol !== "cloudinary:" ||
      parsed.port !== "" ||
      (parsed.pathname !== "" && parsed.pathname !== "/")
    ) {
      return {
        cloudName: "",
        apiKey: "",
        apiSecret: "",
        error: CLOUDINARY_URL_ERROR,
      };
    }

    const apiKey = safeDecodeURIComponent(parsed.username).trim();
    const apiSecret = safeDecodeURIComponent(parsed.password).trim();
    const cloudName = safeDecodeURIComponent(parsed.hostname).trim();

    if (
      isPlaceholderValue(apiKey) ||
      isPlaceholderValue(apiSecret) ||
      isPlaceholderValue(cloudName)
    ) {
      return {
        cloudName: "",
        apiKey: "",
        apiSecret: "",
        error: CLOUDINARY_URL_ERROR,
      };
    }

    return {
      cloudName,
      apiKey,
      apiSecret,
      error: null,
    };
  } catch {
    return {
      cloudName: "",
      apiKey: "",
      apiSecret: "",
      error: CLOUDINARY_URL_ERROR,
    };
  }
}

/**
 * Safely extract human-readable messages from Error instances, Cloudinary plain-object
 * error responses ({ message, http_code, error: { message } }), and Supabase errors.
 */
export function formatUploadError(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    const withCode = err as Error & { http_code?: unknown; statusCode?: unknown };
    const httpCode =
      typeof withCode.http_code === "number"
        ? withCode.http_code
        : typeof withCode.statusCode === "number"
          ? withCode.statusCode
          : null;
    return httpCode ? `[HTTP ${httpCode}] ${err.message.trim()}` : err.message.trim();
  }

  if (typeof err === "object" && err !== null) {
    const obj = err as Record<string, unknown>;
    const nestedError =
      typeof obj.error === "object" && obj.error !== null
        ? (obj.error as Record<string, unknown>)
        : null;

    const rawMessage =
      (typeof obj.message === "string" && obj.message.trim()) ||
      (nestedError &&
        typeof nestedError.message === "string" &&
        nestedError.message.trim()) ||
      (typeof obj.error === "string" && obj.error.trim()) ||
      "";

    const httpCode =
      typeof obj.http_code === "number"
        ? obj.http_code
        : typeof obj.statusCode === "number"
          ? obj.statusCode
          : nestedError && typeof nestedError.http_code === "number"
            ? nestedError.http_code
            : null;

    if (rawMessage) {
      return httpCode ? `[HTTP ${httpCode}] ${rawMessage}` : rawMessage;
    }

    try {
      const serialized = JSON.stringify(err);
      if (serialized && serialized !== "{}") {
        return serialized;
      }
    } catch {
      // Ignore JSON serialization error
    }
  }

  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }

  return "Unknown upload error.";
}

export function isCloudinarySignedConfigured(): boolean {
  return getCloudinaryEnv().error === null;
}

/**
 * Returns true when a valid `CLOUDINARY_URL` is configured.
 */
export function isCloudinaryConfigured(): boolean {
  return isCloudinarySignedConfigured();
}

function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const serialized = Object.keys(params)
    .filter((key) => {
      const value = params[key];
      return value !== undefined && value !== null && String(value) !== "";
    })
    .sort()
    .map((key) => `${key}=${String(params[key])}`)
    .join("&");

  return createHash("sha1")
    .update(`${serialized}${apiSecret}`, "utf8")
    .digest("hex");
}

function requireCloudinaryCredentials() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Cloudinary server helper cannot be invoked in a browser environment."
    );
  }

  const { cloudName, apiKey, apiSecret, error } = getCloudinaryEnv();
  if (error || !cloudName || !apiKey || !apiSecret) {
    throw new Error(error ?? CLOUDINARY_URL_ERROR);
  }

  return { cloudName, apiKey, apiSecret };
}

/**
 * Generate signed client upload parameters from `CLOUDINARY_URL`.
 */
export function createCloudinaryUploadConfig(
  folder: string,
  resourceType: CloudinaryResourceType = "image"
): CloudinaryClientUploadConfig {
  const { cloudName, apiKey, apiSecret } = requireCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = ALLOWED_CLOUDINARY_IMAGE_FORMATS;
  const signature = signCloudinaryParams(
    { allowed_formats: allowedFormats, folder, timestamp },
    apiSecret
  );

  return {
    mode: "signed",
    cloudName,
    apiKey,
    timestamp,
    folder,
    allowedFormats,
    signature,
    resourceType,
  };
}

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Upload an image Buffer to Cloudinary via direct HTTPS multipart POST
 * using signed credentials parsed from `CLOUDINARY_URL`.
 */
export async function uploadMediaBufferToCloudinary(
  buffer: Buffer,
  options: {
    folder: string;
    publicId?: string;
    mimeType?: string;
    resourceType?: CloudinaryResourceType;
  }
): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, apiSecret } = requireCloudinaryCredentials();

  const normalizedMime = options.mimeType?.trim().toLowerCase() || "image/jpeg";
  if (!(normalizedMime in MIME_TO_EXTENSION)) {
    const err = new Error(
      "Only image files (JPEG, PNG, WebP, GIF) are supported for upload. Videos must be added via YouTube URL."
    ) as Error & { http_code?: number };
    err.http_code = 400;
    throw err;
  }

  const extension = MIME_TO_EXTENSION[normalizedMime] ?? "jpg";

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], {
    type: normalizedMime,
  });
  formData.append(
    "file",
    blob,
    options.publicId ? `${options.publicId}.${extension}` : `upload.${extension}`
  );
  formData.append("folder", options.folder);
  formData.append("allowed_formats", ALLOWED_CLOUDINARY_IMAGE_FORMATS);
  if (options.publicId) {
    formData.append("public_id", options.publicId);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = {
    allowed_formats: ALLOWED_CLOUDINARY_IMAGE_FORMATS,
    folder: options.folder,
    timestamp,
    ...(options.publicId ? { public_id: options.publicId } : {}),
  };
  const signature = signCloudinaryParams(paramsToSign, apiSecret);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const rawText = await response.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
  } catch {
    parsed = null;
  }

  if (
    !response.ok ||
    !parsed ||
    typeof parsed.secure_url !== "string" ||
    typeof parsed.public_id !== "string"
  ) {
    const reason = parsed
      ? formatUploadError({ ...parsed, http_code: response.status })
      : rawText.trim() || `HTTP ${response.status}`;
    const err = new Error(`Cloudinary upload failed: ${reason}`) as Error & {
      http_code?: number;
    };
    err.http_code = response.status;
    throw err;
  }

  return {
    secureUrl: parsed.secure_url,
    publicId: parsed.public_id,
    width: typeof parsed.width === "number" ? parsed.width : 0,
    height: typeof parsed.height === "number" ? parsed.height : 0,
    resourceType: "image",
  };
}

export const uploadImageBufferToCloudinary = uploadMediaBufferToCloudinary;

/**
 * Delete an image or video asset from Cloudinary by its public_id.
 */
export async function deleteCloudinaryAsset(
  publicId: string,
  resourceType: "image" | "video" = "image"
): Promise<void> {
  const trimmedPublicId = publicId.trim();
  if (!trimmedPublicId || !isCloudinarySignedConfigured()) return;

  const { cloudName, apiKey, apiSecret } = requireCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: trimmedPublicId, timestamp },
    apiSecret
  );

  const formData = new FormData();
  formData.append("public_id", trimmedPublicId);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);

  const endpointResource = resourceType === "video" ? "video" : "image";
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${endpointResource}/destroy`,
    {
      method: "POST",
      body: formData,
    }
  );

  const rawText = await response.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const reason = parsed
      ? formatUploadError({ ...parsed, http_code: response.status })
      : rawText.trim() || `HTTP ${response.status}`;
    throw new Error(`Cloudinary destroy failed (HTTP ${response.status}): ${reason}`);
  }

  const destroyResult =
    typeof parsed?.result === "string" ? parsed.result.trim().toLowerCase() : "";
  if (destroyResult !== "ok" && destroyResult !== "not found") {
    const reason = parsed
      ? formatUploadError(parsed)
      : rawText.trim() || "Unexpected Cloudinary destroy response.";
    throw new Error(`Cloudinary destroy rejected deletion: ${reason}`);
  }
}
