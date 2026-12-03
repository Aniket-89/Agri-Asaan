import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BuildingsIcon, CaretRightIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";

import { Badge, buttonClass, EmptyState, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { format, withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getPlatformContext } from "@/modules/platform";

import { platformDate } from "../platform-date";

export const instant = false;

async function Organizations() {
  await connection();
  const { locale, t } = await getDictionary();
  const context = await getPlatformContext();
  if (!context) {
    return null;
  }
  const p = t.platform;

  const { data: organizations, error } = await context.supabase
    .from("organizations")
    .select("id, name, slug, organization_type, is_active, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error("Unable to load organizations.");
  }

  const canProvision = context.role === "platform_owner" || context.role === "system_admin";
  const createLink = canProvision ? (
    <Link className={buttonClass()} href={withLocale(locale, "/platform/organizations/new")}>
      <PlusIcon className="size-5" aria-hidden />
      {p.organizations.create}
    </Link>
  ) : null;

  return (
    <>
      <PageHeader
        title={p.organizations.heading}
        description={p.organizations.intro}
        action={createLink}
      />
      {organizations.length === 0 ? (
        <EmptyState
          icon={<BuildingsIcon className="size-7" aria-hidden />}
          text={p.organizations.empty}
        />
      ) : (
        <ul className="space-y-1 rounded-[14px] bg-surface p-1.5 shadow-soft">
          {organizations.map((organization) => (
            <li key={organization.id}>
              <Link
                href={withLocale(locale, `/platform/organizations/${organization.id}`)}
                className="flex items-center gap-3 rounded-[10px] px-3 py-3 transition hover:bg-canvas"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset">
                  <BuildingsIcon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-ink">{organization.name}</span>
                    {organization.is_active ? null : (
                      <Badge tone="neutral">{p.statuses.inactive}</Badge>
                    )}
                  </span>
                  <span className="block text-sm text-ink-muted">
                    /{organization.slug} ·{" "}
                    {p.orgTypes[organization.organization_type as keyof typeof p.orgTypes] ??
                      organization.organization_type}{" "}
                    ·{" "}
                    {format(p.organizations.createdOn, {
                      date: platformDate(organization.created_at, locale),
                    })}
                  </span>
                </span>
                <CaretRightIcon className="size-5 shrink-0 text-ink-faint" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function OrganizationsPage() {
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <Organizations />
      </Suspense>
    </Page>
  );
}
