import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { verifyOtp } }),
}));
vi.mock("@/lib/i18n/request-locale", () => ({
  localizedPath: async (path: string) => `/en${path}`,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const { continueEmailLinkAction } = await import("./actions");

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}
const token_hash = "abcdefghijklmnop";

describe("continueEmailLinkAction", () => {
  beforeEach(() => verifyOtp.mockReset().mockResolvedValue({ error: null }));

  it("uses an invite token and sends the person to set a password", async () => {
    await expect(continueEmailLinkAction(form({ token_hash, type: "invite" }))).rejects.toThrow(
      "redirect:/en/account/set-password"
    );
    expect(verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash });
  });

  it("uses a reset token and sends the person to choose a new password", async () => {
    await expect(continueEmailLinkAction(form({ token_hash, type: "recovery" }))).rejects.toThrow(
      "redirect:/en/account/set-password?for=reset"
    );
  });

  it("sends an expired reset link back to ask for a new one", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    await expect(continueEmailLinkAction(form({ token_hash, type: "recovery" }))).rejects.toThrow(
      "redirect:/en/forgot-password?error=link_expired"
    );
  });

  it("sends an expired invite to sign in with an explanation", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    await expect(continueEmailLinkAction(form({ token_hash, type: "invite" }))).rejects.toThrow(
      "redirect:/en/login?error=link_invalid"
    );
  });

  it("refuses other link types without verifying anything", async () => {
    await expect(continueEmailLinkAction(form({ token_hash, type: "magiclink" }))).rejects.toThrow(
      "redirect:/en/login?error=link_invalid"
    );
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("ignores any destination sent with the form", async () => {
    await expect(
      continueEmailLinkAction(form({ token_hash, type: "invite", next: "https://evil.example" }))
    ).rejects.toThrow("redirect:/en/account/set-password");
  });
});
