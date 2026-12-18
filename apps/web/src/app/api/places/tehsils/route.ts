import { z } from "zod";

import { createSupabasePublicClient } from "@/lib/supabase/public";
import { listTehsils } from "@/modules/places";

// One district's tehsils for the place picker (ADR 0023). Public reference
// data, the same for everyone, fetched without the caller's session so no
// cookie can end up in the response; browsers and the CDN may keep it a day.
const querySchema = z.object({ district: z.coerce.number().int().positive().max(999_999) });

export async function GET(request: Request) {
  const parsed = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries())
  );
  if (!parsed.success) {
    return Response.json({ error: "invalid_district" }, { status: 400 });
  }
  const supabase = createSupabasePublicClient();
  const tehsils = await listTehsils(supabase, parsed.data.district);
  return Response.json(
    { tehsils },
    { headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } }
  );
}
