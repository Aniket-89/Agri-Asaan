"use server";

import { redirect } from "next/navigation";

import { CONFIRM_DESTINATIONS, emailLinkSchema } from "@/lib/auth/confirm-destinations";
import { localizedPath } from "@/lib/i18n/request-locale";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// The Continue button on an email link (ADR 0043). Verifying the one-time
// token signs the person in; they then set a password. The destination is
// fixed per link type, never taken from the form.
export async function continueEmailLinkAction(formData: FormData) {
  const parsed = emailLinkSchema.safeParse({
    token_hash: formData.get("token_hash"),
    type: formData.get("type"),
  });
  if (!parsed.success) {
    redirect(await localizedPath("/login?error=link_invalid"));
  }

  const destination = CONFIRM_DESTINATIONS[parsed.data.type];
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    type: parsed.data.type,
    token_hash: parsed.data.token_hash,
  });
  redirect(await localizedPath(error ? destination.invalid : destination.ok));
}
