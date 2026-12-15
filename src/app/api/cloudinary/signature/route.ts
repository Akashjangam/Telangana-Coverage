import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;
import {
  createCloudinaryUploadConfig,
  formatUploadError,
  getCloudinaryEnv,
  type CloudinaryResourceType,
} from "@/lib/cloudinary/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/utils/rate-limit";
import type { Profile } from "@/types/database";

export async function POST(request: NextRequest) {
  try {
    const cloudinaryEnv = getCloudinaryEnv();
    if (cloudinaryEnv.error) {
      return NextResponse.json(
        { error: cloudinaryEnv.error },
        { status: 500 }
      );
    }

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
      key: `cloudinary-sign:${user.id}:${clientIp}`,
      limit: 30,
      windowMs: 60_000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Signature rate limit exceeded. Try again in ${rate.retryAfterSeconds} seconds.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let requestedFolder = "";
    try {
      const body = (await request.json()) as {
        folder?: unknown;
        resourceType?: unknown;
      };
      if (typeof body?.folder === "string") {
        requestedFolder = body.folder;
      }
      if (
        typeof body?.resourceType === "string" &&
        body.resourceType.trim() !== "" &&
        body.resourceType.trim().toLowerCase() !== "image"
      ) {
        return NextResponse.json(
          {
            error:
              "Only image files (JPEG, PNG, WebP, GIF) are supported for upload. Videos must be added via YouTube URL.",
          },
          { status: 400 }
        );
      }
    } catch {
      // Allow empty JSON body -> default news-media folder & image resourceType
    }

    const folder =
      requestedFolder === "ad-banners" && profile.role === "owner"
        ? "telangana-coverage/ad-banners"
        : requestedFolder === "avatars"
          ? `telangana-coverage/avatars/${user.id}`
          : `telangana-coverage/news-media/${user.id}`;

    const resourceType: CloudinaryResourceType = "image";
    const payload = createCloudinaryUploadConfig(folder, resourceType);
    return NextResponse.json(payload);
  } catch (err) {
    const reason = formatUploadError(err);
    console.error("[cloudinary/signature] Error:", err);
    return NextResponse.json({ error: reason }, { status: 500 });
  }
}
