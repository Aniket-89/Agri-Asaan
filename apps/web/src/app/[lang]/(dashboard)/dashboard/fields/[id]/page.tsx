import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  CloudIcon,
  DroneIcon,
  PolygonIcon,
  GlobeHemisphereEastIcon,
  TrashIcon,
} from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import {
  BackLink,
  Badge,
  Button,
  buttonClass,
  Page,
  PageHeader,
  Panel,
  SegmentedTabs,
  Skeleton,
  SkeletonCard,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import type { GeoPolygon } from "@/lib/maps/geo";
import {
  ageInDays,
  cellsFor,
  getScanStatus,
  healthStatus,
  indexColor,
  INDEX_KINDS,
  INDEX_SCALES,
  listFieldHealth,
  loadPixelCells,
  STALE_AFTER_DAYS,
  type FieldHealth,
  type IndexKind,
  type Observation,
  type PixelCell,
} from "@/modules/crop-monitoring";
import {
  formatIndex,
  formatPassDate,
  STATUS_TONES,
} from "@/modules/crop-monitoring/components/crop-health-card";
import { CropHealthMap } from "@/modules/crop-monitoring/components/crop-health-map";
import { IndexHeatmap, IndexLegend } from "@/modules/crop-monitoring/components/index-heatmap";
import { ChangeText } from "@/modules/crop-monitoring/components/change-text";
import { HealthZones } from "@/modules/crop-monitoring/components/health-zones";
import { PassHistory } from "@/modules/crop-monitoring/components/pass-history";
import { TrendChart } from "@/modules/crop-monitoring/components/trend-chart";
import { passChanges, zoneShares } from "@/modules/crop-monitoring/pass-summary";
import { canWorkOnFarmer } from "@/modules/farmers";
import { canDrawBoundary, getField, listCropOptions, type FieldDetail } from "@/modules/fields";
import {
  getActiveMembershipContext,
  hasFeature,
  type ActiveMembershipContext,
} from "@/modules/organizations";
import { canEditSoilTests, indiaDate, listSoilTests, type SoilTest } from "@/modules/soil-tests";
import { SoilTestForm } from "@/modules/soil-tests/components/soil-test-form";
import { SoilTestsPanel } from "@/modules/soil-tests/components/soil-tests-panel";
import { canEditSowings, listSowings } from "@/modules/sowings";
import { SowingForm } from "@/modules/sowings/components/sowing-form";
import { SowingsPanel } from "@/modules/sowings/components/sowings-panel";
import { getFieldWeather } from "@/modules/weather";
import { WeatherPanel } from "@/modules/weather/components/weather-panel";
import { WeatherStrip } from "@/modules/weather/components/weather-strip";

import { deleteSoilTestAction, saveSoilTestAction } from "../soil-test-actions";
import { deleteSowingAction, recordSowingAction } from "../sowing-actions";

export const instant = false;

const searchSchema = z.object({
  layer: z.enum(INDEX_KINDS).catch("ndvi"),
  status: z
    .enum([
      "boundarySaved",
      "boundaryRemoved",
      "soilTestSaved",
      "soilTestDeleted",
      "sowingSaved",
      "sowingDeleted",
    ])
    .optional()
    .catch(undefined),
  // The pass to show (one of the recent clear passes); the latest otherwise.
  pass: z.uuid().optional().catch(undefined),
  clear: z.literal("1").optional().catch(undefined),
  // Soil tests (ADR 0029): the open form and the last save's error.
  soilAdd: z.literal("1").optional().catch(undefined),
  soilEdit: z.uuid().optional().catch(undefined),
  soilError: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
  // Sowings (ADR 0033): the open form, the last save's error, and whether the
  // field was just added without its sowing details.
  sowingAdd: z.literal("1").optional().catch(undefined),
  sowingError: z
    .enum(["forbidden", "duplicate", "invalid", "not_found"])
    .optional()
    .catch(undefined),
  fieldAdded: z.literal("1").optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.cropHealth.heading };
}

async function FieldHealthContent({
  params,
  searchParams,
  t,
  locale,
}: {
  params: PageProps<"/[lang]/dashboard/fields/[id]">["params"];
  searchParams: PageProps<"/[lang]/dashboard/fields/[id]">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const fieldId = z.uuid().safeParse((await params).id);
  if (!fieldId.success) {
    notFound();
  }
  // RLS decides who can read the field: the farmer, staff who manage them,
  // and pilots with a job on it.
  const [field, search, cropMonitoring, droneSpraying] = await Promise.all([
    getField(context, fieldId.data, locale),
    searchParams.then((value) => searchSchema.parse(value)),
    // Without crop monitoring switched on (ADR 0035) the page shows the
    // field's details only: no boundary prompt, scans or readings.
    hasFeature(context, "crop_monitoring"),
    hasFeature(context, "drone_spraying"),
  ]);
  if (!field) {
    notFound();
  }

  const c = t.cropHealth;
  // Booking, boundary and soil-test controls only for those who may use them
  // (ADR 0032).
  const canWork = context.role === "farmer" || (await canWorkOnFarmer(context, field.farmerId));
  const health =
    cropMonitoring && field.boundary
      ? (await listFieldHealth(context, [field.id])).get(field.id)
      : undefined;
  const latest = health?.latestClear ?? null;
  const newest = health?.observations[0] ?? null;
  // Pixels of every recent clear pass: the selected one fills the map, the
  // rest draw the history thumbnails. Fetched together, so one round trip.
  const clearPasses = health?.observations.filter((pass) => pass.quality !== "cloudy") ?? [];
  const [pixelList, scanStatus] = await Promise.all([
    Promise.all(clearPasses.map((pass) => loadPixelCells(context, pass))),
    cropMonitoring && field.boundary && !latest ? getScanStatus(context, field.id) : null,
  ]);
  const pixelsByPass = new Map(clearPasses.map((pass, index) => [pass.id, pixelList[index]]));
  const selected = clearPasses.find((pass) => pass.id === search.pass) ?? latest;
  const layer = search.layer;
  const hideCloudy = search.clear === "1";
  // This page with some of its view settings changed; the rest are kept.
  const viewHref = (change: { layer?: IndexKind; pass?: string | null; clear?: boolean }) => {
    const query = new URLSearchParams({ layer: change.layer ?? layer });
    const pass = change.pass === undefined ? search.pass : change.pass;
    if (pass) {
      query.set("pass", pass);
    }
    if (change.clear ?? hideCloudy) {
      query.set("clear", "1");
    }
    return withLocale(locale, `/dashboard/fields/${field.id}?${query}`);
  };
  const backHref =
    context.role === "farmer"
      ? withLocale(locale, "/dashboard")
      : withLocale(locale, `/dashboard/farmers/${field.farmerId}#fields`);
  const drawHref = withLocale(locale, `/dashboard/fields/${field.id}/boundary`);
  // Book spraying from the field: the farmer's Bookings tab, or the farmer's
  // page for staff who book on their behalf. Pilots do not book.
  const bookHref = droneSpraying
    ? context.role === "farmer"
      ? withLocale(locale, "/dashboard/my-bookings#book-spray")
      : canWork
        ? withLocale(locale, `/dashboard/farmers/${field.farmerId}#book-spray`)
        : null
    : null;
  const showWeather = context.role !== "pilot";
  const pin = { latitude: field.latitude, longitude: field.longitude };
  const now = new Date();
  const acres = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  }).format(field.areaAcres);

  const details = (
    <>
      {showWeather ? (
        <Suspense fallback={<WeatherSkeleton label={t.weather.heading} />}>
          <FieldWeather pin={pin} locale={locale} t={t} />
        </Suspense>
      ) : null}
      {context.role === "pilot" ? null : (
        <Sowings
          context={context}
          field={field}
          canWork={canWork}
          search={search}
          locale={locale}
          t={t}
        />
      )}
      {context.role === "pilot" ? null : (
        <SoilTests
          context={context}
          fieldId={field.id}
          canWork={canWork}
          search={search}
          locale={locale}
          t={t}
        />
      )}
    </>
  );

  return (
    <>
      <BackLink href={backHref}>{c.back}</BackLink>
      <PageHeader
        title={cropMonitoring ? format(c.title, { field: field.name }) : field.name}
        description={`${field.cropName}, ${format(t.fields.acres, { area: acres })}`}
        action={
          <div className="flex flex-wrap gap-2">
            {cropMonitoring && field.boundary && canWork && canDrawBoundary(context.role) ? (
              <Link href={drawHref} className={buttonClass({ variant: "secondary", size: "sm" })}>
                <PolygonIcon weight="bold" className="size-4" aria-hidden />
                {c.editBoundary}
              </Link>
            ) : null}
            {bookHref ? (
              // Desktop only: phones get the pinned button at the bottom.
              <span className="hidden lg:contents">
                <Link href={bookHref} className={buttonClass({ size: "sm" })}>
                  <DroneIcon className="size-4" aria-hidden />
                  {c.bookThisField}
                </Link>
              </span>
            ) : null}
          </div>
        }
      />
      {search.status === "boundarySaved" ? (
        <StatusBanner kind="success" text={t.boundary.saved} />
      ) : null}
      {search.status === "boundaryRemoved" ? (
        <StatusBanner kind="success" text={t.boundary.removed} />
      ) : null}

      {!cropMonitoring ? null : !field.boundary ? (
        <Panel>
          <div className="flex flex-col items-start gap-3">
            <span className="flex size-12 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset">
              <PolygonIcon className="size-7" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold text-ink">{c.addBoundaryTitle}</h2>
            <p className="text-ink-muted">{format(c.addBoundaryText, { field: field.name })}</p>
            {canWork && canDrawBoundary(context.role) ? (
              <Link href={drawHref} className={buttonClass()}>
                <PolygonIcon weight="bold" className="size-5" aria-hidden />
                {c.addBoundary}
              </Link>
            ) : null}
          </div>
        </Panel>
      ) : !health || !latest ? (
        <Panel>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-ink">
              <GlobeHemisphereEastIcon className="size-6 text-brand" aria-hidden />
              {c.waiting}
            </p>
            {scanStatus ? (
              <p className="text-sm text-ink-muted">
                {format(c.lastChecked, {
                  time: formatCheckedTime(scanStatus.lastCheckedAt, locale),
                })}
                {scanStatus.lastError ? ` ${c.scanProblem}` : ""}
              </p>
            ) : null}
          </div>
        </Panel>
      ) : (
        <>
          <SegmentedTabs
            label={c.layer}
            items={INDEX_KINDS.map((kind) => ({
              href: viewHref({ layer: kind }),
              label: c.shortIndices[kind],
              active: kind === layer,
            }))}
          />

          {/* Phones: map, health, weather, soil tests, history. Desktop: the
              map and history on the left, the rest in a side column. */}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <div className="lg:col-start-1 lg:row-start-1">
              <FieldMap
                fieldName={field.name}
                boundary={field.boundary}
                pin={pin}
                layer={layer}
                selected={selected ?? latest}
                latest={latest}
                pixels={pixelsByPass.get((selected ?? latest).id) ?? null}
                latestHref={viewHref({ pass: null })}
                overlay={
                  showWeather ? (
                    <Suspense fallback={null}>
                      <FieldWeatherStrip pin={pin} locale={locale} t={t} />
                    </Suspense>
                  ) : null
                }
                locale={locale}
                t={t}
              />
            </div>
            <div className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <HealthSummary
                layer={layer}
                health={health}
                selected={selected ?? latest}
                latest={latest}
                pixels={pixelsByPass.get((selected ?? latest).id) ?? null}
                newest={newest}
                acres={field.areaAcres}
                now={now}
                locale={locale}
                t={t}
              />
              {details}
            </div>
            <div className="lg:col-start-1">
              <HistoryPanel
                boundary={field.boundary}
                layer={layer}
                health={health}
                selectedId={(selected ?? latest).id}
                pixelsByPass={pixelsByPass}
                hideCloudy={hideCloudy}
                viewHref={viewHref}
                locale={locale}
                t={t}
              />
            </div>
          </div>
        </>
      )}

      {field.boundary && latest ? null : details}

      {bookHref ? (
        <>
          {/* Phones: the main action stays in reach above the bottom bar. */}
          <div aria-hidden className="h-14 lg:hidden" />
          <Link
            href={bookHref}
            className={`${buttonClass()} fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 lg:hidden`}
          >
            <DroneIcon className="size-5" aria-hidden />
            {c.bookThisField}
          </Link>
        </>
      ) : null}
    </>
  );
}

