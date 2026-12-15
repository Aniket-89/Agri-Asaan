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
  Badge,
  Button,
  buttonClass,
  Page,
  PageHeader,
  Panel,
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
  INDEX_SCALES,
  isIndexKind,
  layerGroup,
  listFieldHealth,
  loadPixelCells,
  MAP_LAYERS,
  photoCells,
  STALE_AFTER_DAYS,
  type FieldHealth,
  type GridCell,
  type IndexKind,
  type MapLayer,
  type Observation,
  type PixelCell,
} from "@/modules/crop-monitoring";
import {
  formatAge,
  formatIndex,
  formatPassDate,
  STATUS_TONES,
} from "@/modules/crop-monitoring/components/crop-health-card";
import { CropHealthMap } from "@/modules/crop-monitoring/components/crop-health-map";
import { IndexHeatmap, IndexLegend } from "@/modules/crop-monitoring/components/index-heatmap";
import { GLASS } from "@/modules/crop-monitoring/components/glass";
import { HealthGauge } from "@/modules/crop-monitoring/components/health-gauge";
import { LayerTabs, layerLabel } from "@/modules/crop-monitoring/components/layer-tabs";
import { MapFrame, type MapStat } from "@/modules/crop-monitoring/components/map-frame";
import { PassHistory } from "@/modules/crop-monitoring/components/pass-history";
import { TrendChart } from "@/modules/crop-monitoring/components/trend-chart";
import { DropAlert, PatchesLegend } from "@/modules/crop-monitoring/components/season-notes";
import {
  cropStage,
  passChanges,
  vigourDrop,
  weakPatches,
  zoneShares,
  type ZoneKey,
} from "@/modules/crop-monitoring/pass-summary";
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
import { WeatherTiles } from "@/modules/weather/components/weather-tiles";

import { deleteSoilTestAction, saveSoilTestAction } from "../soil-test-actions";
import { deleteSowingAction, recordSowingAction } from "../sowing-actions";

export const instant = false;

