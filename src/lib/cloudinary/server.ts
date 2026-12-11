import { v2 as cloudinary } from "cloudinary";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

export interface CloudinarySignaturePayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

function getCloudinaryCredentials() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "";
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY?.trim() || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  return { cloudName, apiKey, apiSecret };
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower.startsWith("your-") ||
    lower.includes("placeholder") ||
    lower === "root"
  );
}

/**
 * Returns true when valid Cloudinary server credentials are present.
 * When false, media uploads fall back cleanly to Supabase Storage buckets.
 */
export function isCloudinaryConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return (
    !isPlaceholderValue(cloudName) &&
    !isPlaceholderValue(apiKey) &&
    !isPlaceholderValue(apiSecret)
  );
}

function configureCloudinary() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Cloudinary server helper cannot be invoked in a browser environment."
    );
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();

  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Missing or invalid Cloudinary configuration (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, NEXT_PUBLIC_CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET)."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

/**
 * Generate signed upload parameters for direct browser-to-Cloudinary uploads
 * without relying on an unsigned upload preset.
 */
export function createCloudinaryUploadSignature(
  folder: string
): CloudinarySignaturePayload {
  const client = configureCloudinary();
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = client.utils.api_sign_request(
    { folder, timestamp },
    apiSecret
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
  };
}

/**
 * Upload an image Buffer to Cloudinary using a signed server-side upload stream
 * with automatic format and quality optimization.
 */
export async function uploadImageBufferToCloudinary(
  buffer: Buffer,
  options: { folder: string; publicId?: string }
): Promise<CloudinaryUploadResult> {
  const client = configureCloudinary();

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: options.folder,
        ...(options.publicId ? { public_id: options.publicId } : {}),
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(
            error ?? new Error("Cloudinary upload returned an empty response.")
          );
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width ?? 0,
          height: result.height ?? 0,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete an image asset from Cloudinary by its public_id.
 */
export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!publicId.trim() || !isCloudinaryConfigured()) return;
  const client = configureCloudinary();
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
