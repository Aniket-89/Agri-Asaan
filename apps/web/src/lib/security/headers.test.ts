import { describe, expect, it } from "vitest";

import { SECURITY_HEADERS } from "./headers";

function header(key: string) {
  return SECURITY_HEADERS.find((entry) => entry.key === key)?.value;
}

describe("SECURITY_HEADERS", () => {
  it("forbids other sites from framing the app", () => {
    expect(header("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(header("X-Frame-Options")).toBe("DENY");
  });

  it("keeps forms posting only to this site", () => {
    expect(header("Content-Security-Policy")).toContain("form-action 'self'");
  });

  it("allows location for field pins and turns off camera and microphone", () => {
    const policy = header("Permissions-Policy");
    expect(policy).toContain("geolocation=(self)");
    expect(policy).toContain("camera=()");
    expect(policy).toContain("microphone=()");
  });

  it("stops type sniffing and full-address referrers", () => {
    expect(header("X-Content-Type-Options")).toBe("nosniff");
    expect(header("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("sends each header once", () => {
    const keys = SECURITY_HEADERS.map((entry) => entry.key.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
});
