import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { connection } from "next/server";

import { ServiceWorker } from "@/components/shared/service-worker";
import { getRequestBranding } from "@/lib/branding/request-branding";
import { LOCALES } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { APP_BACKGROUND } from "@/lib/pwa/manifest";
import "../globals.css";

// Inter for Latin text and numbers; Noto Sans Devanagari for Hindi, which
// Inter does not cover (ADR 0031). Self-hosted by next/font. The browser
// takes each character from the first family that has it.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// The title is the tenant brand for the request's hostname, so metadata is
// resolved at request time.
export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, branding] = await Promise.all([getDictionary(), getRequestBranding()]);
  return {
    title: { default: branding.name, template: `%s | ${branding.name}` },
    description: t.metadata.description,
  };
}

export const viewport: Viewport = {
  themeColor: APP_BACKGROUND,
};

async function RequestTimeMarker() {
  await connection();
  return null;
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale } = await getDictionary();

  return (
    <html lang={locale} className={`${inter.variable} ${devanagari.variable} h-full antialiased`}>
      {/* The installed app (ADR 0041). Fixed tags in the head, not request-time
          metadata: that streams into the body, where browsers ignore a
          manifest. The manifest and icons pick the brand from the hostname. */}
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/pwa/apple-touch.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorker />
        {/* Tells Next.js that request-time metadata is intentional while the
            rest of each page stays in the static shell. */}
        <Suspense>
          <RequestTimeMarker />
        </Suspense>
      </body>
    </html>
  );
}
