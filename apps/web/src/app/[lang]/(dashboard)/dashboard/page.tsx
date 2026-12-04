import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ClipboardTextIcon,
  ClockIcon,
  DroneIcon,
  ListChecksIcon,
  MapPinAreaIcon,
  MapTrifoldIcon,
  PlantIcon,
  PlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";

import { navItemsForRole, type NavLabel } from "@/components/layout/nav-items";
import {
  Button,
  buttonClass,
  controlClass,
  Field,
  Page,
  Panel,
  PageSkeleton,
  SectionHeading,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  canUseBookingInbox,
  countByStatus,
  getOwnFarmerId,
  listBookings,
  listFarmerBookings,
  listMyJobs,
  OPEN_BOOKING_STATUSES,
} from "@/modules/bookings";
import { listFieldHealth, loadPixelCells } from "@/modules/crop-monitoring";
import { CropHealthCard } from "@/modules/crop-monitoring/components/crop-health-card";
import { listFarmerFields } from "@/modules/fields";
import {
  hasFeature,
  resolveActiveOrganization,
  type ActiveMembershipContext,
} from "@/modules/organizations";
import { isPlatformStaff } from "@/modules/platform";

export const instant = false;

type ShortcutLabel = Exclude<NavLabel, "home" | "profile">;

// Each section has its own icon; tiles share the neutral mineral well.
const SHORTCUTS: Record<ShortcutLabel, { icon: typeof PlantIcon }> = {
  bookings: { icon: ClipboardTextIcon },
  myJobs: { icon: ListChecksIcon },
  myFarm: { icon: PlantIcon },
  myBookings: { icon: ClipboardTextIcon },
  farmers: { icon: UsersThreeIcon },
  map: { icon: MapTrifoldIcon },
  fleet: { icon: DroneIcon },
  slots: { icon: ClockIcon },
  territory: { icon: MapPinAreaIcon },
};

function shortcutLabel(label: ShortcutLabel, t: Dictionary): string {
  const labels: Record<ShortcutLabel, string> = {
    bookings: t.dashboard.bookingsLink,
    myFarm: t.dashboard.myFarmLink,
    myBookings: t.dashboard.myBookingsLink,
    myJobs: t.dashboard.myJobsLink,
    farmers: t.dashboard.farmersLink,
    map: t.maps.overviewLink,
    fleet: t.dashboard.fleetLink,
    slots: t.dashboard.slotsLink,
    territory: t.dashboard.territoryLink,
  };
  return labels[label];
}

type Stat = { label: string; value: number; href: string };

// The few numbers each role acts on, each linking to the matching list.
async function loadStats(
  context: ActiveMembershipContext,
  locale: Locale,
  t: Dictionary
): Promise<Stat[]> {
  const href = (path: string) => withLocale(locale, path);
  const s = t.dashboard.stats;

  if (canUseBookingInbox(context.role)) {
    const counts = countByStatus((await listBookings(context)) ?? []);
    return (["requested", "confirmed", "completed"] as const).map((status) => ({
      label: s[status],
      value: counts[status],
      href: href(`/dashboard/bookings?status=${status}`),
    }));
  }
  if (context.role === "pilot") {
    const jobs = await listMyJobs(context, locale);
    if (!jobs) {
      return [];
    }
    return [
      { label: s.today, value: jobs.today.length, href: href("/dashboard/my-jobs?tab=today") },
      {
        label: s.upcoming,
        value: jobs.upcoming.length,
        href: href("/dashboard/my-jobs?tab=upcoming"),
      },
      {
        label: s.done,
        value: jobs.completed.length,
        href: href("/dashboard/my-jobs?tab=completed"),
      },
    ];
  }
  if (context.role === "farmer") {
    const farmerId = await getOwnFarmerId(context);
    if (!farmerId) {
      return [];
    }
    const counts = countByStatus(await listFarmerBookings(context, farmerId));
    const farm = href("/dashboard/my-bookings");
    return [
      {
        label: s.open,
        value: OPEN_BOOKING_STATUSES.reduce((sum, status) => sum + counts[status], 0),
        href: farm,
      },
      { label: s.sprayed, value: counts.completed + counts.verified, href: farm },
    ];
  }
  return [];
}

