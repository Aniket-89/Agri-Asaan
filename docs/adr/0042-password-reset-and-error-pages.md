# 0042. Password reset by email, and branded error pages

- Status: Accepted (owner approval, 2026-12-18)
- Date: 2026-12-18

## Context

The pilot puts real farmers, mitras and pilots on the app. Sign-in is email
and password; there was no way to recover a forgotten password other than an
admin resetting it in the Supabase dashboard. Failures showed Next.js's plain
English "Application error" page, with no Hindi, no brand and no way back.

## Decision

- **Forgot password.** The sign-in page links to `/forgot-password`, which
  calls `resetPasswordForEmail`. The answer is the same whether or not an
  account uses the email, so the page never reveals who is registered;
  only a rate limit or a sending failure is reported. The email
  (`supabase/templates/recovery.html`) links to `/api/auth/confirm` with
  `type=recovery`. That route now accepts `invite` and `recovery` only,
  verifies the one-time token server-side (which signs the person in) and
  sends them to a fixed page per type (`lib/auth/confirm-destinations.ts`):
  `/account/set-password?for=reset`, or back to `/forgot-password` when the
  link has expired. Destinations are never read from the link.
- **Hosted setup.** Like the invite template, the reset template must be
  pasted into the hosted project (Auth, Email templates, Reset password) and
  links use the project's Site URL.
- **Error pages.** `app/[lang]/error.tsx` and a dashboard-level `error.tsx`
  (the menu stays) show a branded retry screen in the page's language with
  the error reference; `not-found.tsx` at both levels, and a
  `[lang]/[...missing]` catch-all so unknown addresses get the same page;
  `app/global-error.tsx` is a plain bilingual last resort. The screens fetch
  nothing, so they render while the database is down. Their words live in a
  small `lib/i18n/error-strings.ts`, so error boundaries do not pull the full
  dictionaries into every page.

- **Update, 2026-12-22:** the confirm route no longer verifies the token on
  opening; it sends the person to a Continue page that does (ADR 0043).

## Consequences

- Farmers without an email address still cannot recover access themselves;
  phone sign-in is a separate decision.
- A reset link opened on another device signs that device in; the email says
  to open it on the phone that will be used.
