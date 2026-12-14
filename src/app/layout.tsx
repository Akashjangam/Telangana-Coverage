import type { Metadata } from "next";
import { Inter, Noto_Sans_Telugu } from "next/font/google";
import { headers } from "next/headers";
import "@/app/globals.css";
import {
  buildSocialOpenGraphImage,
  resolvePublicSiteUrl,
} from "@/lib/utils/og-image";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-telugu",
  display: "swap",
});

const siteUrl = resolvePublicSiteUrl();
const defaultOgImage = buildSocialOpenGraphImage(
  null,
  "Telangana Coverage",
  siteUrl
);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  manifest: "/manifest.webmanifest",
  title: "Telangana Coverage | Latest News, 33 Districts & Live TV",
  description:
    "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
  icons: {
    icon: [
      { url: "/icon", sizes: "64x64", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Telangana Coverage | Latest News, 33 Districts & Live TV",
    description:
      "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
    url: siteUrl,
    siteName: "Telangana Coverage",
    type: "website",
    images: [defaultOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "Telangana Coverage | Latest News, 33 Districts & Live TV",
    description:
      "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
    images: [{ url: defaultOgImage.url, alt: "Telangana Coverage" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const htmlLang = headerStore.get("x-tc-locale") === "en" ? "en" : "te";

  return (
    <html
      lang={htmlLang}
      suppressHydrationWarning
      className={`${inter.variable} ${notoSansTelugu.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-tc-white text-tc-black font-sans antialiased"
      >
        {children}
      </body>
    </html>
  );
}
