"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { getAuthorInitials } from "@/lib/utils/author";
import {
  isExternalHttpUrl,
  optimizeCloudinaryImageUrl,
} from "@/lib/utils/media";

interface AuthorAvatarProps {
  name: string;
  avatarUrl: string | null | undefined;
  initials?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<AuthorAvatarProps["size"]>,
  { container: string; text: string; sizesAttr: string }
> = {
  xs: { container: "h-5 w-5", text: "text-[9px]", sizesAttr: "20px" },
  sm: { container: "h-7 w-7", text: "text-[11px]", sizesAttr: "28px" },
  md: { container: "h-12 w-12", text: "text-sm", sizesAttr: "48px" },
};

export function AuthorAvatar({
  name,
  avatarUrl,
  initials,
  size = "sm",
  className,
}: AuthorAvatarProps) {
  const cleanUrl = optimizeCloudinaryImageUrl(avatarUrl, { width: 160 });
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(cleanUrl && failedUrl !== cleanUrl);
  const resolvedInitials = initials || getAuthorInitials(name);
  const dims = SIZE_CLASSES[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-200 bg-tc-red/10 font-extrabold text-tc-red",
        dims.container,
        dims.text,
        className
      )}
    >
      {showImage ? (
        <Image
          src={cleanUrl}
          alt={name}
          fill
          sizes={dims.sizesAttr}
          unoptimized={isExternalHttpUrl(cleanUrl)}
          onError={() => setFailedUrl(cleanUrl)}
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{resolvedInitials}</span>
      )}
    </span>
  );
}
