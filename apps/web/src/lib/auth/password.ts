import { z } from "zod";

// The rule for every new password (ADR 0043). Supabase Auth is set to the
// same rule (minimum length 8, letters and digits), so the app's message and
// the server's check agree; like Supabase, only A-Z/a-z count as letters and
// 0-9 as digits. 72 is bcrypt's limit. Sign-in does not apply it:
// older, shorter passwords keep working until they are changed.
export const PASSWORD_MIN_LENGTH = 8;

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH)
  .max(72)
  .regex(/[A-Za-z]/)
  .regex(/[0-9]/);

// Supabase's own refusal of a password that breaks its rule.
export function isWeakPasswordError(error: { code?: string } | null | undefined): boolean {
  return error?.code === "weak_password";
}
