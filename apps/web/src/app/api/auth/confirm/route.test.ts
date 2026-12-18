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
  beforeEach(() => verifyOtp.mockReset().mockResolvedValue({ error: null }));

  it("sends a verified invite to set a password", async () => {
    const response = await confirm(`${token}&type=invite`);
    expect(response.headers.get("location")).toBe("/en/account/set-password");
    expect(verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: "abcdefghijklmnop" });
  });

  it("sends a verified reset link to choose a new password", async () => {
    const response = await confirm(`${token}&type=recovery`);
    expect(response.headers.get("location")).toBe("/en/account/set-password?for=reset");
  });

  it("sends an expired reset link back to ask for a new one", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const response = await confirm(`${token}&type=recovery`);
    expect(response.headers.get("location")).toBe("/en/forgot-password?error=link_expired");
  });

  it("refuses other link types without verifying anything", async () => {
    const response = await confirm(`${token}&type=magiclink`);
    expect(response.headers.get("location")).toBe("/en/login?error=link_invalid");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("never follows a destination taken from the link", async () => {
    const response = await confirm(`${token}&type=recovery&next=https://evil.example`);
    expect(response.headers.get("location")).toBe("/en/account/set-password?for=reset");
  });
});
