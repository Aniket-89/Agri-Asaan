import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DroneIcon, PlusIcon, UserPlusIcon } from "@phosphor-icons/react/dist/ssr";

import {
  Button,
  buttonClass,
  controlClass,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { canUseBookingInbox } from "@/modules/bookings";
import { canWorkWithFarmers } from "@/modules/farmers";
import {
  hasFeature,
  resolveActiveOrganization,
  type ActiveMembershipContext,
} from "@/modules/organizations";
import { isPlatformStaff } from "@/modules/platform";

import { FarmerHome } from "./_home/farmer-home";
import { PilotHome } from "./_home/pilot-home";
import { StaffHome } from "./_home/staff-home";

export const instant = false;

async function DashboardContent() {
  await connection();
  const { locale, t } = await getDictionary();
  const context = await resolveActiveOrganization();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }

  const { data: profile } = await context.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", context.user.id)
    .maybeSingle();
  const name = profile?.full_name || context.user.email || "";
  const active = context.membership;

  if (!active) {
    // Platform staff outside any organization (ADR 0001) belong on the
    // platform pages, not on "join as a farmer".
    if (await isPlatformStaff()) {
      redirect(withLocale(locale, "/platform"));
    }
    // Not in an organization yet: join this site's organization as a farmer,
    // or see that an administrator must add them (ADR 0018).
    redirect(withLocale(locale, "/register/join"));
  }

  const membershipContext: ActiveMembershipContext = {
    supabase: context.supabase,
    organizationId: active.organization_id,
    userId: context.user.id,
    role: active.role,
  };
  const [cropMonitoring, droneSpraying, droneScan] = await Promise.all([
    hasFeature(membershipContext, "crop_monitoring"),
    hasFeature(membershipContext, "drone_spraying"),
    hasFeature(membershipContext, "drone_scan"),
  ]);
  const date = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const home = { context: membershipContext, locale, t };

  return (
    <>
      <PageHeader
        large
        title={format(t.dashboard.greeting, { name })}
        description={`${date}. ${format(t.dashboard.roleIn, {
          role: t.shell.roles[active.role],
          organization: active.organization.name,
        })}`}
        action={
          active.role === "farmer" ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {droneScan ? (
                <Link
                  href={withLocale(locale, "/dashboard/my-bookings#book-drone-scan")}
                  className={`${buttonClass({ variant: "secondary" })} order-last sm:order-first`}
                >
                  <DroneIcon weight="bold" className="size-5" aria-hidden />
                  {t.dashboard.bookDroneScan}
                </Link>
              ) : null}
              {droneSpraying ? (
                <Link
                  href={withLocale(locale, "/dashboard/my-bookings#book-spray")}
                  className={buttonClass()}
                >
                  <PlusIcon weight="bold" className="size-5" aria-hidden />
                  {t.dashboard.bookSpray}
                </Link>
              ) : null}
            </div>
          ) : canWorkWithFarmers(active.role) ? (
            <Link
              href={withLocale(locale, "/dashboard/farmers/new")}
              className={buttonClass({ variant: "secondary" })}
            >
              <UserPlusIcon weight="bold" className="size-5" aria-hidden />
              {t.farmers.register}
            </Link>
          ) : null
        }
      />

      {active.role === "farmer" ? (
        <FarmerHome {...home} cropMonitoring={cropMonitoring} />
      ) : active.role === "pilot" ? (
        <PilotHome {...home} />
      ) : canUseBookingInbox(active.role) ? (
        <StaffHome {...home} cropMonitoring={cropMonitoring} />
      ) : null}

      {context.memberships.length > 1 ? (
        <Panel title={t.dashboard.switchOrganization}>
          <form
            action="/api/organization/select"
            method="post"
            className="flex flex-wrap items-end gap-3"
          >
            <Field label={t.dashboard.switchOrganization} className="min-w-0 flex-1">
              <select
                className={controlClass}
                name="organizationId"
                defaultValue={active.organization_id}
              >
                {context.memberships.map((membership) => (
                  <option key={membership.organization_id} value={membership.organization_id}>
                    {membership.organization.name} ({t.shell.roles[membership.role]})
                  </option>
                ))}
              </select>
            </Field>
            <Button variant="secondary">{t.dashboard.switch}</Button>
          </form>
        </Panel>
      ) : null}
    </>
  );
}

export default function DashboardPage() {
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <DashboardContent />
      </Suspense>
    </Page>
  );
}
