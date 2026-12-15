import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import Link from "next/link";
import { ClockIcon, InfoIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Badge,
  Button,
  buttonClass,
  controlClass,
  EmptyState,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getActiveMembershipContext } from "@/modules/organizations";
import { dayWindow, listSlots, minutesOf, type SlotItem } from "@/modules/slots";

import { createSlotAction, setSlotActiveAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  add: z.literal("1").optional().catch(undefined),
  status: z.enum(["saved"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.slots.title };
}

function slotName(slot: SlotItem, locale: Locale) {
  return locale === "hi" ? slot.nameHi : slot.nameEn;
}

// The working day as one bar with each slot placed on it, so gaps and
// overlaps show at a glance. Inactive slots are drawn faint.
function DayBar({
  slots,
  locale,
  t,
}: {
  slots: SlotItem[];
  locale: Locale;
  t: Dictionary["slots"];
}) {
  const { start, end } = dayWindow(slots);
  const span = end - start;
  const at = (minutes: number) => `${((minutes - start) / span) * 100}%`;
  const hours: number[] = [];
  for (let hour = Math.ceil(start / 60); hour * 60 <= end; hour += 1) {
    hours.push(hour);
  }
  return (
    <figure className="rounded-card bg-surface p-4 shadow-raised sm:p-6">
      <figcaption className="mb-4 text-[15px] font-semibold text-ink">{t.dayHeading}</figcaption>
      <div className="relative h-16 rounded-[14px] bg-field">
        {hours.slice(1, -1).map((hour) => (
          <span
            key={hour}
            aria-hidden
            className="absolute inset-y-0 w-px bg-line"
            style={{ left: at(hour * 60) }}
          />
        ))}
        {slots.map((slot) => (
          <span
            key={slot.id}
            title={`${slotName(slot, locale)}, ${slot.startTime}–${slot.endTime}`}
            className={`absolute inset-y-1.5 flex items-center border-x-2 border-field bg-clip-padding overflow-hidden rounded-[10px] px-2.5 text-[12px] leading-tight font-semibold ${
              slot.isActive ? "bg-highlight text-olive-950" : "bg-line text-ink-muted"
            }`}
            style={{
              left: at(minutesOf(slot.startTime)),
              right: `calc(100% - ${at(minutesOf(slot.endTime))})`,
            }}
          >
            <span className="truncate max-sm:sr-only">{slotName(slot, locale)}</span>
          </span>
        ))}
      </div>
      <div aria-hidden className="relative mt-2 h-4 text-[11px] text-ink-muted tabular-nums">
        {hours.map((hour, index) =>
          index % 3 === 0 ? (
            <span
              key={hour}
              className="absolute -translate-x-1/2 first:translate-x-0"
              style={{ left: at(hour * 60) }}
            >
              {`${String(hour).padStart(2, "0")}:00`}
            </span>
          ) : null
        )}
      </div>
    </figure>
  );
}

function duration(slot: SlotItem, t: Dictionary["slots"]) {
  const minutes = minutesOf(slot.endTime) - minutesOf(slot.startTime);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return format(t.durationM, { minutes: rest });
  }
  return rest === 0
    ? format(t.durationH, { hours })
    : format(t.durationHM, { hours, minutes: rest });
}

async function SlotsContent({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/slots">["searchParams"];
  t: Dictionary["slots"];
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const slots = await listSlots(context);
  if (!slots) {
    notFound();
  }
  const search = searchSchema.parse(await searchParams);

  const adding = search.add === "1" || slots.length === 0;
  const path = withLocale(locale, "/dashboard/slots");

  return (
    <>
      <PageHeader
        large
        title={t.title}
        description={t.intro}
        action={
          adding ? null : (
            <Link href={`${path}?add=1#add-slot`} className={buttonClass()}>
              <PlusIcon weight="bold" className="size-4" aria-hidden />
              {t.add}
            </Link>
          )
        }
      />
      {search.error ? <StatusBanner kind="error" text={t.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={t.saved} /> : null}

      {adding ? (
        <Panel
          id="add-slot"
          title={t.add}
          className="max-w-3xl scroll-mt-20"
          action={
            slots.length > 0 ? (
              <Link href={path} className="text-sm font-semibold text-brand">
                {t.cancel}
              </Link>
            ) : null
          }
        >
          <form action={createSlotAction} className="grid items-start gap-4 sm:grid-cols-2">
            <p className="flex gap-2 rounded-control bg-sun-soft px-3 py-2.5 text-[13px] text-sun-ink sm:col-span-2">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t.timesFixed}
            </p>
            <Field label={t.nameEn}>
              <input name="nameEn" required maxLength={60} className={controlClass} />
            </Field>
            <Field label={t.nameHi}>
              <input name="nameHi" required maxLength={60} lang="hi" className={controlClass} />
            </Field>
            <Field label={t.start}>
              <input name="startTime" type="time" required className={controlClass} />
            </Field>
            <Field label={t.end}>
              <input name="endTime" type="time" required className={controlClass} />
            </Field>
            <Button className="sm:col-span-2" block>
              {t.add}
            </Button>
          </form>
        </Panel>
      ) : null}

      {slots.length === 0 ? (
        <EmptyState icon={<ClockIcon className="size-7" />} text={t.none} />
      ) : (
        <>
          <DayBar slots={slots} locale={locale} t={t} />
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
            {slots.map((slot) => (
              <li key={slot.id}>
                <article
                  className={`flex h-full flex-col gap-4 rounded-card bg-surface p-4 shadow-raised ${
                    slot.isActive ? "" : "opacity-75"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden
                      className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] ${
                        slot.isActive ? "bg-sand text-sand-ink" : "bg-field text-ink-faint"
                      }`}
                    >
                      <ClockIcon className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="text-base leading-snug font-semibold text-ink">
                          {slotName(slot, locale)}
                        </h2>
                        {slot.isActive ? null : <Badge tone="neutral">{t.inactive}</Badge>}
                      </div>
                      <p
                        className="text-[13px] text-ink-muted"
                        lang={locale === "hi" ? "en" : "hi"}
                      >
                        {locale === "hi" ? slot.nameEn : slot.nameHi}
                      </p>
                    </div>
                  </div>
                  <p className="flex items-baseline justify-between gap-3 tabular-nums">
                    <span className="text-[26px] leading-none tracking-[-0.03em] text-ink">
                      {slot.startTime}–{slot.endTime}
                    </span>
                    <span className="text-[13px] text-ink-muted">{duration(slot, t)}</span>
                  </p>
                  <form action={setSlotActiveAction} className="mt-auto">
                    <input type="hidden" name="slotId" value={slot.id} />
                    <input type="hidden" name="isActive" value={slot.isActive ? "false" : "true"} />
                    <Button variant="secondary" size="sm" block>
                      {slot.isActive ? t.deactivate : t.activate}
                    </Button>
                  </form>
                </article>
              </li>
            ))}
          </ul>
        </>
      )}
      <ScrollToHash />
    </>
  );
}

export default async function SlotsPage({ searchParams }: PageProps<"/[lang]/dashboard/slots">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <SlotsContent searchParams={searchParams} t={t.slots} locale={locale} />
      </Suspense>
    </Page>
  );
}
