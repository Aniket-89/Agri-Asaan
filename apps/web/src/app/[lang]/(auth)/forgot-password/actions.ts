"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const forgotPasswordSchema = z.object({ email: z.email().max(254) });

// Emails a one-time reset link (template: supabase/templates/recovery.html,
// which points at /api/auth/confirm). The answer is the same whether or not
// an account has that email, so the page never reveals who is registered.
export async function forgotPasswordAction(formData: FormData) {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    redirect(await localizedPath("/forgot-password?error=invalid_email"));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  if (error?.status === 429) {
    redirect(await localizedPath("/forgot-password?error=rate_limited"));
  }
  if (error) {
    redirect(await localizedPath("/forgot-password?error=failed"));
  }

  redirect(await localizedPath("/forgot-password?sent=1"));
}
