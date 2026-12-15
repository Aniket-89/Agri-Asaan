import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  CaretRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UserIcon,
} from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Button,
  buttonClass,
  controlClass,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { BOOKING_ERROR_CODES, canUseBookingInbox } from "@/modules/bookings";
import { canWorkOnFarmer, farmerSearchSchema, getFarmer, listFarmers } from "@/modules/farmers";
import { listFarmerFields } from "@/modules/fields";
import { getActiveMembershipContext } from "@/modules/organizations";

import { BookServices } from "../../_bookings/book-services";

export const instant = false;

const searchSchema = farmerSearchSchema.pick({ q: true }).extend({
  farmer: z.uuid().optional().catch(undefined),
  slotDate: z.iso.date().optional().catch(undefined),
  bookingError: z.enum(BOOKING_ERROR_CODES).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.bookings.plan.newBooking };
}

// Staff book for a farmer: find the farmer, then the usual booking form.
async function NewBooking({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/bookings/new">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  // This page is for staff. A farmer has their own bookings page.
  if (context.role === "farmer") {
    redirect(withLocale(locale, "/dashboard/my-bookings"));
  }
  if (!canUseBookingInbox(context.role)) {
    notFound();
  }
  const parsed = searchSchema.safeParse(await searchParams);
  const search = parsed.success ? parsed.data : {};
  const p = t.bookings.plan;
  const path = withLocale(locale, "/dashboard/bookings/new");

  if (!search.farmer) {
    const farmers = (await listFarmers(context, search.q || undefined)) ?? [];
    return (
      <Panel id="choose-farmer" title={p.chooseFarmer}>
        <Form action={path} className="mb-3 flex gap-2" role="search">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t.farmers.searchLabel}</span>
            <MagnifyingGlassIcon
              className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-faint"
              aria-hidden
            />
            <input
              name="q"
              type="search"
              defaultValue={search.q ?? ""}
              maxLength={60}
              placeholder={t.farmers.searchLabel}
              className={`${controlClass} pl-11`}
            />
          </label>
          <Button variant="secondary">{t.farmers.searchSubmit}</Button>
        </Form>
        {farmers.length === 0 ? (
          <p className="py-3 text-sm text-ink-muted">{t.farmers.noResults}</p>
        ) : (
          <ul className="-mx-2 divide-y divide-line">
            {farmers
              .filter((farmer) => farmer.isActive)
              .map((farmer) => (
                <li key={farmer.id}>
                  <Link
                    href={`${path}?farmer=${farmer.id}`}
                    className="my-0.5 flex min-h-14 items-center gap-3 rounded-control px-2 py-2 transition hover:bg-field"
                  >
                    <span
                      aria-hidden
                      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand-soft text-sand-ink"
                    >
                      <UserIcon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">
                        {farmer.fullName}
                      </span>
                      <span className="block text-[13px] text-ink-muted tabular-nums">
                        {[farmer.villageName ?? farmer.locality, farmer.phone]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                    <CaretRightIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </Panel>
    );
  }

  const [farmer, canWork] = await Promise.all([
    getFarmer(context, search.farmer),
    canWorkOnFarmer(context, search.farmer),
  ]);
  if (!farmer) {
    notFound();
  }
  const fields = await listFarmerFields(context, farmer.id, locale);
  const farmerHref = withLocale(locale, `/dashboard/farmers/${farmer.id}`);

  return (
    <>
      {search.bookingError ? (
        <StatusBanner kind="error" text={t.bookings.errors[search.bookingError]} />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-raised">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand text-sand-ink"
          >
            <UserIcon className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold text-ink">
              {format(p.bookingFor, { name: farmer.fullName })}
            </h2>
            <p className="text-[13px] text-ink-muted tabular-nums">
              {[farmer.villageName ?? farmer.locality, farmer.phone].filter(Boolean).join(", ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canWork && farmer.isActive ? (
            <Link
              href={`${farmerHref}?add=1#add-field`}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              <PlusIcon weight="bold" className="size-4" aria-hidden />
              {t.fields.add}
            </Link>
          ) : null}
          <Link href={path} className={buttonClass({ variant: "secondary", size: "sm" })}>
            {p.changeFarmer}
          </Link>
        </div>
      </div>
      {canWork && farmer.isActive ? (
        <BookServices
          context={context}
          farmerId={farmer.id}
          fields={fields}
          slotDate={search.slotDate}
          returnTo="new-booking"
          locale={locale}
          t={t}
        />
      ) : (
        <StatusBanner
          kind="error"
          text={t.bookings.errors[farmer.isActive ? "forbidden" : "farmer_inactive"]}
        />
      )}
      <ScrollToHash />
    </>
  );
}

export default async function NewBookingPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/bookings/new">) {
  const { locale, t } = await getDictionary();

  return (
    <Page>
      <PageHeader
        large
        back={{
          href: withLocale(locale, "/dashboard/bookings"),
          label: t.bookings.backToBookings,
        }}
        title={t.bookings.plan.newBooking}
      />
      <Suspense fallback={<PageSkeleton />}>
        <NewBooking searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
