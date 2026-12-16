import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;
import {
  formatUploadError,
  getCloudinaryEnv,
  uploadMediaBufferToCloudinary,
} from "@/lib/cloudinary/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/utils/rate-limit";
import type { Profile } from "@/types/database";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const IMAGES_ONLY_ERROR =
  "Only image files (JPEG, PNG, WebP, GIF) are supported for upload. Videos must be added via YouTube URL.";

function sanitizeBaseName(originalName: string): {
  baseName: string;
  extension: string;
} {
  const parts = originalName.split(".");
  const ext = (parts.length > 1 ? parts.pop() : "")?.toLowerCase() ?? "";
  const stem = parts
    .join(".")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return {
    baseName: stem || "image",
    extension: ext,
  };
}

function normalizeMimeType(rawType: string, extension: string): string | null {
  const normalized = rawType.trim().toLowerCase();
  if (normalized === "image/jpg") return "image/jpeg";
  if (ALLOWED_IMAGE_MIMES.has(normalized)) return normalized;
  if (!normalized && extension in EXTENSION_TO_MIME) {
    return EXTENSION_TO_MIME[extension];
  }
  return null;
}

function matchesImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }

  return false;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    const profile = profileData as Pick<
      Profile,
      "id" | "role" | "is_active"
    > | null;

    if (
      profileError ||
      !profile ||
      !profile.is_active ||
      (profile.role !== "reporter" && profile.role !== "owner")
    ) {
      return NextResponse.json(
        { error: "Active reporter or owner role required." },
        { status: 403 }
      );
    }

    const clientIp = getClientIpFromHeaders(request.headers);
    const rate = checkRateLimit({
      key: `upload:${user.id}:${clientIp}`,
      limit: 20,
      windowMs: 60_000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Upload rate limit exceeded. Try again in ${rate.retryAfterSeconds} seconds.`,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
          },
        }
      );
    }

    // Optional JSON registration after direct signed Cloudinary upload
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON registration payload." },
          { status: 400 }
        );
      }

      const url = typeof body.url === "string" ? body.url.trim() : "";
      const publicId =
        typeof body.publicId === "string" ? body.publicId.trim() : "";
      const fileName =
        typeof body.fileName === "string" && body.fileName.trim()
          ? body.fileName.trim().slice(0, 200)
          : "image.jpg";
      const normalizedMimeInput =
        typeof body.mimeType === "string"
          ? body.mimeType.trim().toLowerCase() === "image/jpg"
            ? "image/jpeg"
            : body.mimeType.trim().toLowerCase()
          : "";
      if (normalizedMimeInput && !ALLOWED_IMAGE_MIMES.has(normalizedMimeInput)) {
        return NextResponse.json({ error: IMAGES_ONLY_ERROR }, { status: 400 });
      }

      const mimeType = normalizedMimeInput || "image/jpeg";
      const sizeBytes =
        typeof body.sizeBytes === "number" && body.sizeBytes > 0
          ? Math.min(body.sizeBytes, MAX_IMAGE_BYTES)
          : null;
      const width =
        typeof body.width === "number" && body.width > 0 ? body.width : null;
      const height =
        typeof body.height === "number" && body.height > 0 ? body.height : null;

      const cloudinaryEnv = getCloudinaryEnv();
      if (cloudinaryEnv.error) {
        return NextResponse.json(
          { error: cloudinaryEnv.error },
          { status: 500 }
        );
      }

      const expectedCloudUrlPrefix = `/${cloudinaryEnv.cloudName}/image/upload/`;
      let parsedUrl: URL | null = null;
      try {
        parsedUrl = new URL(url);
      } catch {
        parsedUrl = null;
      }

      const normalizedPathname = parsedUrl
        ? decodeURIComponent(parsedUrl.pathname)
        : "";
      const hasValidPublicIdChars =
        publicId.length > 0 &&
        !publicId.startsWith("/") &&
        !publicId.endsWith("/") &&
        !publicId.includes("..") &&
        !publicId.includes("\\");

      const allowedPrefixes =
        profile.role === "owner"
          ? [
              `telangana-coverage/news-media/${user.id}/`,
              `telangana-coverage/avatars/${user.id}/`,
              "telangana-coverage/ad-banners/",
            ]
          : [
              `telangana-coverage/news-media/${user.id}/`,
              `telangana-coverage/avatars/${user.id}/`,
            ];

      const hasAllowedPrefix = allowedPrefixes.some((prefix) =>
        publicId.startsWith(prefix)
      );

      const urlExtMatch = normalizedPathname.match(/\.([a-z0-9]+)$/i);
      const urlExt = urlExtMatch?.[1]?.toLowerCase() ?? "";
      const hasValidUrlExt = !urlExt || urlExt in EXTENSION_TO_MIME;

      const isVideoUploadUrl =
        url.includes("/video/upload/") || normalizedPathname.includes("/video/upload/");

      if (
        !parsedUrl ||
        parsedUrl.protocol !== "https:" ||
        parsedUrl.hostname !== "res.cloudinary.com" ||
        !normalizedPathname.startsWith(expectedCloudUrlPrefix) ||
        isVideoUploadUrl ||
        !hasValidUrlExt ||
        !hasValidPublicIdChars ||
        !hasAllowedPrefix ||
        !normalizedPathname.includes(`/${publicId}`)
      ) {
        return NextResponse.json(
          {
            error: isVideoUploadUrl
              ? IMAGES_ONLY_ERROR
              : "Invalid Cloudinary media reference.",
          },
          { status: 400 }
        );
      }

      const { data: mediaRow, error: mediaInsertError } = await supabase
        .from("media")
        .upsert(
          {
            uploader_id: user.id,
            file_name: fileName,
            storage_path: publicId,
            public_url: url,
            mime_type: mimeType,
            size_bytes: sizeBytes,
            width,
            height,
          },
          { onConflict: "storage_path" }
        )
        .select("id")
        .single();

      if (mediaInsertError) {
        console.error("[reporter/upload] public.media JSON registration failed:", {
          publicId,
          error: mediaInsertError,
        });
      }

      return NextResponse.json({
        url,
        publicId,
        mediaId: mediaInsertError ? null : (mediaRow?.id as string) ?? null,
        width: width ?? 0,
        height: height ?? 0,
        ...(mediaInsertError
          ? { warning: `Uploaded, but public.media insert failed: ${mediaInsertError.message}` }
          : {}),
      });
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart upload request." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File) || fileEntry.size === 0) {
      return NextResponse.json(
        { error: "No media file provided." },
        { status: 400 }
      );
    }

    const { baseName, extension } = sanitizeBaseName(fileEntry.name);
    if (!(extension in EXTENSION_TO_MIME)) {
      return NextResponse.json(
        { error: IMAGES_ONLY_ERROR },
        { status: 400 }
      );
    }

    const resolvedMimeType = normalizeMimeType(fileEntry.type, extension);
    if (!resolvedMimeType) {
      return NextResponse.json(
        { error: IMAGES_ONLY_ERROR },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Image must be 10 MB or smaller." },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await fileEntry.arrayBuffer());
    if (!matchesImageMagicBytes(fileBuffer, resolvedMimeType)) {
      return NextResponse.json(
        { error: "File content does not match a valid supported image (JPEG, PNG, WebP, or GIF)." },
        { status: 400 }
      );
    }

    const requestedFolder = String(formData.get("folder") ?? "");
    const isAdBanner =
      requestedFolder === "ad-banners" && profile.role === "owner";

    let publicUrl = "";
    let storagePath = "";
    let width: number | null = null;
    let height: number | null = null;

    const cloudinaryEnv = getCloudinaryEnv();
    if (cloudinaryEnv.error) {
      return NextResponse.json(
        { error: cloudinaryEnv.error },
        { status: 500 }
      );
    }

    const folder = isAdBanner
      ? "telangana-coverage/ad-banners"
      : requestedFolder === "avatars"
        ? `telangana-coverage/avatars/${user.id}`
        : `telangana-coverage/news-media/${user.id}`;
    try {
      const uploadResult = await uploadMediaBufferToCloudinary(fileBuffer, {
        folder,
        publicId: `${Date.now()}-${baseName}`,
        mimeType: resolvedMimeType,
        resourceType: "image",
      });
      publicUrl = uploadResult.secureUrl;
      storagePath = uploadResult.publicId;
      width = uploadResult.width || null;
      height = uploadResult.height || null;
    } catch (cloudinaryErr) {
      const reason = formatUploadError(cloudinaryErr);
      const maybeHttpCode = (cloudinaryErr as { http_code?: unknown } | null)
        ?.http_code;
      const statusCode =
        typeof maybeHttpCode === "number" &&
        maybeHttpCode >= 400 &&
        maybeHttpCode < 500
          ? maybeHttpCode
          : 500;
      console.error("[reporter/upload] Cloudinary upload error:", {
        folder,
        statusCode,
        reason,
        raw: cloudinaryErr,
      });
      return NextResponse.json({ error: reason }, { status: statusCode });
    }

    const { data: mediaRow, error: mediaInsertError } = await supabase
      .from("media")
      .upsert(
        {
          uploader_id: user.id,
          file_name: fileEntry.name,
          storage_path: storagePath,
          public_url: publicUrl,
          mime_type: resolvedMimeType,
          size_bytes: fileEntry.size,
          width,
          height,
        },
        { onConflict: "storage_path" }
      )
      .select("id")
      .single();

    if (mediaInsertError || !mediaRow) {
      const dbMessage = mediaInsertError?.message || "No row returned.";
      console.error("[reporter/upload] public.media insert failed:", {
        storagePath,
        error: mediaInsertError,
      });
      return NextResponse.json(
        {
          url: publicUrl,
          publicId: storagePath,
          mediaId: null,
          warning: `Image uploaded, but failed to save public.media record: ${dbMessage}`,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({
      url: publicUrl,
      publicId: storagePath,
      mediaId: mediaRow.id as string,
      width: width ?? 0,
      height: height ?? 0,
    });
  } catch (err) {
    const reason = formatUploadError(err);
    console.error("[reporter/upload] Unhandled upload error:", err);
    return NextResponse.json({ error: reason }, { status: 500 });
  }
}
