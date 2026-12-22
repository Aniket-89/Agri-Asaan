# 0043. Password rule, browser security headers, and a Continue step for email links

- Status: Accepted (owner approval, 2026-12-22)
- Date: 2026-12-22

## Context

The pilot opens the app to real testers. A review before that found three
gaps that do not need new infrastructure:

- New passwords needed only 6 characters (8 when set from an invite or
  reset), with no other rule, and Supabase Auth allowed 6.
- Responses carried no browser security headers apart from the host's HSTS:
  any site could show the app inside a frame, and browsers were free to
  guess file types.
- Opening an invite or reset link verified its one-time token at once. Mail
  scanners that open links could use it up before the person did, and a link
  someone else sent signed the opener straight into that sender's account
  (login CSRF).

Two-step sign-in for platform staff is a separate, later change.

## Decision

- **Password rule** (`lib/auth/password.ts`): every new password needs at
  least 8 characters with at least one letter (A-Z, a-z) and one digit
  (0-9), at most 72. It applies to farmer sign-up and to setting a password
  from an invite or reset. Supabase Auth is set to the same rule
  (`minimum_password_length = 8`, `password_requirements = "letters_digits"`),
  so its `weak_password` refusal and the app's message agree; Supabase counts
  only ASCII letters, so the app does too. Sign-in does not apply the rule,
  so older passwords keep working until changed. Sign-up reports a weak
  password with its own message instead of the general one.
- **Security headers** (`lib/security/headers.ts`, sent on every path from
  `next.config.ts`):
  - `Content-Security-Policy` with only `frame-ancestors 'none'`,
    `base-uri 'self'`, `object-src 'none'` and `form-action 'self'`;
  - `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - a `Permissions-Policy` that allows geolocation for this site (field pins)
    and turns off camera, microphone, payment, USB and topics;
  - `Cross-Origin-Opener-Policy: same-origin`.
- **Continue step for email links**: `/api/auth/confirm` no longer verifies
  anything. It checks the link (type `invite` or `recovery`, a URL-safe
  token) and redirects to `/email-link`, which explains the link and shows a
  Continue button; the token is used by a Server Action only when the button
  is tapped, then the person goes to the same fixed destinations as before
  (ADR 0042). If someone is already signed in on the phone, the page says so,
  since continuing switches account. Email templates keep linking to
  `/api/auth/confirm`, so the hosted templates need no change.

## Alternatives considered

- **A full Content-Security-Policy now** (script, style, image and connect
  sources): deferred. Maps, satellite photos, Supabase storage and Next.js
  inline scripts need a nonce-based policy tested page by page; a wrong
  policy breaks pages silently on some phones.
- **12+ character passwords or upper/lower/digit/symbol rules**: rejected for
  now. Farmers type passwords on phones; 8 with letters and digits is the
  floor Supabase offers that stays usable. Platform staff get two-step
  sign-in instead.
- **PKCE email links** (a verifier stored in the browser that asked): they
  break when a link is opened on another phone or browser, which is common
  for staff invites.

## Consequences

- Hosted Supabase must be set to the same rule: Auth, Providers, Email,
  minimum password length 8 and "Letters and digits". Until then the server
  still accepts 6-character passwords sent directly to its API.
- Opening an email link is one tap more.
- A full Content-Security-Policy remains to be done.
