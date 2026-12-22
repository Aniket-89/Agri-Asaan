import { z } from "zod";

// The two kinds of email link the app sends: staff invites and password
// resets. The token is a one-time hash; only URL-safe characters are
// accepted, so it can be carried to the Continue page unchanged.
export const emailLinkSchema = z.object({
  token_hash: z
    .string()
    .min(10)
    .max(512)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["invite", "recovery"]),
});

export type EmailLink = z.infer<typeof emailLinkSchema>;

// Where each email link type goes once the person taps Continue and the token
// is verified, and where a bad or expired link sends people. Fixed paths,
// never taken from the link, so neither step can be used as an open redirect.
export const CONFIRM_DESTINATIONS = {
  invite: { ok: "/account/set-password", invalid: "/login?error=link_invalid" },
  recovery: {
    ok: "/account/set-password?for=reset",
    invalid: "/forgot-password?error=link_expired",
  },
} as const;

// The Continue page for a checked link (ADR 0043).
export function emailLinkPagePath({ token_hash, type }: EmailLink): string {
  return `/email-link?${new URLSearchParams({ token_hash, type }).toString()}`;
}
