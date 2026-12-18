// Where each email link type goes after /api/auth/confirm verifies it, and
// where a bad or expired link sends people. Fixed paths, never taken from the
// link, so the confirm route cannot be used as an open redirect.
export const CONFIRM_DESTINATIONS = {
  invite: { ok: "/account/set-password", invalid: "/login?error=link_invalid" },
  recovery: {
    ok: "/account/set-password?for=reset",
    invalid: "/forgot-password?error=link_expired",
  },
} as const;
