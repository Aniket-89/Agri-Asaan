import { NextResponse, type NextRequest } from "next/server";

import { emailLinkPagePath, emailLinkSchema } from "@/lib/auth/confirm-destinations";
import { localizedPath } from "@/lib/i18n/request-locale";

// Email links land here: staff invites and password resets. Nothing is
// verified on this GET (ADR 0043): the link is checked and the person is sent
// to a Continue page, where tapping the button uses the one-time token. Mail
// scanners that open links cannot use it up, and nobody is signed in by
// merely opening a link someone else sent. The email templates keep pointing
// here, so no template change is needed.
//
// Relative Location header: the browser stays on the host it used for the
// link. Building an absolute URL from request.url can switch hosts (e.g.
// 127.0.0.1 vs localhost).
async function redirectTo(path: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: await localizedPath(path), "Cache-Control": "no-store" },
  });
}

export async function GET(request: NextRequest) {
  const parsed = emailLinkSchema.safeParse({
    token_hash: request.nextUrl.searchParams.get("token_hash"),
    type: request.nextUrl.searchParams.get("type"),
  });
  if (!parsed.success) {
    return redirectTo("/login?error=link_invalid");
  }
  return redirectTo(emailLinkPagePath(parsed.data));
}
