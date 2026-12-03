import { Suspense } from "react";
import { connection } from "next/server";
import { UserGearIcon, UserPlusIcon } from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import {
  Badge,
  Button,
  controlClass,
  EmptyState,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getPlatformContext } from "@/modules/platform";

import { platformDate } from "../platform-date";
import { managePlatformStaffAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["saved"]).optional().catch(undefined),
  error: z
    .enum(["invalid_input", "owner_assignment_denied", "staff_update_failed"])
    .optional()
    .catch(undefined),
});

async function Staff({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/platform/staff">["searchParams"];
}) {
  await connection();
  const { locale, t } = await getDictionary();
  const p = t.platform;
  const s = p.staff;
  const context = await getPlatformContext();
  if (!context) {
    return null;
  }
  const { status, error } = searchSchema.parse(await searchParams);

  const { data: staff } = await context.supabase
    .from("platform_staff")
    .select("id, user_id, role, status, created_at")
    .order("created_at", { ascending: false });

  const canManage = context.role === "platform_owner" || context.role === "system_admin";
  const members = staff ?? [];

  return (
    <>
      <PageHeader title={s.heading} description={s.intro} />
      {status === "saved" ? <StatusBanner kind="success" text={s.saved} /> : null}
      {error ? <StatusBanner kind="error" text={s.errors[error]} /> : null}

      {canManage ? (
        <Panel title={s.formHeading} icon={<UserPlusIcon className="size-5" aria-hidden />}>
          <form
            action={managePlatformStaffAction}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-start"
          >
            <Field label={s.userId} hint={s.userIdHint} className="sm:col-span-2 lg:col-span-1">
              <input
                className={`${controlClass} font-mono`}
                name="userId"
                pattern="[0-9a-fA-F\-]{36}"
                spellCheck={false}
                autoCapitalize="none"
                required
              />
            </Field>
            <Field label={s.role}>
              <select className={controlClass} name="role" defaultValue="developer">
                {context.role === "platform_owner" ? (
                  <option value="platform_owner">{p.roles.platform_owner}</option>
                ) : null}
                <option value="system_admin">{p.roles.system_admin}</option>
                <option value="developer">{p.roles.developer}</option>
                <option value="support">{p.roles.support}</option>
              </select>
            </Field>
            <Field label={s.status}>
              <select className={controlClass} name="status" defaultValue="active">
                <option value="active">{p.statuses.active}</option>
                <option value="suspended">{p.statuses.suspended}</option>
              </select>
            </Field>
            <Button className="sm:col-span-2 lg:col-span-1 lg:mt-[26px]">{s.save}</Button>
          </form>
        </Panel>
      ) : null}

      {members.length === 0 ? (
        <EmptyState icon={<UserGearIcon className="size-7" aria-hidden />} text={s.empty} />
      ) : (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-ink">{s.listHeading}</h2>
          <ul className="space-y-1 rounded-[14px] bg-surface p-1.5 shadow-soft">
            {members.map((member) => (
              <li key={member.id} className="flex items-center gap-3 rounded-[10px] px-3 py-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset">
                  <UserGearIcon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">
                      {p.roles[member.role as keyof typeof p.roles] ?? member.role}
                    </span>
                    {member.user_id === context.user.id ? <Badge tone="sky">{s.you}</Badge> : null}
                  </span>
                  <span className="block truncate text-sm text-ink-muted">
                    <span className="font-mono">
                      {format(s.account, { id: member.user_id.slice(0, 8) })}
                    </span>
                    {" · "}
                    {format(s.since, { date: platformDate(member.created_at, locale) })}
                  </span>
                </span>
                <Badge tone={member.status === "active" ? "leaf" : "clay"}>
                  {member.status === "active" ? p.statuses.active : p.statuses.suspended}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function PlatformStaffPage({ searchParams }: PageProps<"/[lang]/platform/staff">) {
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <Staff searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}
