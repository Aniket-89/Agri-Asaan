import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { verifyOtp } }),
}));
vi.mock("@/lib/i18n/request-locale", () => ({
  localizedPath: async (path: string) => `/en${path}`,
}));

const { GET } = await import("./route");

function confirm(query: string) {
  return GET(new NextRequest(`http://localhost:3000/api/auth/confirm?${query}`));
}
const token = "token_hash=abcdefghijklmnop";

describe("GET /api/auth/confirm", () => {
  beforeEach(() => verifyOtp.mockReset());

  it("sends an invite link to the Continue page without using it", async () => {
    const response = await confirm(`${token}&type=invite`);
    expect(response.headers.get("location")).toBe(
      "/en/email-link?token_hash=abcdefghijklmnop&type=invite"
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("sends a reset link to the Continue page without using it", async () => {
    const response = await confirm(`${token}&type=recovery`);
    expect(response.headers.get("location")).toBe(
      "/en/email-link?token_hash=abcdefghijklmnop&type=recovery"
    );
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("refuses other link types", async () => {
    const response = await confirm(`${token}&type=magiclink`);
    expect(response.headers.get("location")).toBe("/en/login?error=link_invalid");
  });

  it("refuses a token with unexpected characters", async () => {
    const response = await confirm("token_hash=abc%26next%3Devil1&type=invite");
    expect(response.headers.get("location")).toBe("/en/login?error=link_invalid");
  });

  it("never follows a destination taken from the link", async () => {
    const response = await confirm(`${token}&type=recovery&next=https://evil.example`);
    expect(response.headers.get("location")).toBe(
      "/en/email-link?token_hash=abcdefghijklmnop&type=recovery"
    );
  });
});
