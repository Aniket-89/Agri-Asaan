import { describe, expect, it } from "vitest";

import { PLATFORM_DEFAULT_BRANDING } from "@/modules/branding";

import { isPwaIconFile, shortName, webManifest } from "./manifest";

describe("webManifest", () => {
  it("names the app after the brand and opens on the dashboard", () => {
    const manifest = webManifest(PLATFORM_DEFAULT_BRANDING, "Farm services");
    expect(manifest.name).toBe("AgriAsaan");
    expect(manifest.short_name).toBe("AgriAsaan");
    expect(manifest.start_url).toBe("/dashboard");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.map((icon) => icon.src)).toEqual([
      "/pwa/icon-192.png",
      "/pwa/icon-512.png",
      "/pwa/maskable-512.png",
    ]);
    expect(manifest.icons.find((icon) => icon.purpose === "maskable")?.sizes).toBe("512x512");
  });

  it("uses a white-label brand's own name", () => {
    const manifest = webManifest(
      { ...PLATFORM_DEFAULT_BRANDING, name: "Greenfield Agri", isPlatformDefault: false },
      "Farm services"
    );
    expect(manifest.name).toBe("Greenfield Agri");
    expect(JSON.stringify(manifest)).not.toContain("AgriAsaan");
  });
});

describe("shortName", () => {
  it("keeps a short name and shortens a long one to its first word", () => {
    expect(shortName("AgriAsaan")).toBe("AgriAsaan");
    expect(shortName("Greenfield Agri Services")).toBe("Greenfield");
    expect(shortName("Supercalifragilistic Farms")).toBe("Supercalifra");
  });
});

describe("isPwaIconFile", () => {
  it("accepts only the served icons", () => {
    expect(isPwaIconFile("icon-192.png")).toBe(true);
    expect(isPwaIconFile("maskable-512.png")).toBe(true);
    expect(isPwaIconFile("favicon-32.png")).toBe(true);
    expect(isPwaIconFile("../secret.png")).toBe(false);
    expect(isPwaIconFile("toString")).toBe(false);
  });
});
