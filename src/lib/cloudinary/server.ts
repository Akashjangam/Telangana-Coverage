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
 * Upload an image Buffer to Cloudinary using signed credentials when available,
 * or unsigned upload preset (`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`) otherwise.
 */
export async function uploadImageBufferToCloudinary(
  buffer: Buffer,
  options: { folder: string; publicId?: string }
): Promise<CloudinaryUploadResult> {
  const useSigned = isCloudinarySignedConfigured();
  const { uploadPreset } = getCloudinaryEnv();

  if (!useSigned && !isCloudinaryUnsignedConfigured()) {
    throw new Error(
      "Cloudinary is not configured (missing signed keys or NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)."
    );
  }

  const client = configureCloudinaryClient(useSigned);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const callback = (error: unknown, result?: {
      secure_url: string;
      public_id: string;
      width?: number;
      height?: number;
    }) => {
      if (error || !result) {
        const reason = error
          ? formatUploadError(error)
          : "Cloudinary upload returned an empty response.";
        reject(new Error(`Cloudinary upload failed: ${reason}`));
        return;
      }

      resolve({
        secureUrl: result.secure_url,
        publicId: result.public_id,
        width: result.width ?? 0,
        height: result.height ?? 0,
      });
    };

    const uploadOptions = {
      folder: options.folder,
      ...(options.publicId ? { public_id: options.publicId } : {}),
      resource_type: "image" as const,
      ...(useSigned
        ? { transformation: [{ quality: "auto", fetch_format: "auto" }] }
        : {}),
    };

    const uploadStream = useSigned
      ? client.uploader.upload_stream(uploadOptions, callback)
      : client.uploader.unsigned_upload_stream(
          uploadPreset,
          uploadOptions,
          callback
        );

    uploadStream.end(buffer);
  });
}

/**
 * Delete an image asset from Cloudinary by its public_id.
 */
export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!publicId.trim() || !isCloudinarySignedConfigured()) return;
  const client = configureCloudinaryClient(true);
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