// The current weather on the map (ADR 0031). Same cached forecast as the
// weather card, so it costs no extra request.
async function FieldWeatherStrip({
  pin,
  locale,
  t,
}: {
  pin: { latitude: number; longitude: number };
  locale: Locale;
  t: Dictionary;
}) {
  const forecast = await getFieldWeather(pin);
  return <WeatherStrip forecast={forecast} locale={locale} t={t.weather} />;
}

// Forecast around the field (ADR 0030), streamed in so a slow weather
// service never holds up the rest of the page.
async function FieldWeather({
  pin,
  locale,
  t,
}: {
  pin: { latitude: number; longitude: number };
  locale: Locale;
  t: Dictionary;
}) {
  const forecast = await getFieldWeather(pin);
  return <WeatherPanel forecast={forecast} locale={locale} t={t.weather} />;
}

function WeatherSkeleton({ label }: { label: string }) {
  return (
    <Panel title={label}>
      <Skeleton className="h-40" />
    </Panel>
  );
}

// Soil tests of the field (ADR 0029). Pilots cannot read them (RLS), so the
// section is not shown to them at all.
async function SoilTests({
  context,
  fieldId,
  canWork,
  search,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  fieldId: string;
  canWork: boolean;
  search: z.infer<typeof searchSchema>;
  locale: Locale;
  t: Dictionary;
}) {
  const s = t.soilTests;
  const tests = await listSoilTests(context, fieldId);
  const canEdit = canWork && canEditSoilTests(context.role);
  const pageHref = (query: string) =>
    withLocale(locale, `/dashboard/fields/${fieldId}${query}#soil-tests`);
  const editing: SoilTest | undefined = search.soilEdit
    ? tests.find((test) => test.id === search.soilEdit)
    : undefined;
  const adding = !editing && search.soilAdd === "1";
  const formTest = editing ?? (adding ? null : undefined);

  const banner =
    search.status === "soilTestSaved" ? (
      <StatusBanner kind="success" text={s.saved} />
    ) : search.status === "soilTestDeleted" ? (
      <StatusBanner kind="success" text={s.deleted} />
    ) : search.soilError ? (
      <StatusBanner kind="error" text={s.errors[search.soilError]} />
    ) : null;

  const form =
    canEdit && formTest !== undefined ? (
      <div className="space-y-3">
        <SoilTestForm
          action={saveSoilTestAction.bind(null, fieldId, formTest ? "edit" : "add")}
          tenantId={context.organizationId}
          fieldId={fieldId}
          testId={formTest?.id ?? crypto.randomUUID()}
          initial={
            formTest
              ? {
                  testedOn: formTest.testedOn,
                  labName: formTest.labName,
                  sampleId: formTest.sampleId,
                  values: formTest.values,
                  hasReport: formTest.reportPath !== null,
                }
              : null
          }
          today={indiaDate(new Date())}
          cancelHref={pageHref("")}
          t={s}
        />
        {formTest ? (
          <form action={deleteSoilTestAction.bind(null, fieldId, formTest.id)}>
            <Button
              variant="danger"
              size="sm"
              icon={<TrashIcon weight="bold" className="size-4" aria-hidden />}
            >
              {s.delete}
            </Button>
          </form>
        ) : null}
      </div>
    ) : null;

  return (
    <SoilTestsPanel
      tests={tests}
      canEdit={canEdit}
      addHref={pageHref("?soilAdd=1")}
      editHref={(testId) => pageHref(`?soilEdit=${testId}`)}
      reportHref={(testId) =>
        withLocale(locale, `/dashboard/fields/${fieldId}/soil-tests/${testId}/report`)
      }
      banner={banner}
      form={form}
      locale={locale}
      t={s}
    />
  );
}

