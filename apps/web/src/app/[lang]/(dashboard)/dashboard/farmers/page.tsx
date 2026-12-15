import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { UserPlusIcon, UsersThreeIcon } from "@phosphor-icons/react/dist/ssr";

import { FilterBar } from "@/components/shared/filter-bar";
import { buttonClass, EmptyState, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { bookingDateWindow, listNextBookings } from "@/modules/bookings";
import { canPlaceFarmers, farmerSearchSchema, listFarmers } from "@/modules/farmers";
import { listFieldsByFarmer } from "@/modules/fields";
import { getActiveMembershipContext } from "@/modules/organizations";

import { FarmerCard } from "./_list/farmer-card";

export const instant = false;

const FARMER_LIST_LIMIT = 50;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.farmers.title };
}

async function FarmerList({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/farmers">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }

  const parsed = farmerSearchSchema.safeParse(await searchParams);
  const query = parsed.success ? parsed.data.q : undefined;
  const canPlace = canPlaceFarmers(context.role);
  const unplacedOnly = canPlace && parsed.success && parsed.data.show === "unplaced";
  const farmers = await listFarmers(context, query || undefined, unplacedOnly);
  if (!farmers) {
    notFound();
  }
  const ids = farmers.map((farmer) => farmer.id);
  const [fields, bookings] = await Promise.all([
    listFieldsByFarmer(context, ids, locale),
    listNextBookings(context, ids),
  ]);
  const today = bookingDateWindow(new Date()).min;

  return (
    <>
      <FilterBar
        action={withLocale(locale, "/dashboard/farmers")}
        query={query ?? ""}
        selects={
          canPlace
            ? [
                {
                  name: "show",
                  label: t.farmers.filterAll,
                  value: unplacedOnly ? "unplaced" : "",
                  options: [{ value: "unplaced", label: t.farmers.filterUnplaced }],
                },
              ]
            : []
        }
        labels={{ search: t.farmers.searchLabel, submit: t.farmers.searchSubmit }}
      />

      {farmers.length === FARMER_LIST_LIMIT ? (
        <p className="text-sm text-ink-muted">
          {format(t.farmers.showingFirst, { count: FARMER_LIST_LIMIT })}
        </p>
      ) : null}

      {farmers.length === 0 ? (
        <EmptyState icon={<UsersThreeIcon className="size-7" />} text={t.farmers.noResults} />
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
          {farmers.map((farmer) => (
            <li key={farmer.id}>
              <FarmerCard
                farmer={farmer}
                fields={fields.get(farmer.id) ?? []}
                booking={bookings.get(farmer.id)}
                today={today}
                locale={locale}
                t={t}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default async function FarmersPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/farmers">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <PageHeader
        large
        title={t.farmers.title}
        action={
          <Link href={withLocale(locale, "/dashboard/farmers/new")} className={buttonClass()}>
            <UserPlusIcon weight="bold" className="size-5" aria-hidden />
            {t.farmers.register}
          </Link>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <FarmerList searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
