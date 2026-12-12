import { v2 as cloudinary } from "cloudinary";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

export type CloudinaryClientUploadConfig =
  | {
      mode: "signed";
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
    }
  | {
      mode: "unsigned";
      cloudName: string;
      uploadPreset: string;
      folder: string;
    };

function readTrimmedEnv(value: string | undefined): string {
  return value?.trim() || "";
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower.startsWith("your-") ||
    lower.includes("placeholder")
  );
}

function getCloudinaryEnv() {
  const publicCloudName = readTrimmedEnv(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  );
  const serverCloudName = readTrimmedEnv(process.env.CLOUDINARY_CLOUD_NAME);
  const cloudName = !isPlaceholderValue(publicCloudName)
    ? publicCloudName
    : !isPlaceholderValue(serverCloudName)
      ? serverCloudName
      : publicCloudName || serverCloudName;

  const uploadPreset = readTrimmedEnv(
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  );

  const serverApiKey = readTrimmedEnv(process.env.CLOUDINARY_API_KEY);
  const publicApiKey = readTrimmedEnv(
    process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY
  );
  const apiKey = !isPlaceholderValue(serverApiKey)
    ? serverApiKey
    : !isPlaceholderValue(publicApiKey)
      ? publicApiKey
      : serverApiKey || publicApiKey;

  const apiSecret = readTrimmedEnv(process.env.CLOUDINARY_API_SECRET);
  return { cloudName, uploadPreset, apiKey, apiSecret };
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
  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();
  return (
    !isPlaceholderValue(cloudName) &&
    !isPlaceholderValue(apiKey) &&
    !isPlaceholderValue(apiSecret)
  );
}

export function isCloudinaryUnsignedConfigured(): boolean {
  const { cloudName, uploadPreset } = getCloudinaryEnv();
  return (
    !isPlaceholderValue(cloudName) && !isPlaceholderValue(uploadPreset)
  );
}

/**
 * Returns true when either signed credentials or an unsigned upload preset
 * are configured for Cloudinary. Otherwise uploads fall back to Supabase Storage.
 */
export function isCloudinaryConfigured(): boolean {
  return isCloudinarySignedConfigured() || isCloudinaryUnsignedConfigured();
}

function configureCloudinaryClient(requireSecret: boolean) {
  if (typeof window !== "undefined") {
    throw new Error(
      "Cloudinary server helper cannot be invoked in a browser environment."
    );
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();

  if (isPlaceholderValue(cloudName)) {
    throw new Error("Missing NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME.");
  }

  if (requireSecret) {
    if (isPlaceholderValue(apiKey) || isPlaceholderValue(apiSecret)) {
      throw new Error(
        "Missing CLOUDINARY_API_KEY (or NEXT_PUBLIC_CLOUDINARY_API_KEY) or CLOUDINARY_API_SECRET for signed Cloudinary upload."
      );
    }
  }

  cloudinary.config({
    cloud_name: cloudName,
    ...(apiKey ? { api_key: apiKey } : {}),
    ...(apiSecret ? { api_secret: apiSecret } : {}),
    secure: true,
  });

  return cloudinary;
}

/**
 * Generate client upload parameters (signed when API key + secret are configured,
 * or unsigned when NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET is configured).
 */
export function createCloudinaryUploadConfig(
  folder: string
): CloudinaryClientUploadConfig {
  const { cloudName, uploadPreset, apiKey, apiSecret } = getCloudinaryEnv();

  if (isCloudinarySignedConfigured()) {
    const client = configureCloudinaryClient(true);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = client.utils.api_sign_request(
      { folder, timestamp },
      apiSecret
    );

    return {
      mode: "signed",
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    };
  }

  if (isCloudinaryUnsignedConfigured()) {
    return {
      mode: "unsigned",
      cloudName,
      uploadPreset,
      folder,
    };
  }

  throw new Error(
    "Cloudinary is not configured. Provide signed credentials or NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET."
  );
}

/**
 * Upload an image Buffer to Cloudinary via direct HTTPS multipart POST using signed
 * credentials when available, or unsigned upload preset (`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`).
 */
export async function uploadImageBufferToCloudinary(
  buffer: Buffer,
  options: { folder: string; publicId?: string; mimeType?: string }
): Promise<CloudinaryUploadResult> {
  const useSigned = isCloudinarySignedConfigured();
  const { cloudName, uploadPreset, apiKey, apiSecret } = getCloudinaryEnv();

  if (isPlaceholderValue(cloudName)) {
    throw new Error("Missing NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME.");
  }

  if (!useSigned && !isCloudinaryUnsignedConfigured()) {
    throw new Error(
      "Cloudinary is not configured (missing signed keys or NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)."
    );
  }

  const formData = new FormData();
  const extension =
    options.mimeType === "image/png"
      ? "png"
      : options.mimeType === "image/webp"
        ? "webp"
        : "jpg";
  const blob = new Blob([new Uint8Array(buffer)], {
    type: options.mimeType || "image/jpeg",
  });
  formData.append(
    "file",
    blob,
    options.publicId ? `${options.publicId}.${extension}` : `upload.${extension}`
  );
  formData.append("folder", options.folder);
  if (options.publicId) {
    formData.append("public_id", options.publicId);
  }

  if (useSigned) {
    const client = configureCloudinaryClient(true);
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign: Record<string, string | number> = {
      folder: options.folder,
      timestamp,
      ...(options.publicId ? { public_id: options.publicId } : {}),
    };
    const signature = client.utils.api_sign_request(paramsToSign, apiSecret);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);
  } else {
    formData.append("upload_preset", uploadPreset);
  }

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
  };
}

/**
 * Delete an image asset from Cloudinary by its public_id.
 */
export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!publicId.trim() || !isCloudinarySignedConfigured()) return;
  const client = configureCloudinaryClient(true);
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
