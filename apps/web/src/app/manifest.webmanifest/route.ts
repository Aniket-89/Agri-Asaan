import { getRequestBranding } from "@/lib/branding/request-branding";
import { getDictionaryFor } from "@/lib/i18n/dictionary";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { webManifest } from "@/lib/pwa/manifest";

// The installed app's manifest, in the brand of the hostname it is asked
// from (ADR 0041). Public: it holds nothing but the brand.
export async function GET() {
  const [branding, locale] = await Promise.all([getRequestBranding(), getRequestLocale()]);
  return Response.json(webManifest(branding, getDictionaryFor(locale).metadata.description), {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