const searchSchema = z.object({
  layer: z.enum(MAP_LAYERS).catch("ndvi"),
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
  const [pixelList, scanStatus, sowings] = await Promise.all([
    Promise.all(clearPasses.map((pass) => loadPixelCells(context, pass))),
    cropMonitoring && field.boundary ? getScanStatus(context, field.id) : null,
    // The latest sowing dates the crop stage; pilots cannot read sowings.
    latest && context.role !== "pilot" ? listSowings(context, field.id, locale) : [],
  ]);
  const pixelsByPass = new Map(clearPasses.map((pass, index) => [pass.id, pixelList[index]]));
  // A sharp fall in vigour since the previous clear pass (ADR 0038).
  const drop = health ? vigourDrop(health.observations) : null;
  const shown = clearPasses.find((pass) => pass.id === search.pass) ?? latest;
  const shownPixels = (shown && pixelsByPass.get(shown.id)) ?? null;
  const layer = search.layer;
  const hideCloudy = search.clear === "1";
  // This page with some of its view settings changed; the rest are kept.
  const viewHref = (change: { layer?: MapLayer; pass?: string | null; clear?: boolean }) => {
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
  // Book spraying from the field: the farmer's Bookings tab, or the new
  // booking page for staff who book on their behalf. Pilots do not book.
  const bookHref = droneSpraying
    ? context.role === "farmer"
      ? withLocale(locale, "/dashboard/my-bookings#book-spray")
      : canWork
        ? withLocale(locale, `/dashboard/bookings/new?farmer=${field.farmerId}#book-spray`)
        : null
    : null;
  // A reading has a tall chart beside the weather, so the tiles stack there.
  const tilesShape = isIndexKind(layer) ? "lg:w-[200px] lg:grid-cols-1" : "lg:w-[340px]";
  const showWeather = context.role !== "pilot";
  const pin = { latitude: field.latitude, longitude: field.longitude };
  const now = new Date();
  const acres = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  }).format(field.areaAcres);

  // Below the crop health: the weather ahead, then the field's records.
  const details =
    context.role === "pilot" ? null : (
      <div className="space-y-5">
        <Suspense fallback={<WeatherSkeleton label={t.weather.heading} />}>
          <FieldWeather pin={pin} showNow={!latest} locale={locale} t={t} />
        </Suspense>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2 lg:items-start">
          <Sowings
            context={context}
            field={field}
            canWork={canWork}
            search={search}
            locale={locale}
            t={t}
          />
          <SoilTests
            context={context}
            fieldId={field.id}
            canWork={canWork}
            search={search}
            locale={locale}
            t={t}
          />
        </div>
      </div>
    );

  return (
    <>
      <PageHeader
        large
        back={{ href: backHref, label: context.role === "farmer" ? c.back : c.backToFarmer }}
        title={field.name}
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
            <span className="flex size-12 items-center justify-center rounded-control bg-olive-100 text-olive-700 ">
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
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <FieldMap
              fieldName={field.name}
              boundary={field.boundary}
              pin={pin}
              layer={layer}
              health={health}
              selected={shown ?? latest}
              latest={latest}
              pixels={shownPixels}
              viewHref={viewHref}
              now={now}
              locale={locale}
              t={t}
            />
            <div className="flex flex-col gap-5">
              <DropAlert
                drop={drop}
                text={
                  drop
                    ? format(c.dropAlert, {
                        amount: formatIndex(drop.drop, locale),
                        date: formatPassDate(drop.since.observedAt, locale),
                      })
                    : ""
                }
              />
              <HealthSummary
                layer={layer}
                selected={shown ?? latest}
                latest={latest}
                pixels={shownPixels}
                newest={newest}
                acres={field.areaAcres}
                facts={
                  <FieldFacts
                    health={health}
                    selected={shown ?? latest}
                    sownOn={sowings[0]?.sownOn ?? null}
                    canSeeSowings={context.role !== "pilot"}
                    lastCheckedAt={scanStatus?.lastCheckedAt ?? null}
                    now={now}
                    locale={locale}
                    t={t}
                  />
                }
                now={now}
                locale={locale}
                t={t}
              />
            </div>
          </div>
          <div className="flex flex-col gap-5 lg:flex-row">
            <HistoryPanel
              boundary={field.boundary}
              layer={layer}
              health={health}
              selectedId={(shown ?? latest).id}
              pixelsByPass={pixelsByPass}
              hideCloudy={hideCloudy}
              viewHref={viewHref}
              locale={locale}
              t={t}
            />
            {showWeather ? (
              <Suspense
                fallback={<Skeleton className={`h-52 shrink-0 rounded-card ${tilesShape}`} />}
              >
                <FieldWeatherNow pin={pin} className={tilesShape} locale={locale} t={t} />
              </Suspense>
            ) : null}
          </div>
        </>
      )}

      {details}

      {bookHref ? (
        <>
          {/* Phones: the main action stays in reach above the bottom bar. */}
          <div aria-hidden className="h-14 lg:hidden" />
          <Link
            href={bookHref}
            className={`${buttonClass()} fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-20 lg:hidden`}
          >
            <DroneIcon className="size-5" aria-hidden />
            {c.bookThisField}
          </Link>
        </>
      ) : null}
    </>
  );
}

// The current weather beside the passes (ADR 0031). Same cached forecast as the
// weather card, so it costs no extra request.
async function FieldWeatherNow({
  pin,
  className,
  locale,
  t,
}: {
  pin: { latitude: number; longitude: number };
  className: string;
  locale: Locale;
  t: Dictionary;
}) {
  const forecast = await getFieldWeather(pin);
  return <WeatherTiles className={className} forecast={forecast} locale={locale} t={t.weather} />;
}

