import type { Metadata } from "next";
import { Inter, Noto_Sans_Telugu } from "next/font/google";
import { headers } from "next/headers";
import "@/app/globals.css";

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

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Telangana Coverage | Latest News, 33 Districts & Live TV",
  description:
    "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
  icons: {
    icon: "/images/telangana-coverage-logo.png",
    shortcut: "/images/telangana-coverage-logo.png",
    apple: "/images/telangana-coverage-logo.png",
  },
  openGraph: {
    title: "Telangana Coverage | Latest News, 33 Districts & Live TV",
    description:
      "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
    images: [
      {
        url: "/images/telangana-coverage-logo.png",
        width: 1200,
        height: 630,
        alt: "Telangana Coverage",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/telangana-coverage-logo.png"],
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
