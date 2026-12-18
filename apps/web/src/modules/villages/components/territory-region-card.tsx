import {
  CaretDownIcon,
  HouseLineIcon,
  PlusIcon,
  UserIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { Badge, Button, controlClass, controlOnTintClass, Field } from "@/components/ui";
import { format, type Dictionary } from "@/lib/i18n";
import type { Places } from "@/modules/places";
import { PlacePicker } from "@/modules/places/components/place-picker";

import type { TerritoryOverview, TerritoryRegion } from "../territory.service";

type FormAction = (formData: FormData) => Promise<void>;

export type TerritoryActions = {
  createVillage: FormAction;
  assignRegionalAdmin: FormAction;
  removeRegionalAdmin: FormAction;
  assignMitra: FormAction;
  removeMitra: FormAction;
  addDistrict: FormAction;
  removeDistrict: FormAction;
  addTehsil: FormAction;
  removeTehsil: FormAction;
  setRate: FormAction;
};

type Props = {
  region: TerritoryRegion;
  overview: TerritoryOverview;
  places: Places | null;
  actions: TerritoryActions;
  t: Dictionary["territory"];
};

function Hidden({ values }: { values: Record<string, string> }) {
  return Object.entries(values).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
}

function AssignForm({
  action,
  hidden,
  candidates,
  placeholder,
  submit,
  onTint = false,
}: {
  action: FormAction;
  hidden: Record<string, string>;
  candidates: { id: string; name: string }[];
  placeholder: string;
  submit: string;
  onTint?: boolean;
}) {
  if (candidates.length === 0) {
    return null;
  }
  return (
    <form action={action} className="flex gap-2">
      <Hidden values={hidden} />
      <select
        name="userId"
        required
        defaultValue=""
        aria-label={placeholder}
        className={`${onTint ? controlOnTintClass : controlClass} min-w-0`}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {candidates.map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {candidate.name}
          </option>
        ))}
      </select>
      <Button variant="secondary" className="shrink-0">
        {submit}
      </Button>
    </form>
  );
}

// A person or a place as a chip, with a remove button for those who may.
function Chip({
  label,
  person = false,
  remove,
  removeLabel,
}: {
  label: string;
  person?: boolean;
  remove?: { action: FormAction; hidden: Record<string, string> };
  removeLabel: string;
}) {
  return (
    <li
      className={`flex min-h-10 items-center gap-2 rounded-full py-1 pr-1 text-[13px] font-semibold text-ink ${
        person ? "bg-surface pl-1 shadow-soft" : "bg-field pl-3.5"
      }`}
    >
      {person ? (
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-sand text-sand-ink"
        >
          <UserIcon className="size-4" />
        </span>
      ) : null}
      <span className="min-w-0 truncate">{label}</span>
      {remove ? (
        <form action={remove.action}>
          <Hidden values={remove.hidden} />
          <button
            aria-label={`${removeLabel}: ${label}`}
            title={removeLabel}
            className="flex size-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-clay-soft hover:text-clay"
          >
            <XIcon weight="bold" className="size-3.5" aria-hidden />
          </button>
        </form>
      ) : (
        <span className="pr-2" />
      )}
    </li>
  );
}

// A titled block on the region's side column.
function Side({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5 py-4 first:pt-0 last:pb-0">
      <h4 className="text-[13px] font-semibold text-ink-muted">{title}</h4>
      {children}
    </div>
  );
}

// Folded under one line until needed.
function Fold({
  summary,
  open = false,
  children,
}: {
  summary: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-[14px] bg-field" open={open}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <PlusIcon weight="bold" className="size-4" aria-hidden />
          {summary}
        </span>
        <CaretDownIcon
          className="size-4 text-ink-faint transition group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="space-y-3 px-4 pb-4">{children}</div>
    </details>
  );
}