// Forecast around the field (ADR 0030), streamed in so a slow weather
// service never holds up the rest of the page.
async function FieldWeather({
  pin,
  showNow,
  locale,
  t,
}: {
  pin: { latitude: number; longitude: number };
  showNow: boolean;
  locale: Locale;
  t: Dictionary;
}) {
  const forecast = await getFieldWeather(pin);
  return <WeatherPanel forecast={forecast} showNow={showNow} locale={locale} t={t.weather} />;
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

// The cells to draw for a layer: index values, the weak patches, or the
// true-colour photo.
function layerCells(layer: MapLayer, pixels: readonly PixelCell[]): GridCell[] {
  if (layer === "photo") {
    return photoCells(pixels);
  }
  if (layer === "patches") {
    return weakPatches(pixels)?.cells ?? [];
  }
  return cellsFor(layer, pixels);
}

// Whether a pass's pixel file can draw the layer: files from before
// processing v4 have no photo and none of the newer indices.
function layerAvailable(layer: MapLayer, pixels: readonly PixelCell[]): boolean {
  if (layer === "photo") {
    return pixels.some((cell) => cell.rgb !== null);
  }
  if (layer === "patches") {
    return weakPatches(pixels) !== null;
  }
  return pixels.some((cell) => cell[layer] !== null);
}

function formatAcres(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    minimumFractionDigits: 1,
    // Small patches keep a second decimal, so they never read as 0.0.
    maximumFractionDigits: value < 0.1 ? 2 : 1,
  }).format(value);
}

// The key numbers on the map: the field average for the layer, its change
// since the clear pass before, and how much of the field is clearly weaker.
function mapStats(
  layer: MapLayer,
  health: FieldHealth,
  selected: Observation,
  pixels: PixelCell[] | null,
  locale: Locale,
  t: Dictionary
): MapStat[] {
  const c = t.cropHealth;
  const stats: MapStat[] = [];
  if (isIndexKind(layer)) {
    const value = selected.values[layer];
    if (value === null) {
      return [];
    }
    stats.push({
      key: "value",
      value: formatIndex(value, locale),
      label: `${c.fieldAverage} (${c.shortIndices[layer]})`,
    });
    const change = passChanges(health.observations, layer).get(selected.id);
    if (change && change.change !== null && change.since) {
      const rounded = Math.round(change.change * 100) / 100;
      const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "±";
      stats.push({
        key: "change",
        value: `${sign}${formatIndex(Math.abs(rounded), locale)}`,
        label: format(c.changeSince, { date: formatPassDate(change.since.observedAt, locale) }),
      });
    }
  }
  // Weak patches come from vigour, so they sit beside vigour readings only.
  const patches = pixels && layerGroup(layer) === "vigour" ? weakPatches(pixels) : null;
  if (patches) {
    stats.push({
      key: "patches",
      value: `${Math.round(patches.share * 100)}%`,
      label: c.layers.patches,
    });
  }
  return stats;
}

