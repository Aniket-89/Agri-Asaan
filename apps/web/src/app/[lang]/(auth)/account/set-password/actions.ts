"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { isWeakPasswordError, newPasswordSchema } from "@/lib/auth/password";
import { localizedPath } from "@/lib/i18n/request-locale";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const setPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"] });

export async function setPasswordAction(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(await localizedPath("/login?error=link_invalid"));
  }

  // Keeps the reset wording on the page if the form comes back with an error.
  const forReset = formData.get("for") === "reset" ? "&for=reset" : "";

  const parsed = setPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const mismatch = parsed.error.issues.some((issue) => issue.path[0] === "confirmPassword");
    redirect(
      await localizedPath(
        `/account/set-password?error=${mismatch ? "mismatch" : "weak_password"}${forReset}`
      )
    );
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    // Supabase refuses a new password that matches the current one, or one
    // that breaks its password rule.
    const code =
      error.code === "same_password"
        ? "same_password"
        : isWeakPasswordError(error)
          ? "weak_password"
          : "failed";
    redirect(await localizedPath(`/account/set-password?error=${code}${forReset}`));
  }

  redirect(await localizedPath("/dashboard"));
}
