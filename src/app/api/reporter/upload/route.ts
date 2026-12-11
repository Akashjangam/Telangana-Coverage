import { NextResponse, type NextRequest } from "next/server";
import { uploadImageBufferToCloudinary } from "@/lib/cloudinary/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/utils/rate-limit";
import type { Profile } from "@/types/database";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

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

    const formData = await request.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File) || fileEntry.size === 0) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(fileEntry.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported." },
        { status: 400 }
      );
    }

    const { baseName, extension } = sanitizeBaseName(fileEntry.name);
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return NextResponse.json(
        { error: "Invalid image file extension." },
        { status: 400 }
      );
    }

    const requestedFolder = String(formData.get("folder") ?? "");
    const folder =
      requestedFolder === "ad-banners" && profile.role === "owner"
        ? "telangana-coverage/ad-banners"
        : `telangana-coverage/news-media/${user.id}`;

    const fileBuffer = Buffer.from(await fileEntry.arrayBuffer());
    const uploadResult = await uploadImageBufferToCloudinary(fileBuffer, {
      folder,
      publicId: `${Date.now()}-${baseName}`,
    });

    const { data: mediaRow, error: mediaInsertError } = await supabase
      .from("media")
      .insert({
        uploader_id: user.id,
        file_name: fileEntry.name,
        storage_path: uploadResult.publicId,
        public_url: uploadResult.secureUrl,
        mime_type: fileEntry.type,
        size_bytes: fileEntry.size,
        width: uploadResult.width || null,
        height: uploadResult.height || null,
      })
      .select("id")
      .single();

    if (mediaInsertError || !mediaRow) {
      return NextResponse.json(
        {
          url: uploadResult.secureUrl,
          publicId: uploadResult.publicId,
          mediaId: null,
          warning: "Image uploaded to Cloudinary, but failed to save media metadata.",
        },
        { status: 201 }
      );
    }

    return NextResponse.json({
      url: uploadResult.secureUrl,
      publicId: uploadResult.publicId,
      mediaId: mediaRow.id as string,
      width: uploadResult.width,
      height: uploadResult.height,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Upload failed. Verify Cloudinary environment configuration.",
      },
      { status: 500 }
    );
  }
}