// The map of the field for the chosen layer, with the pass shown and the key
// numbers on it, the layer tabs, and the legend. The frame stays when a pass
// cannot draw the layer, so another can always be chosen.
function FieldMap({
  fieldName,
  boundary,
  pin,
  layer,
  health,
  selected,
  latest,
  pixels,
  viewHref,
  now,
  locale,
  t,
}: {
  fieldName: string;
  boundary: GeoPolygon;
  pin: { latitude: number; longitude: number };
  layer: MapLayer;
  health: FieldHealth;
  // The pass on show: the latest clear one unless another was chosen.
  selected: Observation;
  latest: Observation;
  pixels: PixelCell[] | null;
  viewHref: (change: { layer?: MapLayer; pass?: string | null }) => string;
  now: Date;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const available = pixels !== null && layerAvailable(layer, pixels);
  const cells = available ? layerCells(layer, pixels) : [];
  const colourKind: IndexKind = isIndexKind(layer) ? layer : "ndvi";
  const mapLabel = format(c.mapLabel, { index: layerLabel(layer, c), field: fieldName });

  return (
    <section aria-label={mapLabel} className="relative min-w-0 space-y-3">
      <MapFrame
        stats={mapStats(layer, health, selected, pixels, locale, t)}
        pass={
          <div
            className={`${GLASS} flex flex-col items-end rounded-[18px] px-3.5 py-2 text-[13px] text-white xl:flex-row xl:items-center xl:gap-3`}
          >
            <p className="tabular-nums">
              <span className="font-semibold">{formatPassDate(selected.observedAt, locale)}</span>,{" "}
              {formatAge(ageInDays(selected.observedAt, now), c)}
            </p>
            {selected.id !== latest.id ? (
              <Link
                href={viewHref({ pass: null })}
                scroll={false}
                className="-mb-1 inline-flex min-h-9 items-center font-semibold underline underline-offset-2 xl:-my-2"
              >
                {c.showLatest}
              </Link>
            ) : null}
          </div>
        }
      >
        {cells.length > 0 ? (
          <CropHealthMap
            boundary={boundary}
            cells={cells.map((cell) => ({
              ring: cell.ring,
              color: cell.color ?? indexColor(colourKind, cell.value),
            }))}
            pin={pin}
            label={mapLabel}
            fallback={
              <IndexHeatmap
                boundary={boundary}
                cells={cells}
                kind={colourKind}
                label={mapLabel}
                size={240}
                clipId="field-heatmap"
              />
            }
          />
        ) : (
          <div className="flex size-full items-center justify-center p-8">
            <p className="max-w-xs text-center text-sm text-ink-muted">
              {pixels && !available ? c.notInPass : c.pixelsUnavailable}
            </p>
          </div>
        )}
      </MapFrame>
      <LayerTabs layer={layer} viewHref={(next) => viewHref({ layer: next })} t={c} />
      {cells.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-1">
          {isIndexKind(layer) ? (
            <IndexLegend kind={layer} low={c.low} high={c.high} />
          ) : layer === "patches" ? (
            <PatchesLegend weak={c.patchesWeak} rest={c.patchesRest} />
          ) : null}
          <p className="text-xs text-ink-muted">
            {c.pixelNote}
            {layer !== "photo" && cells.some((cell) => cell.value === null)
              ? ` ${c.cloudPixels}`
              : ""}
          </p>
        </div>
      ) : null}
    </section>
  );
}

const GAUGE_ORDER: readonly ZoneKey[] = ["good", "watch", "stressed", "hidden"];

