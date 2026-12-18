import { ImageResponse } from "next/og";

import { AGRIASAAN_LEAF_PATHS } from "@/components/brand/brand-mark";
import { getRequestBranding } from "@/lib/branding/request-branding";
import { isPwaIconFile, PWA_ICONS } from "@/lib/pwa/manifest";

// A logo larger than this is not drawn; the fallback is used instead.
const MAX_LOGO_BYTES = 1_000_000;

// The tenant's logo as a data URL. The URL is built by brandLogoUrl from our
// own storage address and a checked path, never from the request. Null when
// it cannot be loaded, so the icon falls back instead of failing.
async function logoDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(png|webp|jpeg)$/.test(type)) {
      return null;
    }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_LOGO_BYTES) {
      return null;
    }
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch (error) {
    console.warn("App icon logo unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}

// The installed app's icons, drawn for the hostname's brand (ADR 0041): the
// tenant's logo, else the AgriAsaan leaf for the platform's own brand, else
// the organization's initial on its colour. Never AgriAsaan's mark for a
// white-label customer.
export async function GET(_request: Request, { params }: RouteContext<"/pwa/[file]">) {
  const { file } = await params;
  if (!isPwaIconFile(file)) {
    return new Response(null, { status: 404 });
  }
  const { size, mark, background } = PWA_ICONS[file];
  const branding = await getRequestBranding();
  const inner = Math.round(size * mark);
  const logo = branding.logoUrl ? await logoDataUrl(branding.logoUrl) : null;

  const art = logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not a page.
    <img src={logo} alt="" width={inner} height={inner} style={{ objectFit: "contain" }} />
  ) : branding.isPlatformDefault ? (
    <svg width={inner} height={inner} viewBox="0 0 96 96" fill="none">
      {AGRIASAAN_LEAF_PATHS}
    </svg>
  ) : (
    <div
      style={{
        width: inner,
        height: inner,
        borderRadius: inner * 0.22,
        background: branding.primaryColor,
        color: "#ffffff",
        fontSize: inner * 0.6,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {branding.name.trim().charAt(0).toUpperCase()}
    </div>
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {art}
    </div>,
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=86400" },
    }
  );
}
