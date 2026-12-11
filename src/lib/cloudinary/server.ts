import { v2 as cloudinary } from "cloudinary";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

function configureCloudinary() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Cloudinary server helper cannot be invoked in a browser environment."
    );
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Missing Cloudinary configuration (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, NEXT_PUBLIC_CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET)."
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
  if (!publicId.trim()) return;
  const client = configureCloudinary();
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
