import type { MetadataRoute } from "next";
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = resolvePublicSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/reporter",
          "/reporter/",
          "/auth",
          "/auth/",
          "/api",
          "/api/",
        ],
      },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/news-sitemap.xml`],
  };
}
