import Link from "next/link";

import { buttonClass, SectionHeading } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getOwnFarmerId, listFarmerBookings } from "@/modules/bookings";
import { listFarmerFields } from "@/modules/fields";
import type { ActiveMembershipContext } from "@/modules/organizations";

import { FieldCards } from "../_fields/field-cards";
import { OpenBookings } from "./staff-home";

// Home for farmers: their fields first, then the bookings still open.
export async function FarmerHome({
  context,
  locale,
  t,
  cropMonitoring,
}: {
  context: ActiveMembershipContext;
  locale: Locale;
  t: Dictionary;
  cropMonitoring: boolean;
}) {
  const farmerId = await getOwnFarmerId(context);
  if (!farmerId) {
    return null;
  }
  return (
    <>
      {cropMonitoring ? (
        <CropHealthSection context={context} farmerId={farmerId} locale={locale} t={t} />
      ) : null}
      <OpenBookings
        bookings={await listFarmerBookings(context, farmerId)}
        href="/dashboard/my-bookings"
        labels={t.dashboard.yourBookings}
        showFarmer={false}
        locale={locale}
        t={t}
      />
    </>
  );
}

// The farmer's fields with their crop health, beside booking as the main
// farmer feature (ADR 0025). Fields without a boundary invite the farmer to
// draw one.
async function CropHealthSection({
  context,
  farmerId,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  farmerId: string;
  locale: Locale;
  t: Dictionary;
}) {
  const fields = (await listFarmerFields(context, farmerId, locale)).filter(
    (field) => field.isActive
  );
  const c = t.cropHealth;

  return (
    <section aria-labelledby="crop-health-heading" className="space-y-3">
      <SectionHeading id="crop-health-heading" title={c.heading} description={c.intro} />
      {fields.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-dashed border-sage p-4">
          <p className="text-ink-muted">{c.noFields}</p>
          <Link
            href={withLocale(locale, "/dashboard/my-farm#my-fields")}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            {c.addField}
          </Link>
        </div>
      ) : (
        <FieldCards
          context={context}
          fields={fields}
          cropMonitoring
          canDraw
          locale={locale}
          t={t}
        />
      )}
    </section>
  );
}