// One region: its villages and their mitras on the left; who runs it, what
// it charges and which places it covers on the right.
export function TerritoryRegionCard({ region, overview, places, actions, t }: Props) {
  const assignedAdminIds = new Set(region.regionalAdmins.map((admin) => admin.id));
  const mitraCount = new Set(region.villages.flatMap((v) => v.mitras.map((m) => m.id))).size;
  const rate =
    region.ratePerAcre !== null
      ? format(t.ratePerAcre, {
          rate: new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
          }).format(region.ratePerAcre),
        })
      : t.noRateSet;

  return (
    <section
      className="rounded-card bg-surface p-4 shadow-raised sm:p-6"
      aria-labelledby={`region-${region.id}`}
    >
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
        <div className="min-w-0">
          <h2
            id={`region-${region.id}`}
            className="flex flex-wrap items-center gap-2 text-[22px] leading-tight tracking-[-0.02em] text-ink"
          >
            {region.name}
            {region.isActive ? null : <Badge tone="neutral">{t.inactive}</Badge>}
          </h2>
          {region.canManage ? null : (
            <p className="mt-0.5 text-[13px] text-ink-muted">{t.readOnly}</p>
          )}
        </div>
        <p className="text-[13px] text-ink-muted tabular-nums">
          {[
            region.villages.length === 1
              ? t.oneVillage
              : format(t.villageCount, { count: region.villages.length }),
            mitraCount === 1 ? t.oneMitra : format(t.mitraCount, { count: mitraCount }),
            region.ratePerAcre !== null ? rate : null,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-ink">{t.villages}</h3>
          {region.villages.length === 0 ? (
            <p className="text-sm text-ink-muted">{t.noVillages}</p>
          ) : null}
          <ul className="grid gap-3 sm:grid-cols-2">
            {region.villages.map((village) => {
              const assignedMitraIds = new Set(village.mitras.map((mitra) => mitra.id));
              return (
                <li key={village.id} className="flex flex-col gap-3 rounded-[16px] bg-field p-3.5">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-sand-soft text-sand-ink"
                    >
                      <HouseLineIcon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                        {village.name}
                        {village.isActive ? null : <Badge tone="neutral">{t.inactive}</Badge>}
                      </p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {[
                          village.lgdCode ? `LGD ${village.lgdCode}` : null,
                          village.latitude === null || village.longitude === null ? t.noPin : null,
                        ]
                          .filter(Boolean)
                          .join(", ") || t.onMap}
                      </p>
                    </div>
                  </div>
                  {village.mitras.length === 0 ? (
                    <p className="text-[13px] font-medium text-ember-ink">{t.noMitras}</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2" aria-label={t.mitras}>
                      {village.mitras.map((mitra) => (
                        <Chip
                          key={mitra.id}
                          person
                          label={mitra.name}
                          removeLabel={t.remove}
                          remove={
                            region.canManage
                              ? {
                                  action: actions.removeMitra,
                                  hidden: { villageId: village.id, userId: mitra.id },
                                }
                              : undefined
                          }
                        />
                      ))}
                    </ul>
                  )}
                  {region.canManage ? (
                    <div className="mt-auto">
                      <AssignForm
                        action={actions.assignMitra}
                        hidden={{ villageId: village.id }}
                        candidates={overview.mitraCandidates.filter(
                          (c) => !assignedMitraIds.has(c.id)
                        )}
                        placeholder={t.chooseMitra}
                        submit={t.assign}
                        onTint
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {region.canManage ? (
            <Fold summary={t.addVillage} open={region.villages.length === 0}>
              <form
                action={actions.createVillage}
                className="grid items-start gap-4 sm:grid-cols-2"
              >
                <input type="hidden" name="regionId" value={region.id} />
                <Field label={t.villageName}>
                  <input name="name" required maxLength={120} className={controlOnTintClass} />
                </Field>
                <Field label={t.lgdCode}>
                  <input
                    name="lgdCode"
                    inputMode="numeric"
                    pattern="[0-9]{1,10}"
                    className={controlOnTintClass}
                  />
                </Field>
                <Field label={t.latitude}>
                  <input
                    name="latitude"
                    type="number"
                    step="0.000001"
                    min={-90}
                    max={90}
                    className={controlOnTintClass}
                  />
                </Field>
                <Field label={t.longitude}>
                  <input
                    name="longitude"
                    type="number"
                    step="0.000001"
                    min={-180}
                    max={180}
                    className={controlOnTintClass}
                  />
                </Field>
                <Button className="sm:col-span-2" block>
                  {t.addVillage}
                </Button>
              </form>
            </Fold>
          ) : null}
        </div>

        <div className="divide-y divide-line lg:border-l lg:border-line lg:pl-6">
          <Side title={t.regionalAdmins}>
            {region.regionalAdmins.length === 0 ? (
              <p className="text-[13px] font-medium text-ember-ink">{t.noRegionalAdmins}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {region.regionalAdmins.map((admin) => (
                  <Chip
                    key={admin.id}
                    person
                    label={admin.name}
                    removeLabel={t.remove}
                    remove={
                      overview.canManageRegions
                        ? {
                            action: actions.removeRegionalAdmin,
                            hidden: { regionId: region.id, userId: admin.id },
                          }
                        : undefined
                    }
                  />
                ))}
              </ul>
            )}
            {overview.canManageRegions ? (
              <AssignForm
                action={actions.assignRegionalAdmin}
                hidden={{ regionId: region.id }}
                candidates={overview.regionalAdminCandidates.filter(
                  (c) => !assignedAdminIds.has(c.id)
                )}
                placeholder={t.chooseRegionalAdmin}
                submit={t.assign}
              />
            ) : null}
          </Side>

          <Side title={t.rate}>
            {overview.canManageRegions ? (
              <form action={actions.setRate} className="flex gap-2">
                <input type="hidden" name="regionId" value={region.id} />
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">{t.rateLabel}</span>
                  <input
                    name="ratePerAcre"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max="100000"
                    step="0.01"
                    defaultValue={region.ratePerAcre ?? ""}
                    placeholder={t.rateLabel}
                    className={`${controlClass} pr-20`}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[13px] text-ink-muted">
                    {t.perAcre}
                  </span>
                </label>
                <Button variant="secondary" className="shrink-0">
                  {t.saveRate}
                </Button>
              </form>
            ) : null}
            {region.ratePerAcre === null || !overview.canManageRegions ? (
              <p className="text-[13px] text-ink-muted">{rate}</p>
            ) : null}
          </Side>

          <Side title={t.coverage}>
            <p className="text-[13px] text-ink-muted">
              {region.districts.length === 0 && region.tehsils.length === 0
                ? t.noCoverage
                : t.coverageHint}
            </p>
            {region.districts.length + region.tehsils.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {region.districts.map((district) => (
                  <Chip
                    key={`d${district.code}`}
                    label={format(t.districtChip, {
                      name: district.name,
                      state: district.stateName,
                    })}
                    remove={
                      overview.canManageRegions
                        ? {
                            action: actions.removeDistrict,
                            hidden: { regionId: region.id, districtCode: String(district.code) },
                          }
                        : undefined
                    }
                    removeLabel={t.remove}
                  />
                ))}
                {region.tehsils.map((tehsil) => (
                  <Chip
                    key={`t${tehsil.code}`}
                    label={format(t.tehsilChip, {
                      name: tehsil.name,
                      district: tehsil.districtName,
                    })}
                    remove={
                      overview.canManageRegions
                        ? {
                            action: actions.removeTehsil,
                            hidden: { regionId: region.id, subdistrictCode: String(tehsil.code) },
                          }
                        : undefined
                    }
                    removeLabel={t.remove}
                  />
                ))}
              </ul>
            ) : null}
            {overview.canManageRegions && places ? (
              <div className="space-y-2">
                <Fold summary={t.addDistrict}>
                  <form action={actions.addDistrict} className="space-y-3">
                    <input type="hidden" name="regionId" value={region.id} />
                    {/* Remounts after each change so the picker starts empty again. */}
                    <PlacePicker
                      key={region.districts.map((district) => district.code).join(",")}
                      districts={places.districts}
                      level="district"
                      className={controlOnTintClass}
                      labels={{
                        state: t.state,
                        chooseState: t.chooseState,
                        district: t.district,
                        chooseDistrict: t.chooseDistrict,
                      }}
                    />
                    <Button variant="secondary" block>
                      {t.addDistrict}
                    </Button>
                  </form>
                </Fold>
                <Fold summary={t.addTehsil}>
                  <form action={actions.addTehsil} className="space-y-3">
                    <input type="hidden" name="regionId" value={region.id} />
                    {/* Remounts after each change so the picker starts empty again. */}
                    <PlacePicker
                      key={region.tehsils.map((tehsil) => tehsil.code).join(",")}
                      districts={places.districts}
                      level="tehsil"
                      className={controlOnTintClass}
                      labels={{
                        state: t.state,
                        chooseState: t.chooseState,
                        district: t.district,
                        chooseDistrict: t.chooseDistrict,
                        tehsil: t.tehsil,
                        chooseTehsil: t.chooseTehsil,
                        tehsilHint: t.tehsilOverrideHint,
                        loadingTehsils: t.loadingTehsils,
                        tehsilsFailed: t.tehsilsFailed,
                      }}
                    />
                    <Button variant="secondary" block>
                      {t.addTehsil}
                    </Button>
                  </form>
                </Fold>
              </div>
            ) : null}
          </Side>
        </div>
      </div>
    </section>
  );
}
