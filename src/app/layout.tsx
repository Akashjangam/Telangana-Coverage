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

export const metadata: Metadata = {
  title: "Telangana Coverage | తెలంగాణ కవరేజ్",
  description:
    "Bilingual news portal and editorial newsroom covering all 33 districts of Telangana.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const htmlLang = headerStore.get("x-tc-locale") === "te" ? "te" : "en";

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