// Sowings of the field (ADR 0033). Pilots cannot read them (RLS), so the
// section is not shown to them at all.
async function Sowings({
  context,
  field,
  canWork,
  search,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  field: FieldDetail;
  canWork: boolean;
  search: z.infer<typeof searchSchema>;
  locale: Locale;
  t: Dictionary;
}) {
  const s = t.sowings;
  const canEdit = canWork && canEditSowings(context.role);
  const recording = canEdit && search.sowingAdd === "1";
  const [sowings, crops] = await Promise.all([
    listSowings(context, field.id, locale),
    recording ? listCropOptions(context, locale) : null,
  ]);
  const pageHref = (query: string) =>
    withLocale(locale, `/dashboard/fields/${field.id}${query}#sowing`);

  const banner =
    search.status === "sowingSaved" ? (
      <StatusBanner kind="success" text={s.saved} />
    ) : search.status === "sowingDeleted" ? (
      <StatusBanner kind="success" text={s.deleted} />
    ) : search.sowingError ? (
      <StatusBanner
        kind="error"
        text={
          search.fieldAdded === "1"
            ? `${s.fieldAddedWithoutSowing} ${s.errors[search.sowingError]}`
            : s.errors[search.sowingError]
        }
      />
    ) : null;

  return (
    <SowingsPanel
      sowings={sowings}
      canEdit={canEdit}
      recordHref={pageHref("?sowingAdd=1")}
      deleteAction={(sowingId) => deleteSowingAction.bind(null, field.id, sowingId)}
      banner={banner}
      form={
        recording && crops ? (
          <SowingForm
            action={recordSowingAction.bind(null, field.id)}
            sowingId={crypto.randomUUID()}
            crops={crops}
            currentCropId={field.cropId}
            today={indiaDate(new Date())}
            cancelHref={pageHref("")}
            t={t}
          />
        ) : null
      }
      locale={locale}
      t={s}
    />
  );
}

function formatCheckedTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

// The index map of the field, tall on phones, with the pass shown, the
// legend and a note on what the pixels are.
function FieldMap({
  fieldName,
  boundary,
  pin,
  layer,
  selected,
  latest,
  pixels,
  latestHref,
  overlay,
  locale,
  t,
}: {
  fieldName: string;
  boundary: GeoPolygon;
  pin: { latitude: number; longitude: number };
  layer: IndexKind;
  // The pass on show: the latest clear one unless another was chosen.
  selected: Observation;
  latest: Observation;
  pixels: PixelCell[] | null;
  latestHref: string;
  overlay: React.ReactNode;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const cells = pixels ? cellsFor(layer, pixels) : [];
  const mapLabel = format(c.mapLabel, { index: c.indices[layer], field: fieldName });

  return (
    <section aria-label={mapLabel} className="space-y-3">
      {selected.id !== latest.id ? (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-sky-soft px-3 py-2 text-sm text-sky">
          {format(c.showingPass, { date: formatPassDate(selected.observedAt, locale) })}
          <Link
            href={latestHref}
            scroll={false}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            {c.showLatest}
          </Link>
        </p>
      ) : null}

      {cells.length > 0 ? (
        <>
          <CropHealthMap
            boundary={boundary}
            cells={cells.map((cell) => ({
              ring: cell.ring,
              color: indexColor(layer, cell.value),
            }))}
            pin={pin}
            label={mapLabel}
            overlay={overlay}
            fallback={
              <IndexHeatmap
                boundary={boundary}
                cells={cells}
                kind={layer}
                label={mapLabel}
                size={240}
                clipId="field-heatmap"
              />
            }
          />
          <IndexLegend kind={layer} low={c.low} high={c.high} />
          <p className="text-xs text-ink-muted">
            {c.pixelNote}
            {cells.some((cell) => cell.value === null) ? ` ${c.cloudPixels}` : ""}
          </p>
        </>
      ) : (
        <p className="rounded-[10px] bg-field px-3 py-2 text-sm text-ink-muted">
          {c.pixelsUnavailable}
        </p>
      )}
    </section>
  );
}

// The field average for the layer, its status and change, and how much of
// the field falls in each health zone.
function HealthSummary({
  layer,
  health,
  selected,
  latest,
  pixels,
  newest,
  acres,
  now,
  locale,
  t,
}: {
  layer: IndexKind;
  health: FieldHealth;
  selected: Observation;
  latest: Observation;
  pixels: PixelCell[] | null;
  newest: Observation | null;
  acres: number;
  now: Date;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const value = selected.values[layer] ?? 0;
  const status = healthStatus(layer, value);
  const cells = pixels ? cellsFor(layer, pixels) : [];
  const shares = zoneShares(layer, cells);
  const age = ageInDays(selected.observedAt, now);
  const isLatest = selected.id === latest.id;
  const change = passChanges(health.observations, layer).get(selected.id);
  const formatValue = (number: number) => formatIndex(number, locale);
  const { good, watch } = INDEX_SCALES[layer];
  const index = c.shortIndices[layer];

  return (
    <Panel>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-semibold text-ink">{c.indices[layer]}</h2>
            <p className="text-[13px] text-ink-muted">{c.indexHints[layer]}</p>
          </div>
          <Badge tone={STATUS_TONES[status]}>{c.status[status]}</Badge>
        </div>
        <div>
          <p className="text-xs text-ink-muted">
            {c.fieldAverage} · {formatPassDate(selected.observedAt, locale)}
          </p>
          <p className="text-[28px] leading-tight font-semibold text-brand tabular-nums">
            {formatValue(value)}
          </p>
          <p className="text-[13px] text-ink-muted">
            {change && change.change !== null && change.since ? (
              <>
                <ChangeText change={change.change} formatValue={formatValue} />{" "}
                {format(c.changeSince, { date: formatPassDate(change.since.observedAt, locale) })}
              </>
            ) : (
              c.firstReading
            )}
          </p>
        </div>

        {shares ? (
          <HealthZones
            shares={shares}
            acres={acres}
            heading={c.zonesHeading}
            labels={c.zones}
            ranges={{
              good: format(c.zoneRanges.good, { index, value: formatValue(good) }),
              watch: format(c.zoneRanges.watch, {
                index,
                low: formatValue(watch),
                high: formatValue(good),
              }),
              stressed: format(c.zoneRanges.stressed, { index, value: formatValue(watch) }),
              hidden: c.zoneRanges.hidden,
            }}
            formatShare={(share, zoneAcres) =>
              format(c.zoneShare, {
                pct: String(Math.round(share * 100)),
                acres: new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                }).format(zoneAcres),
              })
            }
          />
        ) : null}

        {isLatest && newest && newest.id !== latest.id ? (
          <p className="rounded-[10px] bg-field px-3 py-2 text-sm text-ink">
            {format(c.latestCloudy, {
              date: formatPassDate(newest.observedAt, locale),
              clearDate: formatPassDate(latest.observedAt, locale),
            })}
          </p>
        ) : null}
        {isLatest && age > STALE_AFTER_DAYS ? (
          <p className="rounded-[10px] bg-sun-soft px-3 py-2 text-sm text-sun-ink">
            {format(c.stale, { days: String(age) })}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}

// Recent passes as cards and as a chart; both pick the pass shown above.
function HistoryPanel({
  boundary,
  layer,
  health,
  selectedId,
  pixelsByPass,
  hideCloudy,
  viewHref,
  locale,
  t,
}: {
  boundary: GeoPolygon;
  layer: IndexKind;
  health: FieldHealth;
  selectedId: string;
  pixelsByPass: Map<string, PixelCell[] | null>;
  hideCloudy: boolean;
  viewHref: (change: { pass?: string | null; clear?: boolean }) => string;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const changes = passChanges(health.observations, layer);
  const formatValue = (number: number) => formatIndex(number, locale);
  // Newest first.
  const passes = health.observations.filter((pass) => !hideCloudy || pass.values[layer] !== null);
  const hasCloudy = health.observations.some((pass) => pass.values[layer] === null);

  return (
    <Panel title={c.history} icon={<GlobeHemisphereEastIcon className="size-5" />}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-muted">{c.historyHint}</p>
          {hasCloudy ? (
            <Link
              href={viewHref({ clear: !hideCloudy })}
              scroll={false}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              <CloudIcon weight="bold" className="size-4" aria-hidden />
              {hideCloudy ? c.showCloudy : c.hideCloudy}
            </Link>
          ) : null}
        </div>

        <PassHistory
          kind={layer}
          boundary={boundary}
          selectedId={selectedId}
          cloudyLabel={c.cloudyPass}
          thumbnailLabel={(date) => format(c.thumbnail, { index: c.indices[layer], date })}
          formatValue={formatValue}
          passes={passes.map((pass) => {
            const pixels = pixelsByPass.get(pass.id);
            return {
              id: pass.id,
              date: formatPassDate(pass.observedAt, locale),
              value: pass.values[layer],
              change: changes.get(pass.id)?.change ?? null,
              cloudText: format(c.cloud, { pct: String(Math.round(pass.cloudCoverPct)) }),
              cells: pixels ? cellsFor(layer, pixels) : null,
              href: viewHref({ pass: pass.id }),
            };
          })}
        />

        {passes.length > 1 ? (
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-ink">
              {format(c.trend, { count: String(passes.length) })}
            </h3>
            <TrendChart
              kind={layer}
              selectedId={selectedId}
              label={format(c.trend, { count: String(passes.length) })}
              bandLabels={c.status}
              formatValue={formatValue}
              points={[...passes].reverse().map((pass) => ({
                id: pass.id,
                date: formatPassDate(pass.observedAt, locale),
                value: pass.values[layer],
                href: pass.values[layer] === null ? undefined : viewHref({ pass: pass.id }),
              }))}
            />
          </div>
        ) : null}
      </div>
    </Panel>
  );
}

export default async function FieldHealthPage({
  params,
  searchParams,
}: PageProps<"/[lang]/dashboard/fields/[id]">) {
  const { locale, t } = await getDictionary();
  return (
    <Page width="wide">
      <Suspense fallback={<FieldSkeleton />}>
        <FieldHealthContent params={params} searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}

// Loading placeholder in the field page's shape: heading, layer tabs, the
// tall map, and the side cards.
function FieldSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-2/3 max-w-sm" />
        <Skeleton className="h-3.5 w-40" />
      </div>
      <Skeleton className="h-12 rounded-xl" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[60vh] max-h-[560px] min-h-80 rounded-[14px] lg:h-[560px]" />
        <div className="space-y-6">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    </div>
  );
}
