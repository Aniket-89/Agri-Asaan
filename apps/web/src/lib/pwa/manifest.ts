import type { Branding } from "@/modules/branding";

// The installed app (ADR 0041). Pure, so the manifest each brand gets is
// testable; the route only adds the request's brand.

// The page colour, so the splash screen and status bar match the app.
export const APP_BACKGROUND = "#f5f7f4";

// Every icon the app serves, by file name under /pwa/. A maskable icon keeps
// its mark inside the middle 80%, which Android may crop to a circle. The
// browser-tab icon fills its square on a clear background, so it shows on
// light and dark tabs alike.
export const PWA_ICONS = {
  "icon-192.png": { size: 192, mark: 0.76, purpose: "any", background: "#ffffff" },
  "icon-512.png": { size: 512, mark: 0.76, purpose: "any", background: "#ffffff" },
  "maskable-512.png": { size: 512, mark: 0.56, purpose: "maskable", background: "#ffffff" },
  "apple-touch.png": { size: 180, mark: 0.7, purpose: "any", background: "#ffffff" },
  "favicon-32.png": { size: 32, mark: 1, purpose: "any", background: "transparent" },
} as const;

export type PwaIconFile = keyof typeof PWA_ICONS;

export function isPwaIconFile(file: string): file is PwaIconFile {
  return Object.hasOwn(PWA_ICONS, file);
}

// A short name fits under a home-screen icon.
export function shortName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length <= 12 ? trimmed : (trimmed.split(/\s+/)[0] ?? trimmed).slice(0, 12);
}

// The web app manifest for one brand. It opens on the dashboard, which sends
// a signed-out person to sign in, in their own language.
export function webManifest(branding: Branding, description: string) {
  return {
    name: branding.name,
    short_name: shortName(branding.name),
    description,
    id: "/dashboard",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: APP_BACKGROUND,
    theme_color: APP_BACKGROUND,
    icons: (["icon-192.png", "icon-512.png", "maskable-512.png"] as const).map((file) => ({
      src: `/pwa/${file}`,
      sizes: `${PWA_ICONS[file].size}x${PWA_ICONS[file].size}`,
      type: "image/png",
      purpose: PWA_ICONS[file].purpose,
    })),
  };
}
