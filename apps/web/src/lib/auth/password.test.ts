import { describe, expect, it } from "vitest";

import { isWeakPasswordError, newPasswordSchema } from "./password";

describe("newPasswordSchema", () => {
  it("accepts 8 or more characters with letters and numbers", () => {
    expect(newPasswordSchema.safeParse("fields2026").success).toBe(true);
    expect(newPasswordSchema.safeParse("खेत2026ab").success).toBe(true);
  });

  it("refuses short passwords", () => {
    expect(newPasswordSchema.safeParse("abc123").success).toBe(false);
  });

  it("refuses passwords without a number or without a letter", () => {
    expect(newPasswordSchema.safeParse("onlyletters").success).toBe(false);
    expect(newPasswordSchema.safeParse("1234567890").success).toBe(false);
    // Supabase counts only English letters, so neither does the app.
    expect(newPasswordSchema.safeParse("खेतखेत2026").success).toBe(false);
  });

  it("refuses passwords longer than 72 characters", () => {
    expect(newPasswordSchema.safeParse(`a1${"x".repeat(71)}`).success).toBe(false);
  });
});

describe("isWeakPasswordError", () => {
  it("recognises Supabase's weak password refusal only", () => {
    expect(isWeakPasswordError({ code: "weak_password" })).toBe(true);
    expect(isWeakPasswordError({ code: "same_password" })).toBe(false);
    expect(isWeakPasswordError(null)).toBe(false);
  });
});