// The farmer's fields with their crop health, beside booking as the main
// farmer feature (ADR 0025). Fields without a boundary invite the farmer to
// draw one.
async function CropHealthSection({
  context,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  locale: Locale;
  t: Dictionary;
}) {
  const farmerId = await getOwnFarmerId(context);
  if (!farmerId) {
    return null;
  }
  const fields = (await listFarmerFields(context, farmerId, locale)).filter(
    (field) => field.isActive
  );
  const health = await listFieldHealth(
    context,
    fields.filter((field) => field.boundary).map((field) => field.id)
  );
  // Each card's thumbnail is the latest clear pass's real pixels.
  const pixels = new Map(
    await Promise.all(
      [...health].map(
        async ([fieldId, entry]) =>
          [
            fieldId,
            entry.latestClear ? await loadPixelCells(context, entry.latestClear) : null,
          ] as const
      )
    )
  );
  const now = new Date();
  const c = t.cropHealth;

  return (
    <section aria-labelledby="crop-health-heading" className="space-y-3">
      <SectionHeading id="crop-health-heading" title={c.heading} description={c.intro} />
      {fields.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-2 border-dashed border-sage p-4">
          <p className="text-ink-muted">{c.noFields}</p>
          <Link
            href={withLocale(locale, "/dashboard/my-farm#my-fields")}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            {c.addField}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map((field) => (
            <li key={field.id}>
              <CropHealthCard
                field={field}
                health={health.get(field.id)}
                pixels={pixels.get(field.id) ?? null}
                viewHref={withLocale(locale, `/dashboard/fields/${field.id}`)}
                drawHref={withLocale(locale, `/dashboard/fields/${field.id}/boundary`)}
                now={now}
                locale={locale}
                t={c}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// The top of Home: date and role, a greeting, the few numbers the role acts
// on as white tiles, and the role's main action (Terra Precision, ADR 0031).
function Hero({
  name,
  subtitle,
  date,
  stats,
  summaryLabel,
  action,
}: {
  name: string;
  subtitle: string;
  date: string;
  stats: Stat[];
  summaryLabel: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <p className="text-[13px] text-ink-muted">
          {date} · {subtitle}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{name}</h1>
      </div>

      {stats.length > 0 ? (
        <>
          <h2 className="sr-only">{summaryLabel}</h2>
          <ul className="grid grid-cols-3 gap-3">
            {stats.map((stat) => (
              <li key={stat.label}>
                <Link
                  href={stat.href}
                  className="block h-full rounded-[14px] bg-surface px-3 py-3 shadow-soft transition active:shadow-inset sm:px-4"
                >
                  <span className="block text-[28px] leading-none font-semibold text-brand tabular-nums">
                    {stat.value}
                  </span>
                  <span className="mt-1.5 block text-xs leading-tight text-ink-muted">
                    {stat.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {action}
    </section>
  );
}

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
  const [stats, cropMonitoring, droneSpraying, droneScan] = await Promise.all([
    loadStats(membershipContext, locale, t),
    hasFeature(membershipContext, "crop_monitoring"),
    hasFeature(membershipContext, "drone_spraying"),
    hasFeature(membershipContext, "drone_scan"),
  ]);
  const shortcuts = navItemsForRole(active.role).filter(
    (item): item is typeof item & { label: ShortcutLabel } =>
      item.label !== "home" && item.label !== "profile"
  );
  const date = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <>
      <Hero
        name={format(t.dashboard.greeting, { name })}
        subtitle={format(t.dashboard.roleIn, {
          role: t.shell.roles[active.role],
          organization: active.organization.name,
        })}
        date={date}
        stats={stats}
        summaryLabel={t.dashboard.summary}
        action={
          active.role === "farmer" ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {droneSpraying ? (
                <Link
                  href={withLocale(locale, "/dashboard/my-bookings#book-spray")}
                  className={`${buttonClass({ variant: "primary" })} w-full sm:w-auto`}
                >
                  <PlusIcon weight="bold" className="size-5" aria-hidden />
                  {t.dashboard.bookSpray}
                </Link>
              ) : null}
              {droneScan ? (
                <Link
                  href={withLocale(locale, "/dashboard/my-bookings#book-drone-scan")}
                  className={`${buttonClass({ variant: "secondary" })} w-full sm:w-auto`}
                >
                  <DroneIcon weight="bold" className="size-5" aria-hidden />
                  {t.dashboard.bookDroneScan}
                </Link>
              ) : null}
            </div>
          ) : null
        }
      />

      {active.role === "farmer" && cropMonitoring ? (
        <CropHealthSection context={membershipContext} locale={locale} t={t} />
      ) : null}

      <section aria-labelledby="shortcuts-heading" className="space-y-3">
        <SectionHeading id="shortcuts-heading" title={t.dashboard.shortcuts} />
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {shortcuts.map((item) => {
            const { icon: Icon } = SHORTCUTS[item.label];
            return (
              <li key={item.path}>
                <Link
                  href={withLocale(locale, item.path)}
                  className="flex h-full flex-col gap-3 rounded-[14px] bg-surface p-4 shadow-soft transition hover:text-brand active:shadow-inset"
                >
                  <span className="flex size-11 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-base leading-tight font-semibold text-ink">
                      {shortcutLabel(item.label, t)}
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-ink-muted">
                      {t.dashboard.hints[item.label]}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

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
    <Page>
      <Suspense fallback={<PageSkeleton />}>
        <DashboardContent />
      </Suspense>
    </Page>
  );
}