// What the layer says about the field on the pass shown: for a reading, its
// status and how much of the field falls in each band.
function HealthSummary({
  layer,
  selected,
  latest,
  pixels,
  newest,
  acres,
  facts,
  now,
  locale,
  t,
}: {
  layer: MapLayer;
  selected: Observation;
  latest: Observation;
  pixels: PixelCell[] | null;
  newest: Observation | null;
  acres: number;
  facts: React.ReactNode;
  now: Date;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const age = ageInDays(selected.observedAt, now);
  const isLatest = selected.id === latest.id;
  const card = (title: string, hint: string, body: React.ReactNode, badge?: React.ReactNode) => (
    <Panel className="flex flex-1 flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-[15px] leading-tight font-semibold text-olive-950">{title}</h2>
          <p className="text-[13px] text-ink-muted">{hint}</p>
        </div>
        {badge}
      </div>
      {body}
      {isLatest && newest && newest.id !== latest.id ? (
        <p className="rounded-control bg-field px-3 py-2 text-sm text-ink">
          {format(c.latestCloudy, {
            date: formatPassDate(newest.observedAt, locale),
            clearDate: formatPassDate(latest.observedAt, locale),
          })}
        </p>
      ) : null}
      {isLatest && age > STALE_AFTER_DAYS ? (
        <p className="rounded-control bg-sun-soft px-3 py-2 text-sm text-sun-ink">
          {format(c.stale, { days: String(age) })}
        </p>
      ) : null}
      {facts}
    </Panel>
  );

  if (layer === "photo") {
    return card(
      c.photoTitle,
      format(c.photoHint, { date: formatPassDate(selected.observedAt, locale) }),
      null
    );
  }

  if (layer === "patches") {
    const patches = pixels ? weakPatches(pixels) : null;
    return card(
      c.patchesTitle,
      c.patchesHint,
      <p className="text-sm text-ink">
        {!patches
          ? c.pixelsUnavailable
          : patches.share >= 0.005
            ? format(c.patchesShare, {
                pct: String(Math.round(patches.share * 100)),
                acres: formatAcres(patches.share * acres, locale),
              })
            : c.patchesNone}
      </p>
    );
  }

  const value = selected.values[layer];
  if (value === null) {
    return card(
      c.indices[layer],
      c.indexHints[layer],
      <p className="rounded-control bg-field px-3 py-2 text-sm text-ink-muted">{c.notInPass}</p>
    );
  }
  const signal = INDEX_SCALES[layer].signal;
  const labels = { ...(signal ? c.signalStatus[signal] : c.status), hidden: c.zones.hidden };
  const status = healthStatus(layer, value);
  const shares = zoneShares(layer, pixels ? cellsFor(layer, pixels) : []);
  return card(
    c.indices[layer],
    c.indexHints[layer],
    shares ? (
      <HealthGauge
        value={`${Math.round(shares.good * 100)}%`}
        caption={labels.good}
        parts={GAUGE_ORDER.filter((zone) => zone !== "hidden" || shares.hidden >= 0.005).map(
          (zone) => ({
            key: zone,
            amount: shares[zone],
            label: labels[zone],
            text:
              shares[zone] < 0.005
                ? "0%"
                : format(c.zoneShare, {
                    pct: String(Math.round(shares[zone] * 100)),
                    acres: formatAcres(shares[zone] * acres, locale),
                  }),
          })
        )}
      />
    ) : null,
    <Badge tone={STATUS_TONES[status]}>{labels[status]}</Badge>
  );
}

// Short facts under the reading: crop stage, trend, sky and the last scan.
function FieldFacts({
  health,
  selected,
  sownOn,
  canSeeSowings,
  lastCheckedAt,
  now,
  locale,
  t,
}: {
  health: FieldHealth;
  selected: Observation;
  // The field's latest sowing date, if recorded.
  sownOn: string | null;
  canSeeSowings: boolean;
  lastCheckedAt: string | null;
  now: Date;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  const stage = cropStage(health.observations, sownOn, now);
  return (
    <dl aria-label={c.facts.heading} className="space-y-2.5 border-t border-line pt-4">
      {stage.daysSinceSowing !== null ? (
        <Fact
          label={c.stageTitle}
          value={format(c.stageDays, { days: String(stage.daysSinceSowing) })}
        />
      ) : canSeeSowings ? (
        <Fact label={c.stageTitle} value={c.stageNoSowing} quiet />
      ) : null}
      {stage.trend ? <Fact label={c.facts.trend} value={c.stageTrend[stage.trend]} /> : null}
      <Fact
        label={c.facts.sky}
        value={format(c.facts.clear, { pct: String(Math.round(100 - selected.cloudCoverPct)) })}
      />
      {lastCheckedAt ? (
        <Fact label={c.facts.checked} value={formatCheckedTime(lastCheckedAt, locale)} />
      ) : null}
    </dl>
  );
}

function Fact({ label, value, quiet = false }: { label: string; value: string; quiet?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-[13px]">
      <dt className="shrink-0 text-ink-muted">{label}</dt>
      <dd className={`text-right ${quiet ? "text-ink-muted" : "font-semibold text-ink"}`}>
        {value}
      </dd>
    </div>
  );
}

// Recent passes as cards and, for an index, as a chart; both pick the pass
// shown above.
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
  layer: MapLayer;
  health: FieldHealth;
  selectedId: string;
  pixelsByPass: Map<string, PixelCell[] | null>;
  hideCloudy: boolean;
  viewHref: (change: { pass?: string | null; clear?: boolean }) => string;
  locale: Locale;
  t: Dictionary;
}) {
  const c = t.cropHealth;
  // The photo and weak patches follow NDVI for which passes were clear.
  const kind: IndexKind = isIndexKind(layer) ? layer : "ndvi";
  const changes = passChanges(health.observations, kind);
  const formatValue = (number: number) => formatIndex(number, locale);
  // Newest first.
  const passes = health.observations.filter((pass) => !hideCloudy || pass.values[kind] !== null);
  const hasCloudy = health.observations.some((pass) => pass.values[kind] === null);
  const showChart = isIndexKind(layer) && passes.length > 1;
  const label = (pass: Observation, pixels: PixelCell[] | null | undefined) => {
    if (layer === "photo") {
      return format(c.cloud, { pct: String(Math.round(pass.cloudCoverPct)) });
    }
    if (layer === "patches") {
      const patches = pixels ? weakPatches(pixels) : null;
      return patches
        ? format(c.patchesShort, { pct: String(Math.round(patches.share * 100)) })
        : undefined;
    }
    return undefined;
  };

  return (
    <Panel
      title={c.passes}
      className="min-w-0 lg:flex-1"
      action={
        hasCloudy ? (
          <Link
            href={viewHref({ clear: !hideCloudy })}
            scroll={false}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            <CloudIcon weight="bold" className="size-4" aria-hidden />
            {hideCloudy ? c.showCloudy : c.hideCloudy}
          </Link>
        ) : null
      }
    >
      <div className="space-y-6">
        <PassHistory
          kind={kind}
          boundary={boundary}
          selectedId={selectedId}
          cloudyLabel={c.cloudyPass}
          thumbnailLabel={(date) => format(c.thumbnail, { index: layerLabel(layer, c), date })}
          formatValue={formatValue}
          passes={passes.map((pass) => {
            const pixels = pixelsByPass.get(pass.id);
            return {
              id: pass.id,
              date: formatPassDate(pass.observedAt, locale),
              value: pass.values[kind],
              change: changes.get(pass.id)?.change ?? null,
              cloudText: format(c.cloud, { pct: String(Math.round(pass.cloudCoverPct)) }),
              cells: pixels && layerAvailable(layer, pixels) ? layerCells(layer, pixels) : null,
              label: label(pass, pixels),
              href: viewHref({ pass: pass.id }),
            };
          })}
        />

        {showChart && isIndexKind(layer) ? (
          <div className="space-y-1">
            <h3 className="text-[13px] font-semibold text-olive-950">
              {format(c.trend, { count: String(passes.length) })}
            </h3>
            <p className="pb-1 text-[13px] text-ink-muted">{c.historyHint}</p>
            {(["narrow", "wide"] as const).map((shape) => (
              // Two drawings, one shown: each keeps its words readable.
              <div key={shape} className={shape === "wide" ? "max-sm:hidden" : "sm:hidden"}>
                <TrendChart
                  kind={layer}
                  shape={shape}
                  selectedId={selectedId}
                  label={format(c.trend, { count: String(passes.length) })}
                  bandLabels={
                    INDEX_SCALES[layer].signal
                      ? c.signalStatus[INDEX_SCALES[layer].signal]
                      : c.status
                  }
                  formatValue={formatValue}
                  points={[...passes].reverse().map((pass) => ({
                    id: pass.id,
                    date: formatPassDate(pass.observedAt, locale),
                    value: pass.values[layer],
                    href: pass.values[layer] === null ? undefined : viewHref({ pass: pass.id }),
                  }))}
                />
              </div>
            ))}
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

// Loading placeholder in the field page's shape: heading, the tall map, and
// the reading card.
function FieldSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-2/3 max-w-sm" />
        <Skeleton className="h-3.5 w-40" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[52vh] max-h-[520px] min-h-[380px] rounded-card lg:h-[520px]" />
        <div className="space-y-6">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    </div>
  );
}
