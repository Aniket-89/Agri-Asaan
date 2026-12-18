import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { connection } from "next/server";

import { AppSplash } from "@/components/shared/app-splash";
import { ServiceWorker } from "@/components/shared/service-worker";
import { getRequestBranding } from "@/lib/branding/request-branding";
import { LOCALES } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { APP_BACKGROUND } from "@/lib/pwa/manifest";
import { SPLASH_SKIP_SCRIPT } from "@/lib/pwa/splash";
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
  const { locale, t } = await getDictionary();

  return (
    // suppressHydrationWarning: the splash script may mark <html> before React loads.
    <html
      lang={locale}
      className={`${inter.variable} ${devanagari.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* The installed app (ADR 0041). Fixed tags in the head, not request-time
          metadata: that streams into the body, where browsers ignore a
          manifest. The manifest and icons pick the brand from the hostname. */}
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/pwa/favicon-32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/pwa/icon-192.png" sizes="192x192" type="image/png" />
        <link rel="apple-touch-icon" href="/pwa/apple-touch.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        {/* The launch splash: its icon is fetched first, and it is skipped on
            reloads within a session. */}
        <link rel="preload" as="image" href="/pwa/icon-192.png" />
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SKIP_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppSplash label={t.shell.loading} />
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
