import { beforeEach, describe, expect, it, vi } from "vitest";

const resetPasswordForEmail = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { resetPasswordForEmail } }),
}));
vi.mock("@/lib/i18n/request-locale", () => ({
  localizedPath: async (path: string) => `/en${path}`,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const { forgotPasswordAction } = await import("./actions");

function submit(email: string) {
  const form = new FormData();
  form.set("email", email);
  return forgotPasswordAction(form);
}

describe("forgotPasswordAction", () => {
  beforeEach(() => resetPasswordForEmail.mockReset().mockResolvedValue({ error: null }));

  it("says the same thing whether or not the account exists", async () => {
    await expect(submit("someone@example.test")).rejects.toThrow(
      "REDIRECT /en/forgot-password?sent=1"
    );
    expect(resetPasswordForEmail).toHaveBeenCalledWith("someone@example.test");
  });

  it("rejects an invalid email without calling Supabase", async () => {
    await expect(submit("not-an-email")).rejects.toThrow(
      "REDIRECT /en/forgot-password?error=invalid_email"
    );
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("asks people to wait when the email limit is hit", async () => {
    resetPasswordForEmail.mockResolvedValue({ error: { status: 429 } });
    await expect(submit("someone@example.test")).rejects.toThrow(
      "REDIRECT /en/forgot-password?error=rate_limited"
    );
  });

  it("reports other failures", async () => {
    resetPasswordForEmail.mockResolvedValue({ error: { status: 500 } });
    await expect(submit("someone@example.test")).rejects.toThrow(
      "REDIRECT /en/forgot-password?error=failed"
    );
  });
});
