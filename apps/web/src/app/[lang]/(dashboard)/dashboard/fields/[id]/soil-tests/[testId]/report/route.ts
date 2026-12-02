import { NextResponse } from "next/server";
import { z } from "zod";

import { getActiveMembershipContext } from "@/modules/organizations";
import { reportLink } from "@/modules/soil-tests";

// Opens a soil test's report file (ADR 0029): a five-minute signed link,
// made with the caller's session so Storage RLS decides. Links on the page
// stay valid however long it is open, because each click signs afresh.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; testId: string }> }
) {
  const context = await getActiveMembershipContext();
  const ids = z.object({ id: z.uuid(), testId: z.uuid() }).safeParse(await params);
  if (!context || !ids.success) {
    return new NextResponse(null, { status: 404 });
  }
  const url = await reportLink(context, ids.data.id, ids.data.testId);
  if (!url) {
    return new NextResponse(null, { status: 404 });
  }
  const response = NextResponse.redirect(url, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
